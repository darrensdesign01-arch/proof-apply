import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";
import { v4 as uuidv4 } from "uuid";
import CryptoJS from "crypto-js";
import dotenv from "dotenv";
import axios from "axios";
import admin from "firebase-admin";
import { getFirestore } from "firebase-admin/firestore";
import cookieParser from "cookie-parser";
import mailchimp from "@mailchimp/mailchimp_marketing";
import Stripe from "stripe";
import { GoogleGenAI } from "@google/genai";

import fs from "fs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config();

// Load Firebase Config
let firebaseConfig: any = null;
try {
  const configPath = path.join(process.cwd(), "firebase-applet-config.json");
  if (fs.existsSync(configPath)) {
    firebaseConfig = JSON.parse(fs.readFileSync(configPath, "utf8"));
  }
} catch (e) {
  console.error("Failed to load firebase-applet-config.json", e);
}

const projectId = process.env.VITE_FIREBASE_PROJECT_ID || firebaseConfig?.projectId;

// Initialize Firebase Admin
try {
  if (admin.apps.length === 0) {
    const adminConfig: any = {
      credential: admin.credential.applicationDefault(),
    };
    
    // Explicitly set projectId if available to ensure correct context
    if (projectId) {
      adminConfig.projectId = projectId;
    }
    
    admin.initializeApp(adminConfig);
    console.log(`[FIREBASE] Admin initialized for project: ${projectId || 'default'}`);
  }
} catch (e) {
  console.error("[FIREBASE] Admin initialization failed", e);
}

// Initialize Firestore lazily or handle missing initialization
let db: admin.firestore.Firestore | null = null;
try {
  if (admin.apps.length > 0) {
    const databaseId = firebaseConfig?.firestoreDatabaseId;
    console.log(`[FIREBASE] Initializing Firestore. DatabaseId from config: ${databaseId || '(default)'}`);
    
    // In production/Cloud Run, we should be careful with named databases 
    // unless we are certain they exist and the service account has access.
    if (databaseId && databaseId !== "(default)") {
      try {
        db = getFirestore(admin.apps[0], databaseId);
        console.log(`[FIREBASE] Firestore initialized with named database: ${databaseId}`);
      } catch (e) {
        console.warn(`[FIREBASE] Failed to initialize named database ${databaseId}, falling back to default`, e);
        db = getFirestore(admin.apps[0]);
      }
    } else {
      db = getFirestore(admin.apps[0]);
      console.log(`[FIREBASE] Firestore initialized with default database`);
    }
  } else {
    console.error("[FIREBASE] Cannot initialize Firestore: Admin app not initialized");
  }
} catch (e) {
  console.error("[FIREBASE] Fatal error during Firestore initialization", e);
}

// In-memory storage for applications (replaces Firestore)
let applications: any[] = [];
const sessions: Record<string, any> = {};

// Initialize Mailchimp
if (process.env.MAILCHIMP_API_KEY && process.env.MAILCHIMP_SERVER_PREFIX) {
  mailchimp.setConfig({
    apiKey: process.env.MAILCHIMP_API_KEY,
    server: process.env.MAILCHIMP_SERVER_PREFIX,
  });
  console.log("Mailchimp initialized");
}

let stripe: Stripe | null = null;
function getStripe() {
  if (!stripe && process.env.STRIPE_SECRET_KEY) {
    stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
  }
  return stripe;
}

async function startServer() {
  const app = express();
  const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

  // Stripe webhook needs raw body
  app.post("/api/stripe/webhook", express.raw({ type: "application/json" }), async (req, res) => {
    const sig = req.headers["stripe-signature"];
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
    const stripeClient = getStripe();

    if (!stripeClient || !sig || !webhookSecret) {
      return res.status(400).send("Webhook Error: Missing configuration");
    }

    let event;

    try {
      event = stripeClient.webhooks.constructEvent(req.body, sig, webhookSecret);
    } catch (err: any) {
      console.error(`Webhook Error: ${err.message}`);
      return res.status(400).send(`Webhook Error: ${err.message}`);
    }

    // Handle the event
    switch (event.type) {
      case "checkout.session.completed":
        const session = event.data.object as Stripe.Checkout.Session;
        const userId = session.client_reference_id;
        if (userId && db) {
          await db.collection("users").doc(userId).update({
            "subscription.plan": "trial",
            "subscription.status": "active",
            "subscription.trialEndsAt": new Date(Date.now() + 1 * 24 * 60 * 60 * 1000).toISOString(),
            "subscription.stripeCustomerId": session.customer as string,
            "subscription.stripeSubscriptionId": session.subscription as string,
            "subscription.updatedAt": new Date().toISOString()
          });
          console.log(`Subscription (Trial) activated for user: ${userId}`);
        }
        break;
      case "customer.subscription.deleted":
        const subscription = event.data.object as Stripe.Subscription;
        if (db) {
          const userSnapshot = await db.collection("users")
            .where("subscription.stripeSubscriptionId", "==", subscription.id)
            .limit(1)
            .get();
          
          if (!userSnapshot.empty) {
            await userSnapshot.docs[0].ref.update({
              "subscription.status": "inactive"
            });
            console.log(`Subscription deleted for user: ${userSnapshot.docs[0].id}`);
          }
        }
        break;
      case "customer.subscription.updated":
        const updatedSub = event.data.object as any;
        if (db) {
          const userSnapshot = await db.collection("users")
            .where("subscription.stripeSubscriptionId", "==", updatedSub.id)
            .limit(1)
            .get();
          
          if (!userSnapshot.empty) {
            const isTrial = updatedSub.status === 'trialing';
            await userSnapshot.docs[0].ref.update({
              "subscription.plan": isTrial ? "trial" : "monthly",
              "subscription.status": updatedSub.status === 'active' || updatedSub.status === 'trialing' ? 'active' : 'inactive',
              "subscription.currentPeriodEnd": new Date(updatedSub.current_period_end * 1000).toISOString(),
              "subscription.updatedAt": new Date().toISOString()
            });
            console.log(`Subscription updated for user: ${userSnapshot.docs[0].id} (Status: ${updatedSub.status})`);
          }
        }
        break;
      case "invoice.paid":
        const invoicePaid = event.data.object as any; // Use any to bypass strict type issues with Stripe.Invoice
        if (invoicePaid.subscription && db) {
          const userSnapshot = await db.collection("users")
            .where("subscription.stripeSubscriptionId", "==", invoicePaid.subscription)
            .limit(1)
            .get();
          
          if (!userSnapshot.empty) {
            // Extend expiry date based on the period end of the subscription
            const stripeClient = getStripe();
            if (stripeClient) {
              const sub = await stripeClient.subscriptions.retrieve(invoicePaid.subscription as string) as any;
              await userSnapshot.docs[0].ref.update({
                "subscription.plan": sub.status === 'trialing' ? "trial" : "monthly",
                "subscription.status": "active",
                "subscription.currentPeriodEnd": new Date(sub.current_period_end * 1000).toISOString(),
                "subscription.updatedAt": new Date().toISOString()
              });
              console.log(`Invoice paid, subscription extended for user: ${userSnapshot.docs[0].id}`);
            }
          }
        }
        break;
      case "invoice.payment_failed":
        const invoiceFailed = event.data.object as any;
        if (invoiceFailed.subscription && db) {
          const userSnapshot = await db.collection("users")
            .where("subscription.stripeSubscriptionId", "==", invoiceFailed.subscription)
            .limit(1)
            .get();
          
          if (!userSnapshot.empty) {
            await userSnapshot.docs[0].ref.update({
              "subscription.status": "inactive"
            });
            console.log(`Invoice payment failed for user: ${userSnapshot.docs[0].id}`);
          }
        }
        break;
      default:
        console.log(`Unhandled event type ${event.type}`);
    }

    res.json({ received: true });
  });

  app.use(express.json());
  app.use(cookieParser());

  // --- Auth Routes ---
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", timestamp: new Date().toISOString() });
  });

  app.post("/api/ai/generate", async (req, res) => {
    try {
      const { prompt, config, model } = req.body;
      const apiKey = process.env.GEMINI_API_KEY;
      
      if (!apiKey) {
        console.error("GEMINI_API_KEY is missing in server environment");
        return res.status(500).json({ error: "AI service is not configured." });
      }

      const ai = new GoogleGenAI({ apiKey });
      const response = await ai.models.generateContent({
        model: model || "gemini-2.0-flash",
        contents: prompt,
        config: config || {}
      });

      res.json({ text: response.text });
    } catch (error: any) {
      console.error("AI Generation Error:", error);
      res.status(500).json({ error: error.message || "Failed to generate content" });
    }
  });

  app.post("/api/auth/firebase-login", async (req, res) => {
    const { idToken } = req.body;
    try {
      const decodedToken = await admin.auth().verifyIdToken(idToken);
      const user = {
        id: decodedToken.uid,
        email: decodedToken.email || "",
        name: decodedToken.name || decodedToken.email?.split('@')[0] || "User",
        picture: decodedToken.picture || ""
      };
      
      const sessionId = uuidv4();
      sessions[sessionId] = user;
      
      res.cookie('session_id', sessionId, {
        httpOnly: true,
        secure: true,
        sameSite: 'none',
        maxAge: 30 * 24 * 60 * 60 * 1000 // 30 days
      });
      
      res.json({ user });
    } catch (e) {
      console.error("Firebase token verification failed", e);
      res.status(401).json({ message: "Invalid token" });
    }
  });

  app.get("/api/auth/me", (req, res) => {
    const sessionId = req.cookies.session_id;
    const user = sessions[sessionId];
    res.json({ user: user || null });
  });

  app.post("/api/auth/logout", (req, res) => {
    const sessionId = req.cookies.session_id;
    delete sessions[sessionId];
    res.clearCookie('session_id');
    res.json({ success: true });
  });
  
  // --- Stripe Routes ---
  app.post("/api/stripe/verify-session", async (req, res) => {
    const { sessionId } = req.body;
    const stripeClient = getStripe();

    if (!stripeClient) {
      return res.status(500).json({ error: "Stripe not configured" });
    }

    try {
      const session = await stripeClient.checkout.sessions.retrieve(sessionId);
      if (session.payment_status === 'paid' || session.status === 'complete') {
        const userId = session.client_reference_id;
        if (userId && db) {
          // Force update in case webhook is delayed
          await db.collection("users").doc(userId).update({
            "subscription.plan": "trial",
            "subscription.status": "active",
            "subscription.trialEndsAt": new Date(Date.now() + 1 * 24 * 60 * 60 * 1000).toISOString(),
            "subscription.stripeCustomerId": session.customer as string,
            "subscription.stripeSubscriptionId": session.subscription as string,
            "subscription.updatedAt": new Date().toISOString()
          });
        }
        res.json({ success: true, status: session.status });
      } else {
        res.json({ success: false, status: session.status });
      }
    } catch (error: any) {
      console.error("Stripe session verification error:", error.message);
      res.status(500).json({ error: "Failed to verify session" });
    }
  });

  app.post("/api/stripe/create-checkout-session", async (req, res) => {
    const { userId, email } = req.body;
    const stripeClient = getStripe();
    const trialPriceId = process.env.STRIPE_PRICE_ID_TRIAL;
    const monthlyPriceId = process.env.STRIPE_PRICE_ID_MONTHLY;

    if (!stripeClient || !trialPriceId || !monthlyPriceId) {
      console.error("Stripe configuration missing:", { 
        hasClient: !!stripeClient, 
        hasTrialPrice: !!trialPriceId, 
        hasMonthlyPrice: !!monthlyPriceId 
      });
      return res.status(500).json({ error: "Stripe not configured" });
    }

    try {
      const session = await stripeClient.checkout.sessions.create({
        payment_method_types: ["card"],
        line_items: [
          {
            price: trialPriceId,
            quantity: 1,
          },
          {
            price: monthlyPriceId,
            quantity: 1,
          },
        ],
        mode: "subscription",
        subscription_data: {
          trial_period_days: 1,
        },
        success_url: `${process.env.APP_URL || 'http://localhost:3000'}/?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${process.env.APP_URL || 'http://localhost:3000'}/settings`,
        client_reference_id: userId,
        customer_email: email,
      });

      res.json({ id: session.id, url: session.url });
    } catch (error: any) {
      console.error("Stripe session creation error:", error.message);
      res.status(500).json({ error: "Failed to create checkout session" });
    }
  });

  // --- Mailchimp Routes ---
  app.post("/api/mailchimp/subscribe", async (req, res) => {
    const { email, firstName, lastName, weeklyTarget, uid } = req.body;
    const listId = process.env.MAILCHIMP_LIST_ID;

    if (!listId) {
      return res.status(500).json({ error: "Mailchimp List ID not configured" });
    }

    try {
      // Add or update member in Mailchimp list
      await mailchimp.lists.setListMember(listId, CryptoJS.MD5(email.toLowerCase()).toString(), {
        email_address: email,
        status_if_new: "subscribed",
        merge_fields: {
          FNAME: firstName || "",
          LNAME: lastName || ""
        }
      });

      // Update user profile in Firestore
      if (uid && db) {
        await db.collection('users').doc(uid).update({
          newsletter: {
            subscribed: true,
            weeklyTarget: weeklyTarget || 3,
            lastSent: new Date().toISOString()
          }
        });
      }

      res.json({ success: true, message: "Subscribed successfully" });
    } catch (error: any) {
      console.error("Mailchimp subscription error:", error.response?.body || error.message);
      res.status(500).json({ error: "Failed to subscribe" });
    }
  });

  app.post("/api/mailchimp/unsubscribe", async (req, res) => {
    const { email, uid } = req.body;
    const listId = process.env.MAILCHIMP_LIST_ID;

    if (!listId) {
      return res.status(500).json({ error: "Mailchimp List ID not configured" });
    }

    try {
      await mailchimp.lists.updateListMember(listId, CryptoJS.MD5(email.toLowerCase()).toString(), {
        status: "unsubscribed"
      });

      if (uid && db) {
        await db.collection('users').doc(uid).update({
          "newsletter.subscribed": false
        });
      }

      res.json({ success: true, message: "Unsubscribed successfully" });
    } catch (error: any) {
      console.error("Mailchimp unsubscription error:", error.response?.body || error.message);
      res.status(500).json({ error: "Failed to unsubscribe" });
    }
  });

  app.post("/api/mailchimp/test-digest", async (req, res) => {
    const { email, uid } = req.body;
    if (!db) {
      console.error("[TEST] Firestore DB not initialized");
      return res.status(500).json({ error: "Database not initialized" });
    }

    try {
      if (!uid) return res.status(400).json({ error: "Missing UID" });
      
      console.log(`[TEST] Fetching user doc for UID: ${uid}`);
      
      // Attempt to fetch the user document
      let userDoc;
      try {
        userDoc = await db.collection('users').doc(uid).get();
      } catch (dbError: any) {
        console.error(`[TEST] Firestore fetch failed: ${dbError.message}`);
        if (dbError.code === 7 || dbError.message.includes('PERMISSION_DENIED')) {
          return res.status(403).json({ 
            error: "Firestore Permission Denied", 
            message: "The server does not have permission to access this Firestore database. Please check service account roles and database ID.",
            details: dbError.message
          });
        }
        throw dbError;
      }

      if (!userDoc.exists) {
        console.error(`[TEST] User not found for UID: ${uid}`);
        return res.status(404).json({ error: "User not found" });
      }

      const userData = userDoc.data();
      const jobTitle = userData?.weeklyDigest?.jobTitle || userData?.targetIndustry || "Software Engineer";
      const location = userData?.weeklyDigest?.location || "United States";
      const sentJobs = userData?.sentJobs || [];

      // Check if Mailchimp is configured
      const listId = process.env.MAILCHIMP_LIST_ID;
      const apiKey = process.env.MAILCHIMP_API_KEY;
      
      if (!apiKey || !listId) {
        return res.status(400).json({ 
          error: "Mailchimp not fully configured", 
          details: { apiKey: !!apiKey, listId: !!listId } 
        });
      }

      const jobsResponse = await axios.get(`http://localhost:${PORT}/api/jobs/search`, {
        params: { q: jobTitle, location: location }
      });

      const allJobs = jobsResponse.data.items || [];
      
      // Filter jobs: count < 2
      const filteredJobs = allJobs.filter((job: any) => {
        const sentRecord = sentJobs.find((sj: any) => sj.jobId === job.id);
        return !sentRecord || sentRecord.count < 2;
      }).slice(0, 5);

      console.log(`[TEST] Sending digest to ${email} with ${filteredJobs.length} jobs.`);
      
      // In a real scenario, we'd trigger a test email here
      // For now, we return the data that would be sent
      res.json({ 
        success: true, 
        message: `Test digest prepared for ${email}`,
        jobCount: filteredJobs.length,
        jobs: filteredJobs.map((j: any) => ({ title: j.title, company: j.company })),
        config: {
          apiKeySet: !!apiKey,
          listIdSet: !!listId,
          serverPrefix: process.env.MAILCHIMP_SERVER_PREFIX
        }
      });
    } catch (error: any) {
      console.error("Test digest error:", error.message);
      res.status(500).json({ 
        error: "Failed to send test digest", 
        message: error.message,
        code: error.code
      });
    }
  });

  // Endpoint to be triggered by a weekly cron job
  app.post("/api/mailchimp/send-weekly-digest", async (req, res) => {
    // Security check: ensure this is called by an authorized source (e.g., a secret header)
    const authHeader = req.headers.authorization;
    if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    if (!db) return res.status(500).json({ error: "Database not initialized" });

    try {
      const usersSnapshot = await db.collection('users')
        .where('weeklyDigest.enabled', '==', true)
        .get();

      const results = [];

      for (const userDoc of usersSnapshot.docs) {
        const userData = userDoc.data();
        const email = userData.email;
        const jobTitle = userData.weeklyDigest?.jobTitle || userData.targetIndustry || "Software Engineer";
        const location = userData.weeklyDigest?.location || "United States";
        const sentJobs = userData.sentJobs || [];

        // Fetch jobs for this user
        const jobsResponse = await axios.get(`http://localhost:${PORT}/api/jobs/search`, {
          params: { q: jobTitle, location: location }
        });

        const allJobs = jobsResponse.data.items || [];
        
        // Filter jobs: count < 2
        const filteredJobs = allJobs.filter((job: any) => {
          const sentRecord = sentJobs.find((sj: any) => sj.jobId === job.id);
          return !sentRecord || sentRecord.count < 2;
        }).slice(0, 5);

        if (filteredJobs.length > 0) {
          console.log(`Sending weekly digest to ${email} with ${filteredJobs.length} jobs.`);
          
          // Update sentJobs tracking
          const updatedSentJobs = [...sentJobs];
          filteredJobs.forEach((job: any) => {
            const index = updatedSentJobs.findIndex((sj: any) => sj.jobId === job.id);
            if (index > -1) {
              updatedSentJobs[index].count += 1;
            } else {
              updatedSentJobs.push({ jobId: job.id, count: 1 });
            }
          });

          await userDoc.ref.update({
            "weeklyDigest.lastSent": new Date().toISOString(),
            "sentJobs": updatedSentJobs
          });

          results.push({ email, status: "sent", count: filteredJobs.length });
        }
      }

      res.json({ success: true, results });
    } catch (error: any) {
      console.error("Weekly digest error:", error.message);
      res.status(500).json({ error: "Failed to send weekly digest" });
    }
  });

  // --- Application Routes ---
  app.get("/api/applications", async (req, res) => {
    res.json(applications);
  });

  app.post("/api/applications", async (req, res) => {
    const { 
      company, position, url, method, status, timeSpent, notes, 
      sessionLog, isManual, category, uid,
      matchScore: providedMatchScore,
      aiReasoning: providedAiReasoning,
      verificationStatus: providedVerificationStatus
    } = req.body;
    
    const createdAt = new Date().toISOString();
    
    const matchScore = providedMatchScore !== undefined ? providedMatchScore : 0;
    const aiReasoning = providedAiReasoning || (isManual ? "Manual entry or unverified session." : "Pending verification.");
    const verificationStatus = providedVerificationStatus || (isManual ? "User Submitted" : "Pending");

    // Create immutable hash including all key metadata + secret salt
    const salt = process.env.AUDIT_SECRET || "proof-apply-v1-salt";
    const dataToHash = `${uid}-${company}-${position}-${url}-${matchScore}-${createdAt}-${salt}`;
    const hash = CryptoJS.SHA256(dataToHash).toString();

    const application = {
      id: uuidv4(),
      uid: uid || "default-user",
      company: company || (isManual ? "Manual Entry" : "Unknown Company"),
      position: position || (isManual ? "Activity Log" : "Unknown Position"),
      url: url || "",
      method: method || (isManual ? "Manual" : "Online"),
      status: status || (isManual ? "Logged" : "Applied"),
      createdAt,
      hash,
      locked: true,
      timeSpent: timeSpent || 0,
      verificationStatus,
      matchScore,
      aiReasoning,
      notes: notes || "",
      sessionLog: sessionLog || [],
      isManual: !!isManual,
      category: category || 'Job Application'
    };

    try {
      if (uid && db) {
        await db.collection('users').doc(uid).collection('applications').doc(application.id).set(application);
      } else if (uid && !db) {
        console.warn("Firestore not initialized, saving to in-memory storage only");
        applications.push(application);
      } else {
        applications.push(application);
      }
      res.json(application);
    } catch (error) {
      console.error("Failed to save application to Firestore:", error);
      res.status(500).json({ error: "Failed to save application" });
    }
  });

  // --- Job Search Route (SerpApi Google Jobs) ---
  app.get("/api/jobs/search", async (req, res) => {
    const { q, location, job_type, date_posted, ltype, sort_by, radius, next_page_token } = req.query;
    console.log(`[Server] Search request received: q="${q}", location="${location}", type="${job_type}", date="${date_posted}", remote="${ltype}", sort="${sort_by}", radius="${radius}", next_page_token="${next_page_token}"`);
    const apiKey = process.env.SERPAPI_KEY;
    console.log(`[Server] SERPAPI_KEY present: ${!!apiKey}${apiKey ? ` (length: ${apiKey.length})` : ''}`);

    if (!apiKey) {
      return res.status(400).json({ 
        error: "SerpApi not configured",
        message: "Please set SERPAPI_KEY in your environment variables."
      });
    }

    try {
      const params: any = {
        engine: "google_jobs",
        q: q || 'software engineer',
        location: location || 'United States',
        gl: 'us', // Enforce US country
        api_key: apiKey,
      };

      if (next_page_token) {
        params.next_page_token = next_page_token;
      }
      
      if (sort_by === 'date') params.sort_by = 'date';
      if (radius) params.lrad = radius;

      console.log(`[Server] Calling SerpApi with params:`, { ...params, api_key: "HIDDEN" });

      const response = await axios.get("https://serpapi.com/search", {
        params,
        timeout: 30000, // 30 second timeout
        validateStatus: (status) => status < 500 // Don't throw on 4xx errors
      });

      if (response.status !== 200) {
        console.error(`[Server] SerpApi returned HTTP ${response.status}:`, response.data);
        return res.status(response.status).json({
          error: "SerpApi search failed",
          message: response.data.error || `HTTP ${response.status}: ${response.statusText}`,
          diagnostic: response.data
        });
      }

      if (response.data.error) {
        console.warn(`[Server] SerpApi returned an error in body:`, response.data.error);
        return res.status(400).json({ 
          error: "SerpApi Error",
          message: response.data.error,
          isProjectEmpty: true 
        });
      }

      const jobsResults = response.data.jobs_results || [];
      console.log(`[Server] Found ${jobsResults.length} jobs`);
      
      const formattedResults = jobsResults.map((job: any, index: number) => {
        // Extract the best application link
        let applyUrl = "";
        if (job.apply_options && job.apply_options.length > 0) {
          applyUrl = job.apply_options[0].link;
        }

        return {
          id: job.job_id || `serp-${index}-${Date.now()}`,
          position: job.title,
          company: job.company_name,
          location: job.location || "Remote / Various",
          description: job.description || "",
          url: applyUrl,
          postedAt: job.detected_extensions?.posted_at || new Date().toISOString(),
          salary: job.detected_extensions?.salary || null,
          jobType: job.detected_extensions?.schedule_type || null,
          isAI: false,
          thumbnail: job.thumbnail || null
        };
      });

      res.json({ 
        items: formattedResults,
        isProjectEmpty: jobsResults.length === 0,
        searchMetadata: response.data.search_metadata,
        searchParameters: response.data.search_parameters,
        serpapiPagination: response.data.serpapi_pagination
      });

    } catch (e: any) {
      console.error("SerpApi Error:", e.response?.data || e.message);
      res.status(500).json({ 
        error: "SerpApi search failed",
        message: e.response?.data?.error || e.message 
      });
    }
  });

  // --- Google Places Autocomplete Proxy ---
  app.get("/api/location/autocomplete", async (req, res) => {
    const { input } = req.query;
    const apiKey = process.env.GOOGLE_MAPS_API_KEY;

    if (!apiKey) {
      return res.status(400).json({ 
        error: "Google Maps API not configured",
        message: "Please set GOOGLE_MAPS_API_KEY in your environment variables."
      });
    }

    try {
      const response = await axios.get("https://maps.googleapis.com/maps/api/place/autocomplete/json", {
        params: {
          input,
          types: "(cities)",
          key: apiKey
        }
      });
      res.json(response.data);
    } catch (e: any) {
      console.error("Google Places Error:", e.message);
      res.status(500).json({ error: "Failed to fetch suggestions" });
    }
  });

  // --- Vite Middleware ---
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, "dist");
    console.log(`[Server] Production mode: serving static files from ${distPath}`);
    
    // Check if dist exists
    if (!fs.existsSync(distPath)) {
      console.error(`[Server] ERROR: dist directory not found at ${distPath}`);
    }
    
    // Request logging for production debugging - move to top to see all requests
    app.use((req, res, next) => {
      console.log(`[Server] ${req.method} ${req.path}`);
      next();
    });

    // Serve static files from dist with caching for assets but not for HTML
    app.use(express.static(distPath, { 
      index: false,
      maxAge: '1y', // Long cache for hashed assets
      setHeaders: (res, filePath) => {
        if (filePath.endsWith('.html')) {
          res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
        }
      }
    }));

    // SPA fallback
    app.get("*", (req, res) => {
      // API routes should 404 if not matched
      if (req.path.startsWith('/api/')) {
        console.warn(`[Server] API route not found: ${req.path}`);
        res.setHeader('Cache-Control', 'no-store');
        return res.status(404).json({ error: "API route not found" });
      }

      // If the request is for an asset that wasn't found by express.static, 
      // return a 404 instead of serving index.html
      const isAsset = req.path.startsWith('/assets/') || 
                     req.path.match(/\.(js|css|png|jpg|jpeg|gif|svg|ico|json|map)$/);
      
      if (isAsset) {
        console.warn(`[Server] Asset not found: ${req.path}`);
        res.setHeader('Cache-Control', 'no-store'); // CRITICAL: Prevent CDN from caching the 404
        return res.status(404).send('Asset not found');
      }
      
      const indexPath = path.join(distPath, "index.html");
      if (fs.existsSync(indexPath)) {
        // CRITICAL: Ensure index.html is NEVER cached so users always get the latest asset hashes
        res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
        res.setHeader('Pragma', 'no-cache');
        res.setHeader('Expires', '0');
        res.sendFile(indexPath);
      } else {
        console.error(`[Server] index.html not found at ${indexPath}`);
        res.setHeader('Cache-Control', 'no-store');
        res.status(404).send('Application not found');
      }
    });
  }

  // --- Global Error Handler ---
  app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
    console.error("[Server Error]", err);
    res.status(500).json({
      error: "Internal Server Error",
      message: err.message || "An unexpected error occurred on the server.",
      timestamp: new Date().toISOString()
    });
  });

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
