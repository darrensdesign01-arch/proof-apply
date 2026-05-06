import { useState, useEffect, useCallback, useRef, useMemo, createContext, useContext } from 'react';
import { db, auth } from "./lib/firebase";
import { onAuthStateChanged } from "firebase/auth";
import firebaseConfig from '../firebase-applet-config.json';
import { 
  collection, 
  doc, 
  setDoc, 
  getDoc, 
  getDocs, 
  query, 
  where, 
  onSnapshot, 
  orderBy, 
  deleteDoc,
  getDocFromServer,
  updateDoc,
  addDoc,
  increment
} from "firebase/firestore";
import * as pdfjsLib from 'pdfjs-dist';
import { logger } from './utils/logger';
import { handleFirestoreError, OperationType } from './utils/firestore';
import { HistoryDashboard } from './components/HistoryDashboard';
import { 
  LayoutDashboard, 
  Search, 
  FileText, 
  Files,
  Plus, 
  CheckCircle2, 
  LogOut,
  ExternalLink,
  ShieldCheck,
  Download,
  BarChart3,
  Clock,
  Sparkles,
  BrainCircuit,
  X,
  FileUp,
  Wand2,
  FileDown,
  Heart,
  Star,
  Paperclip,
  Edit3,
  Bell,
  Info,
  Trash2,
  FileCheck,
  ClipboardCheck,
  Check,
  AlertCircle,
  CheckCircle,
  User as UserIcon,
  Building2,
  MapPin,
  Globe,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Filter,
  MessageSquare,
  ShieldAlert,
  ArrowRight,
  DollarSign,
  Briefcase,
  History as HistoryIcon,
  Search as SearchIcon,
  ListTodo,
  Target,
  Calendar
} from 'lucide-react';

// Set up PDF.js worker
pdfjsLib.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjsLib.version}/build/pdf.worker.min.mjs`;
import { motion, AnimatePresence } from 'motion/react';
import { LandingPage } from './components/LandingPage';
import { Auth } from './components/Auth';
import { OnboardingWizard } from './components/OnboardingWizard';
import { ProfileDashboard } from './components/ProfileDashboard';
import { Settings } from './components/Settings';
import { PrivacyPolicy } from './components/PrivacyPolicy';
import { TermsOfService } from './components/TermsOfService';
import { User, Application, Notification, SessionEvent, Favorite, Todo } from './types';
import { format } from 'date-fns';
import axios from "axios";
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { v4 as uuidv4 } from 'uuid';
import Stackedit from 'stackedit-js';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import React from 'react';
import logoGreen from './assets/logo.svg';

// Error Boundary Component
class ErrorBoundary extends React.Component<{ children: React.ReactNode }, { hasError: boolean, error: Error | null }> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error("ErrorBoundary caught an error", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-black text-white flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-zinc-900 border border-zinc-800 rounded-3xl p-8 space-y-6 text-center">
            <div className="w-16 h-16 bg-red-500/10 rounded-full flex items-center justify-center mx-auto">
              <AlertCircle className="w-8 h-8 text-red-500" />
            </div>
            <div className="space-y-2">
              <h2 className="text-2xl font-bold tracking-tight">Something went wrong</h2>
              <p className="text-zinc-500 text-sm">
                The application encountered an unexpected error. Please try refreshing the page.
              </p>
            </div>
            {this.state.error && (
              <div className="bg-black/50 rounded-xl p-4 text-left overflow-auto max-h-40">
                <code className="text-xs text-red-400 font-mono">
                  {this.state.error.message}
                </code>
              </div>
            )}
            <button
              onClick={() => window.location.reload()}
              className="w-full bg-emerald-500 hover:bg-emerald-400 text-black font-bold py-3 rounded-xl transition-all"
            >
              Refresh Application
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

// Safely access environment variables in Vite
const GA_MEASUREMENT_ID = (import.meta as any).env.VITE_GA_MEASUREMENT_ID as string;

const US_STATES = [
  "Alabama", "Alaska", "Arizona", "Arkansas", "California", "Colorado", "Connecticut", "Delaware", "Florida", "Georgia", 
  "Hawaii", "Idaho", "Illinois", "Indiana", "Iowa", "Kansas", "Kentucky", "Louisiana", "Maine", "Maryland", 
  "Massachusetts", "Michigan", "Minnesota", "Mississippi", "Missouri", "Montana", "Nebraska", "Nevada", "New Hampshire", "New Jersey", 
  "New Mexico", "New York", "North Carolina", "North Dakota", "Ohio", "Oklahoma", "Oregon", "Pennsylvania", "Rhode Island", "South Carolina", 
  "South Dakota", "Tennessee", "Texas", "Utah", "Vermont", "Virginia", "Washington", "West Virginia", "Wisconsin", "Wyoming"
];

const generateAIContent = async (prompt: string, config: any = {}, model: string = "gemini-2.0-flash") => {
  const response = await fetch('/api/ai/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt, config, model })
  });
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || "AI Generation failed");
  }
  return await response.json();
};

// GA Tracking Helper
const trackEvent = (eventName: string, params: any = {}) => {
  if (typeof window !== 'undefined' && (window as any).gtag) {
    (window as any).gtag('event', eventName, params);
    console.log(`[GA Event] ${eventName}`, params);
  }
};

const UNLIMITED_SUBSCRIPTION_PRICE = 19.99;

interface NotificationContextType {
  addNotification: (title: string, message: string, type?: Notification['type']) => string;
  removeNotification: (id: string) => void;
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

export function useNotifications() {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useNotifications must be used within a NotificationProvider');
  }
  return context;
}

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMessage, setLoadingMessage] = useState("INITIALIZING PROOF APPLY...");
  const [hasStarted, setHasStarted] = useState(false);
  
  const [applications, setApplications] = useState<Application[]>([]);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'search' | 'my-jobs' | 'history' | 'compliance' | 'profile' | 'job-listing' | 'settings'>('dashboard');
  const [previousTab, setPreviousTab] = useState<'search' | 'my-jobs'>('search');
  const [selectedJob, setSelectedJob] = useState<any>(null);
  const [favorites, setFavorites] = useState<Favorite[]>([]);
  const [complianceRequirements, setComplianceRequirements] = useState<{
    workRequirements?: string;
    state?: string;
    program?: string;
    setupComplete: boolean;
  }>({ setupComplete: false });

  // Sync applications from Firestore
  useEffect(() => {
    if (!user) {
      setApplications([]);
      return;
    }

    const q = query(
      collection(db, "users", user.id, "applications"),
      orderBy("createdAt", "desc")
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const apps = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Application[];
      setApplications(apps);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, `users/${user.id}/applications`);
    });

    return () => unsubscribe();
  }, [user]);

  // Sync favorites from Firestore
  useEffect(() => {
    if (!user) {
      setFavorites([]);
      return;
    }

    const q = query(
      collection(db, "favorites"),
      where("uid", "==", user.id)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const favs = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Favorite[];
      setFavorites(favs);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, "favorites");
    });

    return () => unsubscribe();
  }, [user]);

  // Sync user profile and compliance from Firestore
  useEffect(() => {
    if (!user) return;

    const unsubscribe = onSnapshot(doc(db, "users", user.id), (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        
        // Update user state with Firestore data
        setUser(prev => prev ? { ...prev, ...data } : null);

        if (data.complianceRequirements) {
          setComplianceRequirements(data.complianceRequirements);
          setComplianceSetup(data.complianceRequirements.setupComplete);
        }
      }
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, `users/${user.id}`);
    });

    return () => unsubscribe();
  }, [user?.id]);

  // Sync Todos from Firestore
  useEffect(() => {
    if (!user) return;

    const q = query(
      collection(db, "users", user.id, "todos")
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const todoList = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Todo[];
      
      // Sort by completion status and priority in memory to avoid composite index requirement
      const sortedTodos = [...todoList].sort((a, b) => {
        // First by completion status
        if (a.completed !== b.completed) {
          return a.completed ? 1 : -1;
        }
        // Then by priority
        const priorityMap = { high: 3, medium: 2, low: 1 };
        return (priorityMap[b.priority] || 0) - (priorityMap[a.priority] || 0);
      });
      
      // If no todos exist, initialize with defaults based on compliance
      if (sortedTodos.length === 0 && user.profileComplete) {
        initializeDefaultTodos(user.id);
      } else {
        setTodos(sortedTodos);
      }
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, `users/${user.id}/todos`);
    });

    return () => unsubscribe();
  }, [user?.id, user?.profileComplete]);

  const initializeDefaultTodos = async (uid: string) => {
    const defaultTodos: Omit<Todo, 'id'>[] = [
      { task: "Complete weekly application target (0/3)", completed: false, type: 'compliance', priority: 'high', dueDate: new Date().toISOString() },
      { task: "Tailor resume for a saved job", completed: false, type: 'application', priority: 'medium' },
      { task: "Check for new software engineer roles in your area", completed: false, type: 'search', priority: 'medium' },
      { task: "Update professional summary in profile", completed: false, type: 'profile', priority: 'low' }
    ];

    for (const todo of defaultTodos) {
      await addDoc(collection(db, "users", uid, "todos"), todo);
    }
  };

  const toggleTodo = async (todoId: string, currentStatus: boolean) => {
    if (!user) return;
    try {
      await updateDoc(doc(db, "users", user.id, "todos", todoId), {
        completed: !currentStatus
      });
    } catch (e) {
      handleFirestoreError(e, OperationType.UPDATE, `users/${user.id}/todos/${todoId}`);
    }
  };

  const [showLoginModal, setShowLoginModal] = useState(false);
  const [currentPath, setCurrentPath] = useState(window.location.pathname);

  // Handle browser navigation
  useEffect(() => {
    const handlePopState = () => {
      setCurrentPath(window.location.pathname);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigate = (path: string) => {
    window.history.pushState({}, '', path);
    setCurrentPath(path);
    window.scrollTo(0, 0);
  };

  // Test Firestore Connection
  useEffect(() => {
    async function testConnection() {
      console.log("[Firestore] Testing connection...");
      try {
        await getDocFromServer(doc(db, 'test', 'connection'));
        console.log("[Firestore] Connection verified successfully.");
      } catch (error: any) {
        console.error("[Firestore] Connection test failed:", error);
        handleFirestoreError(error, OperationType.GET, 'test/connection');
        if (error?.message?.includes('the client is offline') || error?.code === 'unavailable') {
          console.error("Firestore connection failed: the client is offline or unavailable. Please check your Firebase configuration.");
          addNotification("Connection Error", "Could not reach Firestore. Please check your internet or configuration.", "error");
        }
      }
    }
    testConnection();
  }, []);

  useEffect(() => {
    // Listen for Firebase Auth state changes
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setLoading(true);
      setLoadingMessage("VERIFYING IDENTITY...");
      
      if (firebaseUser) {
        try {
          setLoadingMessage("SYNCING USER DATA...");
          const userRef = doc(db, "users", firebaseUser.uid);
          const docSnap = await getDoc(userRef);
          
          if (!docSnap.exists()) {
            // New user initialization
            const newUser: User = {
              id: firebaseUser.uid,
              email: firebaseUser.email || "",
              name: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || "User",
              picture: firebaseUser.photoURL || "",
              displayName: firebaseUser.displayName || "",
              provider: firebaseUser.providerData[0]?.providerId || "email",
              complianceRequirements: { setupComplete: false },
              subscription: { plan: 'free', status: 'inactive' },
              createdAt: new Date().toISOString()
            };
            await setDoc(userRef, newUser);
            setUser(newUser);
          } else {
            // Existing user sync
            const existingData = docSnap.data() as User;
            const updatedUser = {
              ...existingData,
              id: firebaseUser.uid, // Ensure ID is set
              email: existingData.email || firebaseUser.email || "",
              name: existingData.name || firebaseUser.displayName || "User",
              picture: firebaseUser.photoURL || existingData.picture || "",
            };
            setUser(updatedUser);
            
            // Background update if critical info changed or missing
            if (!existingData.picture && firebaseUser.photoURL) {
              updateDoc(userRef, { picture: firebaseUser.photoURL }).catch(console.error);
            }
          }
        } catch (e: any) {
          console.error("[Auth] Sync error:", e);
          handleFirestoreError(e, OperationType.GET, `users/${firebaseUser.uid}`);
          // Fallback to minimal user state if firestore fails
          setUser({
            id: firebaseUser.uid,
            email: firebaseUser.email || "",
            name: firebaseUser.displayName || "User",
            picture: firebaseUser.photoURL || "",
            complianceRequirements: { setupComplete: false },
            subscription: { plan: 'free', status: 'inactive' }
          } as User);
        }
      } else {
        setUser(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const [complianceSetup, setComplianceSetup] = useState(true);
  const [complianceStep, setComplianceStep] = useState(1);

  const [complianceReportFilters, setComplianceReportFilters] = useState({
    type: 'all' as 'all' | 'application' | 'session' | 'day' | 'week',
    dateRange: 'all' as 'all' | 'today' | 'week' | 'month'
  });
  const [expandedJobId, setExpandedJobId] = useState<string | null>(null);
  const [myJobsSearch, setMyJobsSearch] = useState('');
  const [myJobsMatchFilter, setMyJobsMatchFilter] = useState('all');
  const [myJobsStatusFilter, setMyJobsStatusFilter] = useState('all');
  const [isStatusModalOpen, setIsStatusModalOpen] = useState(false);
  const [statusJobId, setStatusJobId] = useState<string | null>(null);
  const [newStatus, setNewStatus] = useState<Favorite['status']>('Saved');
  const [statusReason, setStatusReason] = useState('');
  const [statusNotes, setStatusNotes] = useState('');
  const [statusUpdateText, setStatusUpdateText] = useState('');
  const [isAnalyzingStatus, setIsAnalyzingStatus] = useState(false);
  const [statusProofs, setStatusProofs] = useState<{ url: string; type: string; name: string }[]>([]);
  const [accountabilityPrompts, setAccountabilityPrompts] = useState<Favorite[]>([]);

  // Accountability Prompts Logic
  useEffect(() => {
    if (!user || favorites.length === 0) return;

    const now = new Date();
    const prompts = favorites.filter(f => {
      // Only prompt for pending statuses
      if (f.status !== 'Saved' && f.status !== 'Tailoring') return false;

      const createdDate = new Date(f.createdAt);
      const lastPrompted = f.lastPromptedAt ? new Date(f.lastPromptedAt) : null;
      
      // Prompt if it's been more than 24 hours since creation or last prompt
      const hoursSinceCreated = (now.getTime() - createdDate.getTime()) / (1000 * 60 * 60);
      const hoursSinceLastPrompt = lastPrompted ? (now.getTime() - lastPrompted.getTime()) / (1000 * 60 * 60) : Infinity;

      return hoursSinceCreated > 24 && hoursSinceLastPrompt > 24;
    });

    setAccountabilityPrompts(prompts);
  }, [user, favorites]);

  const handlePromptResponse = async (favoriteId: string, applied: boolean) => {
    const status = applied ? 'Applied' : 'Not Applying';
    const reason = applied ? 'User confirmed application via AI prompt' : 'User decided not to apply via AI prompt';
    
    try {
      await updateDoc(doc(db, "favorites", favoriteId), {
        status,
        statusReason: reason,
        lastPromptedAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      });
      setAccountabilityPrompts(prev => prev.filter(p => p.id !== favoriteId));
      addNotification("Status Updated", `Job status updated to ${status}.`, "success");
    } catch (err) {
      console.error("Error updating prompt response:", err);
      addNotification("Update Failed", "Failed to update job status.", "error");
    }
  };
  const [updatingStatus, setUpdatingStatus] = useState(false);

  const handleAIStatusUpdate = async () => {
    console.log("handleAIStatusUpdate called with:", { statusJobId, statusUpdateText });
    if (!statusJobId || !statusUpdateText.trim()) return;
    
    setIsAnalyzingStatus(true);
    try {
      const prompt = `
        Analyze the following user update regarding a job application and determine the new status.
        Valid statuses are: 'Saved', 'Tailoring', 'Applied', 'Interviewing', 'Offer', 'Rejected', 'Not Applying'.
        
        User Update: "${statusUpdateText}"
        
        Return ONLY a JSON object with the following structure:
        {
          "status": "One of the valid statuses",
          "reason": "A strictly factual, third-person summary of the update based on the user's input. Do not use first-person language or express feelings."
        }
      `;
      
      console.log("Calling Gemini API via server...");
      const response = await generateAIContent(prompt, {
        responseMimeType: "application/json",
      }, 'gemini-2.0-flash');
      
      const resultText = response.text;
      console.log("Gemini API response:", resultText);
      if (resultText) {
        const cleanedText = resultText.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
        const result = JSON.parse(cleanedText);
        console.log("Parsed result:", result);
        await updateFavoriteStatus(statusJobId, result.status, result.reason, statusUpdateText, statusProofs);
        console.log("Status updated successfully");
      }
    } catch (error) {
      console.error("Error analyzing status update:", error);
      addNotification("Update Failed", "Failed to analyze status update.", "error");
    } finally {
      setIsAnalyzingStatus(false);
      setStatusUpdateText('');
    }
  };


  const [globalChatInput, setGlobalChatInput] = useState('');
  const [globalChatHistory, setGlobalChatHistory] = useState<{role: 'user' | 'model', text: string}[]>([]);
  const [isGlobalChatLoading, setIsGlobalChatLoading] = useState(false);
  const [isJobDetailModalOpen, setIsJobDetailModalOpen] = useState(false);
  const [isGlobalChatOpen, setIsGlobalChatOpen] = useState(false);
  const [todos, setTodos] = useState<Todo[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [radius, setRadius] = useState(25);
  const [jobTypeFilter, setJobTypeFilter] = useState('');
  const [datePostedFilter, setDatePostedFilter] = useState('');
  const [remoteFilter, setRemoteFilter] = useState(false);
  const [sortBy, setSortBy] = useState('relevance');
  const [currentPage, setCurrentPage] = useState(0);
  const [pageTokens, setPageTokens] = useState<(string | null)[]>([null]);
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [searchDiagnostic, setSearchDiagnostic] = useState<any>(null);
  const [isProjectEmpty, setIsProjectEmpty] = useState(false);
  const [showMobileMenu, setShowMobileMenu] = useState(false);

  const uniqueApplicationsCount = useMemo(() => {
    const seen = new Set();
    applications.forEach(app => {
      const key = `${app.company || ''}-${app.position || ''}`.toLowerCase();
      seen.add(key);
    });
    return seen.size;
  }, [applications]);

  const weeklyUniqueAppsCount = useMemo(() => {
    const seen = new Set();
    applications
      .filter(a => new Date(a.createdAt) > new Date(Date.now() - 7 * 24 * 60 * 60 * 1000))
      .forEach(app => {
        const key = `${app.company || ''}-${app.position || ''}`.toLowerCase();
        seen.add(key);
      });
    return seen.size;
  }, [applications]);

  // Advanced Filters
  const [userLocation, setUserLocation] = useState<{ city: string, lat?: number, lng?: number } | null>(null);
  const [locationFilter, setLocationFilter] = useState(''); // Keep for API but hide from UI

  const [analyzingJobId, setAnalyzingJobId] = useState<string | null>(null);
  const [jobInsights, setJobInsights] = useState<Record<string, { matchScore: number, relevanceScore: number, explanation: string }>>({});
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSignUp, setIsSignUp] = useState(false);

  const [emphasisKeywords, setEmphasisKeywords] = useState("");

  const filteredFavorites = useMemo(() => {
    return favorites.filter(job => {
      const company = job.jobData?.company || '';
      const position = job.jobData?.position || job.jobData?.jobTitle || '';
      const matchesSearch = 
        company.toLowerCase().includes((myJobsSearch || '').toLowerCase()) ||
        position.toLowerCase().includes((myJobsSearch || '').toLowerCase());
      
      const jobId = job.jobData?.id || job.jobData?.jobId;
      const insights = jobInsights[jobId] || job.insights;
      
      let matchesMatch = true;
      if (myJobsMatchFilter === 'high') matchesMatch = (insights?.matchScore || 0) >= 80;
      else if (myJobsMatchFilter === 'medium') matchesMatch = (insights?.matchScore || 0) >= 60 && (insights?.matchScore || 0) < 80;
      else if (myJobsMatchFilter === 'low') matchesMatch = (insights?.matchScore || 0) > 0 && (insights?.matchScore || 0) < 60;
      else if (myJobsMatchFilter === 'none') matchesMatch = !insights;

      let matchesStatus = true;
      if (myJobsStatusFilter !== 'all') {
        matchesStatus = (job.status || 'Saved') === myJobsStatusFilter;
      }

      return matchesSearch && matchesMatch && matchesStatus;
    });
  }, [favorites, myJobsSearch, myJobsMatchFilter, myJobsStatusFilter, jobInsights]);
  const [notifications, setNotifications] = useState<Notification[]>([]);

  const logJobInteraction = async (job: any, status: string = 'Interacted') => {
    if (!user) return;

    // Check if we already have this job in applications
    const existingApp = applications.find(app => app.url === job.url);

    if (existingApp) {
      // Update existing application
      const updatedLog = [
        ...(existingApp.sessionLog || []),
        { type: 'interaction', timestamp: new Date().toISOString(), details: `Interacted with job: ${status}` }
      ];
      try {
        await updateDoc(doc(db, "users", user.id, "applications", existingApp.id), {
          status: status,
          sessionLog: updatedLog,
          updatedAt: new Date().toISOString()
        });
      } catch (e) {
        handleFirestoreError(e, OperationType.UPDATE, `users/${user.id}/applications/${existingApp.id}`);
      }
    } else {
      // Create new application
      const appId = uuidv4();
      const appData = {
        uid: user.id,
        company: job.company || "Unknown Company",
        position: job.position || "Unknown Position",
        url: job.url || "",
        method: 'Online',
        status: status,
        timeSpent: 0,
        notes: `User interacted with this job listing: ${status}`,
        sessionLog: [{ type: 'session_start', timestamp: new Date().toISOString(), details: `Interacted with job: ${status}` }],
        createdAt: new Date().toISOString(),
        hash: uuidv4().replace(/-/g, ''),
        locked: false,
        type: 'full_application'
      };

      try {
        await setDoc(doc(db, "users", user.id, "applications", appId), appData);
      } catch (e) {
        handleFirestoreError(e, OperationType.CREATE, `users/${user.id}/applications/${appId}`);
      }
    }
  };

  const updateFavoriteStatus = async (favoriteId: string, status: Favorite['status'], reason?: string, notes?: string, proofs?: { url: string; type: string; name: string }[]) => {
    if (!user) return;
    setUpdatingStatus(true);
    try {
      const favoriteRef = doc(db, 'favorites', favoriteId);
      const favorite = favorites.find(f => f.id === favoriteId);
      if (!favorite) return;

      const historyEntry = {
        status: status || 'Saved',
        timestamp: new Date().toISOString(),
        notes: notes || reason || '',
        proofs: proofs || []
      };

      await updateDoc(favoriteRef, {
        status,
        statusReason: reason || null,
        updatedAt: new Date().toISOString(),
        history: [...(favorite.history || []), historyEntry],
        proofs: [...(favorite.proofs || []), ...(proofs || [])]
      });

      // Log to History (Applications collection)
      const jobData = favorite.jobData || favorite;
      const existingApp = applications.find(app => app.url === jobData.url);

      if (existingApp) {
        const updatedLog = [
          ...(existingApp.sessionLog || []),
          { type: 'status_update', timestamp: new Date().toISOString(), details: `Status updated to ${status}${reason ? `: ${reason}` : ''}` }
        ];
        await updateDoc(doc(db, "users", user.id, "applications", existingApp.id), {
          status: (status === 'Saved' || status === 'Tailoring' || status === 'Applied' || status === 'Interviewing' || status === 'Offer' || status === 'Rejected' || status === 'Not Applying') ? status : 'Applied',
          statusReason: reason || "",
          notes: notes || existingApp.notes || "",
          proofs: [...(existingApp.proofs || []), ...(proofs || [])],
          sessionLog: updatedLog,
          updatedAt: new Date().toISOString()
        });
      } else {
        const applicationData = {
          uid: user.id,
          company: jobData.company || "Unknown Company",
          position: jobData.position || jobData.jobTitle || "Unknown Position",
          url: jobData.url || "",
          method: 'Online',
          status: (status === 'Saved' || status === 'Tailoring' || status === 'Applied' || status === 'Interviewing' || status === 'Offer' || status === 'Rejected' || status === 'Not Applying') ? status : 'Applied',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          hash: Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15),
          locked: true,
          timeSpent: 0,
          verificationStatus: 'Verified',
          notes: notes || `Status updated to ${status}${reason ? `: ${reason}` : ''}`,
          proofs: proofs || [],
          type: 'status_update',
          statusReason: reason || "",
          sessionLog: [{ type: 'status_update', timestamp: new Date().toISOString(), details: `Status updated to ${status}${reason ? `: ${reason}` : ''}` }]
        };

        await addDoc(collection(db, "users", user.id, "applications"), applicationData);
      }

      // Update local state
      setFavorites(prev => prev.map(f => f.id === favoriteId ? { ...f, status, statusReason: reason } : f));
      
      addNotification("Status Updated", `Job status updated to ${status}`, "success");
      setIsStatusModalOpen(false);
      setStatusJobId(null);
      setStatusReason('');
    } catch (error) {
      console.error("Error updating status:", error);
      addNotification("Update Failed", "Failed to update job status. Please try again.", "error");
    } finally {
      setUpdatingStatus(false);
    }
  };
  const ensureJobIsTracked = async (job: any) => {
    if (!user) return null;
    const jobId = job.jobId || job.id;
    // Check by jobId
    let existingFavorite = favorites.find(f => f.jobId === jobId);
    
    // Check by company + position if jobId doesn't match
    if (!existingFavorite) {
        existingFavorite = favorites.find(f => 
            (f.jobData.company === job.company || f.jobData.company === job.company_name) &&
            (f.jobData.position === job.position || f.jobData.position === job.title)
        );
    }
    
    if (existingFavorite) {
      return existingFavorite.id;
    }
    
    // Not tracked yet, add to favorites
    const favId = uuidv4();
    const jobData = job.jobData || job;
    const favData = {
      uid: user.id,
      jobId: jobId,
      jobData: jobData,
      status: 'Saved',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      analysisRequested: false,
      tailoredWithAI: false,
      edited: false,
      downloaded: false
    };
    
    try {
      await setDoc(doc(db, "favorites", favId), favData);
      logJobInteraction(jobData, 'Interested');
      return favId;
    } catch (e) {
      handleFirestoreError(e, OperationType.CREATE, `favorites/${favId}`);
      return null;
    }
  };

  const toggleFavorite = async (job: any) => {
    if (!user) return;
    const jobId = job.jobId || job.id;
    const jobData = job.jobData || job;
    const isFavorited = favorites.find(f => f.jobId === jobId);
    
    if (isFavorited) {
      addNotification("Removed from Favorites", `${jobData.company} removed from your list.`, "info");
      try {
        await deleteDoc(doc(db, "favorites", isFavorited.id));
      } catch (e) {
        handleFirestoreError(e, OperationType.DELETE, `favorites/${isFavorited.id}`);
      }
    } else {
      addNotification("Added to Favorites", `${jobData.company} added to your list.`, "success");
      const favId = uuidv4();
      const favData = {
        uid: user.id,
        jobId: jobId,
        jobData: jobData,
        status: 'Saved',
        createdAt: new Date().toISOString()
      };
      
      try {
        await setDoc(doc(db, "favorites", favId), favData);
        // Log interaction to history
        logJobInteraction(jobData, 'Interested');
      } catch (e) {
        handleFirestoreError(e, OperationType.CREATE, `favorites/${favId}`);
      }
    }
  };



  const addNotification = (title: string, message: string, type: Notification['type'] = 'info') => {
    const id = uuidv4();
    const newNotif: Notification = { id, title, message, type, createdAt: Date.now() };
    setNotifications(prev => [newNotif, ...prev]);
    
    // Auto-remove non-loading notifications after 5 seconds
    if (type !== 'loading') {
      setTimeout(() => removeNotification(id), 5000);
    }
    return id;
  };

  const removeNotification = (id: string) => {
    setNotifications(prev => prev.filter(n => n.id !== id));
  };

  const updateNotification = (id: string, updates: Partial<Notification>) => {
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, ...updates } : n));
  };

  useEffect(() => {
    // Inject GA Script
    const gaId = GA_MEASUREMENT_ID;
    if (gaId) {
      const script1 = document.createElement('script');
      script1.async = true;
      script1.src = `https://www.googletagmanager.com/gtag/js?id=${gaId}`;
      document.head.appendChild(script1);

      const script2 = document.createElement('script');
      script2.innerHTML = `
        window.dataLayer = window.dataLayer || [];
        function gtag(){dataLayer.push(arguments);}
        gtag('js', new Date());
        gtag('config', '${gaId}');
      `;
      document.head.appendChild(script2);
    }
  }, []);

  const analyzeJob = async (job: any, favoriteId?: string) => {
    const jobId = job.jobId || job.id;
    setAnalyzingJobId(jobId);
    
    // Ensure job is tracked in favorites first if no favoriteId provided
    const effectiveFavoriteId = favoriteId || await ensureJobIsTracked(job);
    
    // Track GA Event
    trackEvent('job_analysis_start', {
      job_id: jobId,
      job_title: job.position,
      company: job.company,
      is_ai_recommended: !!job.isAI
    });

    try {
      const skillsetContext = emphasisKeywords 
        ? `User's Target Skillset/Keywords: ${emphasisKeywords}`
        : "No specific skillset/keywords set.";

      const userInfoContext = user 
        ? `User Name: ${user.name}\nUser Email: ${user.email}\nPhone: ${user.phone || 'N/A'}\nLocation: ${user.location || 'N/A'}\nProfessional Summary: ${user.professionalSummary || 'N/A'}\nExperience: ${JSON.stringify(user.experience || [])}\nEducation: ${JSON.stringify(user.education || [])}\nSkills: ${JSON.stringify(user.skills || [])}`
        : "User information not available.";

      const prompt = `You are a highly objective career analysis engine for Proof Apply. Provide a strictly factual, third-person analysis of the match between the user and this job opportunity. 
      
      CONSTRAINTS:
      - DO NOT use first-person language (e.g., "I", "me", "my", "we").
      - DO NOT use second-person language if it implies a personal relationship (e.g., "you should", "I recommend you").
      - DO NOT express feelings, opinions, or use conversational fillers.
      - DO NOT use subjective adjectives (e.g., "great", "amazing", "perfect", "love").
      - Use objective, clinical, and data-driven terminology (e.g., "aligned", "sufficient", "matching", "deficient").
      - The tone must be professional, neutral, and strictly analytical.

USER CONTEXT:
${userInfoContext}
${skillsetContext}

JOB OPPORTUNITY:
Job: ${job.position} at ${job.company}
Description: ${job.description}
Location: ${job.location}
Salary: ${job.salary || 'Not specified'}

TASK:
1. Calculate a "Match Score" from 0 to 100 based on how well the user's skills and experience align with the job requirements.
2. Calculate a "Relevance Score" from 0 to 100 based on how well the job aligns with the user's career goals and keywords.
3. Provide a concise, easy-to-scan explanation (max 3 sentences) for these scores. Use strictly factual, third-person language. Highlight key strengths or missing requirements based on objective data.

RESPONSE FORMAT:
Return ONLY a JSON object with the following structure:
{
  "matchScore": number,
  "relevanceScore": number,
  "explanation": "string"
}`;

      const response = await generateAIContent(prompt, {
        thinkingConfig: { thinkingLevel: "low" },
        responseMimeType: "application/json"
      }, "gemini-3-flash-preview");

      const result = JSON.parse(response.text);
      setJobInsights(prev => ({ ...prev, [jobId]: result }));

      // If we have a favoriteId, persist the insights to Firestore
      if (effectiveFavoriteId) {
        try {
          await updateDoc(doc(db, "favorites", effectiveFavoriteId), {
            insights: result,
            analysisRequested: true,
            updatedAt: new Date().toISOString()
          });
          
          // Log AI score to application history
          const existingApp = applications.find(app => app.url === job.url);
          if (existingApp) {
            const updatedLog = [
              ...(existingApp.sessionLog || []),
              { 
                type: 'ai_analysis', 
                timestamp: new Date().toISOString(), 
                details: `AI Analysis: Match Score ${result.matchScore}%, Relevance Score ${result.relevanceScore}. ${result.explanation}` 
              }
            ];
            await updateDoc(doc(db, "users", user!.id, "applications", existingApp.id), {
              sessionLog: updatedLog,
              matchScore: result.matchScore,
              aiReasoning: result.explanation
            });
          }
        } catch (err) {
          console.error("Failed to save insights to Firestore", err);
        }
      }
    } catch (e: any) {
      logger.error("Analysis failed", e, { jobId: jobId, jobTitle: job.position });
      addNotification("Analysis Failed", "AI could not analyze this job. Please try again.", "error");
    } finally {
      setAnalyzingJobId(null);
    }
  };

  const detectLocation = (): Promise<string | null> => {
    return new Promise((resolve) => {
      if ("geolocation" in navigator) {
        navigator.geolocation.getCurrentPosition(async (position) => {
          try {
            const { latitude, longitude } = position.coords;
            const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&email=darren@proofapply.com`, {
              headers: { 'Accept': 'application/json' }
            });
            if (!res.ok) throw new Error('Location service unavailable');
            const data = await res.json();
            const city = data.address.city || data.address.town || data.address.village || data.address.suburb;
            const state = data.address.state;
            
            let detectedLocation = null;
            if (city && state) {
              detectedLocation = `${city}, ${state}`;
              setUserLocation({ city: detectedLocation, lat: latitude, lng: longitude });
              setLocationFilter(detectedLocation);
              setCity(prev => prev || city);
              setState(prev => prev || state);
            } else if (city) {
              detectedLocation = city;
              setUserLocation({ city: detectedLocation, lat: latitude, lng: longitude });
              setLocationFilter(detectedLocation);
              setCity(prev => prev || city);
            }
            resolve(detectedLocation);
          } catch (e) {
            console.warn("Location detection failed:", e);
            resolve(null);
          }
        }, (error) => {
          console.warn("Geolocation permission denied or failed:", error);
          resolve(null);
        });
      } else {
        resolve(null);
      }
    });
  };

  const handleSearch = async (page = 0) => {
    setSearching(true);
    setSearchError(null);
    setSearchDiagnostic(null);
    setCurrentPage(page);
    
    // Reset tokens if it's a new search
    if (page === 0) {
      setPageTokens([null]);
    }

    const locationFromQuery = searchQuery.match(/in\s+(.+)$/i)?.[1];
    
    // Prioritize: city/state > locationFromQuery > userLocation > default
    let rawLocation = (city && state) ? `${city}, ${state}` : (locationFromQuery || userLocation?.city || '');
    
    // Enforce City, State format and US country
    if (!city || !state) {
      // If we have a detected location, we can try to parse it
      if (userLocation?.city) {
        const parts = userLocation.city.split(', ');
        if (parts.length === 2) {
          setCity(parts[0]);
          setState(parts[1]);
        }
      } else {
        addNotification("Invalid Location", "Please enter both City and State.", "error");
        setSearching(false);
        return;
      }
    }
    
    const finalLocation = (city && state) ? `${city}, ${state}` : rawLocation;
    
    console.log('handleSearch debug:', { city, state, radius, searchQuery, finalLocation });
    
    try {
      const fetchPage = async (token: string | null) => {
        const params = new URLSearchParams({
          q: searchQuery || 'software engineer',
          location: finalLocation,
          radius: radius.toString(),
          job_type: jobTypeFilter,
          date_posted: datePostedFilter,
          ltype: remoteFilter ? '1' : '',
          sort_by: sortBy === 'date' ? 'date' : ''
        });
        
        if (token) {
          params.append('next_page_token', token);
        }
        
        const res = await fetch(`/api/jobs/search?${params.toString()}`, {
          headers: {
            'Accept': 'application/json',
            'Cache-Control': 'no-cache'
          }
        });
        
        if (!res.ok) {
          const data = await res.json();
          throw new Error(data.message || data.error || "Job search failed.");
        }
        
        const data = await res.json();
        
        // Handle SerpApi error in body
        if (data.error) {
          throw new Error(data.error);
        }
        
        return data;
      };

      // We want 10 results per page
      const currentToken = page === 0 ? null : pageTokens[page];
      
      const data = await fetchPage(currentToken);
      const items = data.items || [];
      const nextToken = data.serpapiPagination?.next_page_token;

      // Store the token for the NEXT page (page + 1)
      if (nextToken) {
        setPageTokens(prev => {
          const newTokens = [...prev];
          newTokens[page + 1] = nextToken;
          return newTokens;
        });
      }
      
      setSearchResults(items);
      setIsProjectEmpty(items.length === 0);
      setSearching(false);
      
      // Scroll to top of results
      const resultsContainer = document.getElementById('search-results-top');
      if (resultsContainer) {
        resultsContainer.scrollIntoView({ behavior: 'smooth' });
      }
    } catch (e: any) {
      logger.error("Search failed", e, { query: searchQuery, location: locationFilter });
      setSearchError(`Search failed: ${e.message || "Unknown error"}`);
      setSearchDiagnostic({
        message: e.message,
        stack: e.stack,
        name: e.name
      });
    } finally {
      setSearching(false);
    }
  };

  const handleGlobalChat = async (initialMessage?: string) => {
    const userMessage = initialMessage || globalChatInput;
    if (!userMessage.trim()) return;
    
    if (!initialMessage) setGlobalChatInput('');
    if (!initialMessage) setGlobalChatHistory(prev => [...prev, { role: 'user', text: userMessage }]);
    setIsGlobalChatLoading(true);

    try {
      const savedJobsContext = favorites.map(job => 
        `Job: ${job.jobData?.position || job.jobData?.jobTitle} at ${job.jobData?.company}\nDescription: ${job.jobData?.description}\nLocation: ${job.jobData?.location}\nSalary: ${job.jobData?.salary}`
      ).join('\n\n');

      const searchContext = searchQuery 
        ? `Current Search Query: ${searchQuery}\nLocation Filter: ${locationFilter}`
        : "No active search query.";

      const skillsetContext = emphasisKeywords 
        ? `User's Target Skillset/Keywords: ${emphasisKeywords}`
        : "No specific skillset/keywords set.";

      const userInfoContext = user 
        ? `User Name: ${user.name}\nUser Email: ${user.email}\nPhone: ${user.phone || 'N/A'}\nLocation: ${user.location || 'N/A'}\nProfessional Summary: ${user.professionalSummary || 'N/A'}\nExperience: ${JSON.stringify(user.experience || [])}\nEducation: ${JSON.stringify(user.education || [])}\nSkills: ${JSON.stringify(user.skills || [])}`
        : "User information not available.";

      const prompt = `You are a highly capable, objective career information engine for Proof Apply. 

KNOWLEDGE BASE:
- USER INFO:
${userInfoContext}

- SAVED JOBS:
${savedJobsContext}

- SEARCH CONTEXT:
${searchContext}

- SKILLSET/KEYWORDS:
${skillsetContext}

USER QUESTION: ${userMessage}

INSTRUCTIONS:
1. Restrict your knowledge to the information provided above. If asked about something outside this scope, explain that the focus is on career and job search within Proof Apply.
2. Reference specific details from saved jobs when relevant.
3. Be professional, concise, and factual. Use bullet points for lists.
4. Use strictly factual, third-person language. Avoid first-person language ("I", "me", "my") and emotional expressions.`;

      const response = await generateAIContent(prompt, {}, "gemini-3-flash-preview");

      setGlobalChatHistory(prev => [...prev, { role: 'model', text: response.text }]);
    } catch (e: any) {
      console.error("Chat failed", e);
      let errorMessage = "An error occurred. Please try again.";
      if (e.message?.includes("429") || e.message?.toLowerCase().includes("rate")) {
        errorMessage = "Request limit reached. Please wait and try again.";
      }
      setGlobalChatHistory(prev => [...prev, { role: 'model', text: errorMessage }]);
    } finally {
      setIsGlobalChatLoading(false);
    }
  };



  const exportComplianceReport = (filterType: 'all' | 'week' | 'application' = 'all', applicationId?: string) => {
    const doc = new jsPDF();
    const now = new Date();
    
    // Filter applications
    let filteredApps = [...applications];
    
    if (filterType === 'week') {
      const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      filteredApps = filteredApps.filter(a => new Date(a.createdAt) > weekAgo);
    } else if (filterType === 'application' && applicationId) {
      filteredApps = filteredApps.filter(a => a.id === applicationId);
    }

    doc.setFontSize(20);
    doc.text(`Proof Apply: ${filterType === 'application' ? 'Application' : 'Compliance'} Report`, 14, 22);
    
    doc.setFontSize(10);
    doc.setTextColor(100);
    doc.text(`Generated on: ${now.toLocaleString()}`, 14, 30);
    
    const tableData = filteredApps.map(app => [
      new Date(app.createdAt).toLocaleDateString(),
      app.company,
      app.position,
      app.status,
      app.matchScore !== undefined ? `${app.matchScore}%` : 'N/A',
      app.isManual ? 'Manual' : 'Verified Session',
      (app.hash || "").substring(0, 8)
    ]);

    autoTable(doc, {
      startY: 50,
      head: [['Date', 'Company', 'Position', 'Status', 'AI Score', 'Verification', 'Hash']],
      body: tableData,
      theme: 'striped',
      headStyles: { fillColor: [16, 185, 129] }
    });

    doc.save(`ProofApply_${filterType}_${applicationId || now.getTime()}.pdf`);
    
    trackEvent('compliance_report_exported', {
      filter_type: filterType,
      app_count: filteredApps.length
    });
  };

  useEffect(() => {
    const checkStripeSession = async () => {
      const urlParams = new URLSearchParams(window.location.search);
      const sessionId = urlParams.get('session_id');
      
      if (sessionId && user) {
        try {
          const response = await fetch('/api/stripe/verify-session', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ sessionId })
          });
          
          const data = await response.json();
          if (data.success) {
            addNotification(
              "SUBSCRIPTION ACTIVATED",
              "Your 1-day trial has been activated. Welcome to Proof Apply!",
              "success"
            );
            // Clean up URL
            window.history.replaceState({}, document.title, "/");
          }
        } catch (err) {
          console.error("Failed to verify Stripe session:", err);
        }
      }
    };

    if (user && !loading) {
      checkStripeSession();
    }
  }, [user, loading]);

  const handleLogout = async () => {
    try {
      await auth.signOut();
      setUser(null);
      setHasStarted(false);
      logger.info('User logged out');
    } catch (e: any) {
      logger.error('Logout failed', e);
    }
  };

  useEffect(() => {
    if (activeTab === 'search' && !userLocation) {
      detectLocation();
    }
  }, [activeTab, userLocation]);

  const startInterviewPrep = (job: any) => {
    setIsJobDetailModalOpen(false);
    setIsGlobalChatOpen(true);
    const contextMessage = `I'd like to prepare for an interview for the ${job.position || job.jobTitle} role at ${job.company}. 
    
    Job Details:
    Location: ${job.location}
    Description: ${job.description || 'Not provided'}
    
    Can you help me prepare by asking some common interview questions for this role and giving me feedback on my answers?`;
    
    setGlobalChatHistory(prev => [...prev, { role: 'user', text: "I'm ready to prep for my interview!" }]);
    handleGlobalChat(contextMessage);
  };

  const startCoverLetterDraft = (job: any) => {
    setIsJobDetailModalOpen(false);
    setIsGlobalChatOpen(true);
    const contextMessage = `I'd like to draft a cover letter for the ${job.position || job.jobTitle} role at ${job.company}. 
    
    Job Details:
    Location: ${job.location}
    Description: ${job.description || 'Not provided'}
    
    Based on my profile, can you write a professional and compelling cover letter for this position?`;
    
    setGlobalChatHistory(prev => [...prev, { role: 'user', text: "Help me write a cover letter!" }]);
    handleGlobalChat(contextMessage);
  };

  const startApplication = async (job: any) => {
    if (!job.url || !job.url.startsWith('http')) {
      addNotification("Invalid URL", "This job listing does not have a valid application URL.", "error");
      return;
    }

    // Ensure job is tracked in favorites first
    await ensureJobIsTracked(job);
    
    // Track GA Event
    trackEvent('job_link_click', {
      job_id: job.id,
      job_title: job.position,
      company: job.company,
      is_ai_recommended: !!job.isAI,
      click_location: 'search_results_button'
    });

    trackEvent('job_application_start', {
      job_id: job.id,
      job_title: job.position,
      company: job.company,
      is_ai_recommended: !!job.isAI
    });

    window.open(job.url, '_blank');
  };

  return (
    <ErrorBoundary>
      <NotificationContext.Provider value={{ addNotification, removeNotification }}>
        <AnimatePresence mode="wait">
        {currentPath === '/privacy-policy' ? (
          <motion.div key="privacy" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <PrivacyPolicy onBack={() => navigate('/')} />
          </motion.div>
        ) : currentPath === '/terms-of-service' ? (
          <motion.div key="terms" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <TermsOfService onBack={() => navigate('/')} />
          </motion.div>
        ) : loading ? (
          <motion.div 
            key="loading"
            initial={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="min-h-screen bg-[#0a0a0a] flex flex-col items-center justify-center relative overflow-hidden"
          >
            {/* Background Glow */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-emerald-500/10 blur-[120px] rounded-full pointer-events-none" />
            
            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="relative z-10 flex flex-col items-center gap-8"
            >
              <div className="relative">
                <motion.div 
                  animate={{ 
                    rotate: 360,
                    scale: [1, 1.1, 1]
                  }}
                  transition={{ 
                    rotate: { duration: 4, repeat: Infinity, ease: "linear" },
                    scale: { duration: 2, repeat: Infinity, ease: "easeInOut" }
                  }}
                  className="w-24 h-24 rounded-[32px] border-2 border-emerald-500/20 flex items-center justify-center relative"
                >
                  <div className="absolute inset-0 rounded-[32px] border-t-2 border-emerald-500 animate-spin" style={{ animationDuration: '1.5s' }} />
                  <img src={logoGreen} alt="Proof Apply" className="w-12 h-12" referrerPolicy="no-referrer" />
                </motion.div>
              </div>

              <div className="flex flex-col items-center gap-3">
                <motion.h2 
                  animate={{ opacity: [0.4, 1, 0.4] }}
                  transition={{ duration: 2, repeat: Infinity }}
                  className="text-emerald-500 font-black tracking-[0.3em] text-sm uppercase"
                >
                  {loadingMessage}
                </motion.h2>
              </div>
            </motion.div>
          </motion.div>
        ) : (!user || (user && !user.profileComplete && !hasStarted)) ? (
          <motion.div 
            key="landing"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <LandingPage 
              onSignIn={() => {
                if (user) setHasStarted(true);
                else setShowLoginModal(true);
              }} 
              onNavigate={navigate}
              isAuthenticated={!!user}
              onGetStarted={() => setHasStarted(true)}
            />
            <AnimatePresence>
              {showLoginModal && (
                <Auth 
                  onClose={() => setShowLoginModal(false)} 
                  onSuccess={() => {
                    setShowLoginModal(false);
                    setHasStarted(true);
                  }}
                />
              )}
            </AnimatePresence>
          </motion.div>
        ) : user && !user.profileComplete ? (
          <motion.div 
            key="onboarding"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="min-h-screen"
          >
            <OnboardingWizard user={user} onComplete={() => setUser(prev => prev ? { ...prev, profileComplete: true } : null)} />
          </motion.div>
        ) : user.subscription?.status !== 'active' && activeTab !== 'settings' ? (
          <motion.div 
            key="subscription-gate"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="min-h-screen bg-black flex items-center justify-center p-6"
          >
            <div className="max-w-md w-full bg-zinc-900 border border-zinc-800 rounded-[40px] p-10 text-center space-y-8 shadow-2xl">
              <div className="w-20 h-20 bg-emerald-500/10 rounded-3xl flex items-center justify-center mx-auto">
                <ShieldAlert className="w-10 h-10 text-emerald-500" />
              </div>
              <div className="space-y-3">
                <h2 className="text-3xl font-black tracking-tighter uppercase">Subscription Required</h2>
                <p className="text-zinc-400 font-medium leading-relaxed">
                  Proof Apply is a sovereign verification system. To maintain the integrity of your audit trail, an active subscription is required.
                </p>
              </div>
              
              <div className="bg-black/50 rounded-3xl p-6 border border-white/5 text-left space-y-4">
                <div className="flex items-center gap-3">
                  <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                  <span className="text-sm font-bold text-zinc-300">1 Day Trial for $0.99</span>
                </div>
                <div className="flex items-center gap-3">
                  <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                  <span className="text-sm font-bold text-zinc-300">Unlimited Job Tracking</span>
                </div>
                <div className="flex items-center gap-3">
                  <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                  <span className="text-sm font-bold text-zinc-300">AI Compliance Reports</span>
                </div>
              </div>

              <div className="space-y-4">
                <button
                  onClick={() => setActiveTab('settings')}
                  className="w-full bg-emerald-500 hover:bg-emerald-400 text-black font-black py-4 rounded-2xl transition-all shadow-xl shadow-emerald-500/20 uppercase tracking-widest text-sm"
                >
                  Go to Subscription Settings
                </button>
                <button
                  onClick={handleLogout}
                  className="w-full text-zinc-500 hover:text-white font-bold text-xs uppercase tracking-widest transition-colors"
                >
                  Sign Out
                </button>
              </div>
            </div>
          </motion.div>
        ) : (
          <motion.div 
            key="app"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="min-h-screen bg-[#0a0a0a] text-zinc-100 flex flex-col md:flex-row"
          >
            {/* Mobile Header */}
            <header className="md:hidden bg-zinc-900 border-b border-zinc-800 p-4 flex items-center justify-between sticky top-0 z-40">
              <div className="flex items-center gap-2">
                <img src={logoGreen} alt="Proof Apply Logo" className="w-6 h-6" referrerPolicy="no-referrer" />
                <span className="font-bold text-lg tracking-tight">Proof Apply</span>
              </div>
              <button 
                onClick={() => setShowMobileMenu(!showMobileMenu)}
                className="p-2 text-zinc-400 hover:text-white"
              >
                {showMobileMenu ? <X className="w-6 h-6" /> : <LayoutDashboard className="w-6 h-6" />}
              </button>
            </header>

            {/* Mobile Menu Overlay */}
            <AnimatePresence>
              {showMobileMenu && (
                <motion.div 
                  initial={{ opacity: 0, y: -20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  className="md:hidden fixed inset-0 top-[65px] bg-[#0a0a0a] z-30 p-6 space-y-6"
                >
                    <nav className="space-y-4">
                      <NavButton active={activeTab === 'dashboard'} onClick={() => { setActiveTab('dashboard'); setShowMobileMenu(false); }} icon={<LayoutDashboard className="w-5 h-5" />} label="Dashboard" />
                      <NavButton active={activeTab === 'search'} onClick={() => { setActiveTab('search'); setShowMobileMenu(false); }} icon={<Search className="w-5 h-5" />} label="Job Search" />
                      <NavButton active={activeTab === 'my-jobs'} onClick={() => { setActiveTab('my-jobs'); setShowMobileMenu(false); }} icon={<Heart className="w-5 h-5" />} label="My Jobs" />
                      <NavButton active={activeTab === 'profile'} onClick={() => { setActiveTab('profile'); setShowMobileMenu(false); }} icon={<UserIcon className="w-5 h-5" />} label="Profile" />
                    </nav>

                    <div className="px-4 py-4 bg-zinc-900/50 rounded-2xl border border-zinc-800/50 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 bg-emerald-500/10 rounded-full flex items-center justify-center">
                          <ShieldCheck className="w-4 h-4 text-emerald-500" />
                        </div>
                        <span className="text-xs font-black text-zinc-400 uppercase tracking-widest">Status</span>
                      </div>
                      <span className="text-sm font-black text-emerald-500 uppercase tracking-widest">{user.subscription?.status === 'active' ? 'Active' : 'Inactive'}</span>
                    </div>
                  <div className="pt-6 border-t border-zinc-800 space-y-4">
                    <button 
                      onClick={() => { setActiveTab('settings'); setShowMobileMenu(false); }}
                      className={`w-full flex items-center gap-3 p-3 rounded-2xl transition-all ${activeTab === 'settings' ? 'bg-zinc-800 ring-1 ring-zinc-700' : 'bg-zinc-900/50'}`}
                    >
                      <img src={user.picture || `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name)}&background=10b981&color=fff`} className="w-10 h-10 rounded-full border border-zinc-700" alt={user.name} />
                      <div className="overflow-hidden text-left">
                        <p className="text-sm font-bold truncate text-white">{user.name}</p>
                        <p className="text-xs text-zinc-500 truncate">{user.email}</p>
                      </div>
                    </button>
                    <button 
                      onClick={handleLogout}
                      className="w-full flex items-center gap-2 p-2 text-red-400 font-bold mt-2"
                    >
                      <LogOut className="w-4 h-4" />
                      Sign Out
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Sidebar (Desktop) */}
            <aside className="w-56 border-r border-zinc-800 flex flex-col p-4 hidden md:flex h-screen sticky top-0">
              <div className="flex items-center gap-2 mb-8 px-2">
                <img src={logoGreen} alt="Proof Apply Logo" className="w-6 h-6" referrerPolicy="no-referrer" />
                <span className="font-bold text-lg tracking-tight">Proof Apply</span>
              </div>

              <nav className="flex-1 space-y-1">
                <NavButton active={activeTab === 'dashboard'} onClick={() => setActiveTab('dashboard')} icon={<LayoutDashboard className="w-4 h-4" />} label="Dashboard" />
                <NavButton active={activeTab === 'search'} onClick={() => setActiveTab('search')} icon={<Search className="w-4 h-4" />} label="Job Search" />
                <NavButton active={activeTab === 'my-jobs'} onClick={() => setActiveTab('my-jobs')} icon={<Heart className="w-4 h-4" />} label="My Jobs" />
                <NavButton active={activeTab === 'profile'} onClick={() => setActiveTab('profile')} icon={<UserIcon className="w-4 h-4" />} label="Profile" />
                
                <div className="mt-8 px-2 py-4 bg-zinc-900/50 rounded-2xl border border-zinc-800/50">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 bg-emerald-500/10 rounded-full flex items-center justify-center">
                        <ShieldCheck className="w-3 h-3 text-emerald-500" />
                      </div>
                      <span className="text-[10px] font-black text-zinc-400 uppercase tracking-widest">Subscription</span>
                    </div>
                    <span className="text-[10px] font-black text-emerald-500 uppercase tracking-widest">{user.subscription?.status === 'active' ? 'Active' : 'Inactive'}</span>
                  </div>
                  {user.subscription?.status !== 'active' && (
                    <button 
                      onClick={() => setActiveTab('settings')}
                      className="w-full py-2 bg-emerald-500 text-black text-[10px] font-black uppercase tracking-widest rounded-lg hover:bg-emerald-400 transition-all"
                    >
                      Subscribe Now
                    </button>
                  )}
                </div>

                <div className="mt-auto pt-8 px-2 space-y-2">
                  <button 
                    onClick={() => navigate('/privacy-policy')}
                    className="block text-[10px] font-bold text-zinc-600 hover:text-emerald-500 uppercase tracking-widest transition-colors"
                  >
                    Privacy Policy
                  </button>
                  <button 
                    onClick={() => navigate('/terms-of-service')}
                    className="block text-[10px] font-bold text-zinc-600 hover:text-emerald-500 uppercase tracking-widest transition-colors"
                  >
                    Terms of Service
                  </button>
                </div>
              </nav>

              <div className="pt-4 border-t border-zinc-800">
                <button 
                  onClick={() => setActiveTab('settings')}
                  className={`w-full flex items-center gap-2 p-2 mb-3 rounded-xl transition-all hover:bg-zinc-800/50 group ${activeTab === 'settings' ? 'bg-zinc-800 ring-1 ring-zinc-700' : ''}`}
                >
                  <img src={user.picture || `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name)}&background=10b981&color=fff`} className="w-8 h-8 rounded-full border border-zinc-700 group-hover:border-emerald-500/50 transition-colors" alt={user.name} />
                  <div className="overflow-hidden text-left">
                    <p className="text-xs font-bold truncate group-hover:text-emerald-500 transition-colors text-white">{user.name}</p>
                    <p className="text-[10px] text-zinc-500 truncate">{user.email}</p>
                  </div>
                </button>
                <button 
                  onClick={handleLogout}
                  className="w-full flex items-center gap-2 p-2 text-red-400 font-bold text-[10px] hover:bg-red-500/10 rounded-lg transition-colors"
                >
                  <LogOut className="w-3 h-3" />
                  Sign Out
                </button>
              </div>
            </aside>

            {/* Main Content */}
            <main className="flex-1 overflow-y-auto p-4 md:p-8 relative">
      <AnimatePresence>
        {isJobDetailModalOpen && selectedJob && (
          <div className="fixed inset-0 z-[100] bg-zinc-950">
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 20 }}
              className="bg-zinc-900 w-full h-full overflow-hidden flex flex-col"
            >
              <div className="p-6 border-b border-zinc-800 flex justify-between items-center bg-zinc-900/50">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-emerald-500/10 rounded-xl flex items-center justify-center border border-emerald-500/20">
                    <Briefcase className="w-5 h-5 text-emerald-500" />
                  </div>
                  <h2 className="text-xl font-bold text-white">Job Details</h2>
                </div>
                <button 
                  onClick={() => setIsJobDetailModalOpen(false)}
                  className="p-2 hover:bg-zinc-800 rounded-xl text-zinc-500 transition-colors"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-8 md:p-10 space-y-8 scrollbar-hide">
                <div className="flex flex-col md:flex-row justify-between items-start gap-6">
                  <div className="space-y-4 flex-1">
                    <div className="space-y-2">
                      <h1 className="text-3xl font-black tracking-tighter text-white leading-tight">
                        {selectedJob.position || selectedJob.jobTitle}
                      </h1>
                      <div className="flex flex-wrap items-center gap-4 text-zinc-400 font-medium">
                        <span className="flex items-center gap-2">
                          <Building2 className="w-5 h-5 text-emerald-500" />
                          {selectedJob.company}
                        </span>
                        <span className="flex items-center gap-2">
                          <MapPin className="w-5 h-5 text-emerald-500" />
                          {selectedJob.location}
                        </span>
                        {selectedJob.salary && (
                          <span className="flex items-center gap-2">
                            <BarChart3 className="w-5 h-5 text-emerald-500" />
                            {selectedJob.salary}
                          </span>
                        )}
                      </div>
                    </div>
                    
                    <div className="flex flex-wrap gap-2">
                      <span className="bg-zinc-800 text-zinc-300 text-xs font-bold px-3 py-1 rounded-full border border-white/5">
                        {selectedJob.type || 'Full-time'}
                      </span>
                      <span className="bg-zinc-800 text-zinc-300 text-xs font-bold px-3 py-1 rounded-full border border-white/5">
                        {selectedJob.postedAt || 'Recently Posted'}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-col gap-3 w-full md:w-auto">
                    {selectedJob.url && (
                      <button 
                        onClick={() => startApplication(selectedJob)}
                        className="bg-emerald-500 hover:bg-emerald-400 text-black font-bold px-6 py-3 rounded-2xl transition-all flex items-center justify-center gap-3 shadow-lg shadow-emerald-500/20"
                      >
                        Go to Application
                        <ExternalLink className="w-5 h-5" />
                      </button>
                    )}
                    <button 
                      onClick={() => startInterviewPrep(selectedJob)}
                      className="bg-purple-500 hover:bg-purple-400 text-white font-bold px-6 py-3 rounded-2xl transition-all flex items-center justify-center gap-3 shadow-lg shadow-purple-500/20"
                    >
                      Prep for Interview
                      <BrainCircuit className="w-5 h-5" />
                    </button>
                    <button 
                      onClick={() => startCoverLetterDraft(selectedJob)}
                      className="bg-blue-500 hover:bg-blue-400 text-white font-bold px-6 py-3 rounded-2xl transition-all flex items-center justify-center gap-3 shadow-lg shadow-blue-500/20"
                    >
                      Draft Cover Letter
                      <FileText className="w-5 h-5" />
                    </button>
                    <button 
                      onClick={() => toggleFavorite(selectedJob)}
                      className={`p-4 rounded-2xl transition-all border flex items-center justify-center gap-2 font-bold ${
                        favorites.find(f => f.jobId === selectedJob.id) 
                          ? 'bg-red-500/20 border-red-500/30 text-red-500' 
                          : 'bg-zinc-800 border-zinc-700 text-zinc-400 hover:text-white hover:border-zinc-600'
                      }`}
                    >
                      <Heart className={`w-5 h-5 ${favorites.find(f => f.jobId === selectedJob.id) ? 'fill-current' : ''}`} />
                      {favorites.find(f => f.jobId === selectedJob.id) ? 'Saved' : 'Save'}
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 pt-8 border-t border-zinc-800">
                  <div className="lg:col-span-2 space-y-8">
                    <section className="space-y-4">
                      <h3 className="text-xl font-bold text-white flex items-center gap-2">
                        <FileText className="w-5 h-5 text-emerald-500" />
                        Job Description
                      </h3>
                      <div className="text-zinc-400 leading-relaxed whitespace-pre-wrap font-medium text-sm">
                        {selectedJob.description || "No description provided."}
                      </div>
                    </section>
                  </div>

                  <div className="space-y-6">
                    <section className="bg-purple-500/5 border border-purple-500/20 rounded-3xl p-6 space-y-6 relative overflow-hidden">
                      <div className="absolute top-0 right-0 p-4 opacity-10">
                        <BrainCircuit className="w-16 h-16 text-purple-400" />
                      </div>
                      
                      <div className="space-y-2 relative z-10">
                        <h3 className="text-lg font-bold text-white flex items-center gap-2">
                          <Sparkles className="w-5 h-5 text-purple-400" />
                          AI Analysis
                        </h3>
                        <p className="text-xs text-purple-300/60 font-bold uppercase tracking-widest">Powered by Gemini 3.1 Pro</p>
                      </div>

                      {analyzingJobId === selectedJob.id ? (
                        <div className="space-y-4 animate-pulse">
                          <div className="h-12 bg-purple-500/20 rounded-xl w-full" />
                          <div className="space-y-2">
                            <div className="h-4 bg-purple-500/10 rounded-lg w-full" />
                            <div className="h-4 bg-purple-500/10 rounded-lg w-5/6" />
                            <div className="h-4 bg-purple-500/10 rounded-lg w-4/6" />
                          </div>
                        </div>
                      ) : (jobInsights[selectedJob.id] || favorites.find(f => f.jobId === selectedJob.id)?.insights) ? (
                        <div className="space-y-6 relative z-10">
                          <div className="grid grid-cols-2 gap-4">
                            <div className="bg-black/40 rounded-2xl p-4 border border-purple-500/10">
                              <p className="text-[10px] font-black text-purple-300/60 uppercase tracking-tighter mb-1">Match Score</p>
                              <p className="text-2xl font-black text-emerald-400">
                                {(jobInsights[selectedJob.id]?.matchScore || favorites.find(f => f.jobId === selectedJob.id)?.insights?.matchScore)}%
                              </p>
                            </div>
                            <div className="bg-black/40 rounded-2xl p-4 border border-purple-500/10">
                              <p className="text-[10px] font-black text-purple-300/60 uppercase tracking-tighter mb-1">Relevance</p>
                              <p className="text-2xl font-black text-blue-400">
                                {(jobInsights[selectedJob.id]?.relevanceScore || favorites.find(f => f.jobId === selectedJob.id)?.insights?.relevanceScore)}%
                              </p>
                            </div>
                          </div>
                          
                          <div className="space-y-3">
                            <p className="text-xs text-purple-100/90 leading-relaxed font-medium italic">
                              "{(jobInsights[selectedJob.id]?.explanation || favorites.find(f => f.jobId === selectedJob.id)?.insights?.explanation)}"
                            </p>
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-4 text-center py-4">
                          <p className="text-sm text-zinc-500">No analysis available for this listing yet.</p>
                          <button 
                            onClick={async () => {
                              await ensureJobIsTracked(selectedJob);
                              analyzeJob(selectedJob);
                            }}
                            className="w-full bg-purple-500 hover:bg-purple-400 text-white font-bold py-3 rounded-xl transition-all flex items-center justify-center gap-2"
                          >
                            <BrainCircuit className="w-5 h-5" />
                            Analyze with AI
                          </button>
                        </div>
                      )}
                    </section>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

        {activeTab === 'dashboard' && (
          <motion.div 
            key="dashboard"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="space-y-8"
          >
              <header className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                <div>
                  <h2 className="text-3xl font-bold tracking-tight">Overview</h2>
                  <p className="text-zinc-500">Real-time verification and activity tracking.</p>
                </div>
                <div className="flex items-center gap-3">
                  <button 
                    onClick={() => setActiveTab('search')}
                    className="bg-emerald-500 hover:bg-emerald-600 text-black font-bold px-6 py-2 rounded-xl transition-all flex items-center gap-2 shadow-lg shadow-emerald-500/20"
                  >
                    <Search className="w-5 h-5" />
                    New Application
                  </button>
                </div>
              </header>

              {/* Stats Grid */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <StatCard 
                  label="Compliance Status" 
                  value={weeklyUniqueAppsCount >= 3 ? "Compliant" : "Action Required"} 
                  progress={Math.min(100, (weeklyUniqueAppsCount / 3) * 100)}
                  sub={`${3 - weeklyUniqueAppsCount > 0 ? `${3 - weeklyUniqueAppsCount} more needed` : 'Weekly target met'}`}
                  icon={<ShieldAlert className={`w-5 h-5 ${weeklyUniqueAppsCount >= 3 ? 'text-emerald-500' : 'text-amber-500'}`} />}
                />
                <StatCard 
                  label="Weekly Goal" 
                  value={`${weeklyUniqueAppsCount}/3`} 
                  progress={Math.min(100, (weeklyUniqueAppsCount / 3) * 100)}
                  sub="Unique applications this week"
                  icon={<Target className="w-5 h-5 text-emerald-500" />}
                />
                <StatCard 
                  label="Verification Rate" 
                  value={`${applications.length > 0 ? Math.round((applications.filter(a => !a.isManual).length / applications.length) * 100) : 0}%`} 
                  sub="Verified vs self-reported"
                  icon={<ShieldCheck className="w-5 h-5 text-emerald-500" />}
                />
              </div>

              <div className="max-w-4xl mx-auto">
                {/* Compliance To-Do List */}
                <section className="space-y-6">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xl font-bold flex items-center gap-2">
                      <ListTodo className="w-5 h-5 text-emerald-500" />
                      Compliance Tasks
                    </h3>
                  </div>

                  <div className="bg-zinc-900/30 border border-zinc-800/50 rounded-2xl p-4 md:p-6 backdrop-blur-sm space-y-4">
                    {todos.length === 0 ? (
                      <div className="text-center py-20">
                        <CheckCircle2 className="w-16 h-16 text-zinc-800 mx-auto mb-4" />
                        <p className="text-zinc-500 text-lg">All caught up with your compliance tasks!</p>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {todos.map(todo => (
                          <div 
                            key={todo.id} 
                            onClick={() => toggleTodo(todo.id, todo.completed)}
                            className={`group flex items-start gap-4 p-5 rounded-2xl border transition-all cursor-pointer ${
                              todo.completed 
                                ? 'bg-zinc-900/20 border-zinc-800/50 opacity-50' 
                                : 'bg-zinc-900 border-zinc-800 hover:border-emerald-500/30 shadow-lg hover:shadow-emerald-500/5'
                            }`}
                          >
                            <div className={`mt-0.5 w-6 h-6 rounded-full border-2 flex items-center justify-center transition-colors shrink-0 ${
                              todo.completed 
                                ? 'bg-emerald-500 border-emerald-500' 
                                : 'border-zinc-700 group-hover:border-emerald-500/50'
                            }`}>
                              {todo.completed && <Check className="w-3.5 h-3.5 text-black font-bold" />}
                            </div>
                            <div className="flex-1 space-y-2">
                              <p className={`text-base font-medium leading-tight ${todo.completed ? 'text-zinc-500 line-through' : 'text-zinc-200'}`}>
                                {todo.task}
                              </p>
                              <div className="flex items-center gap-3">
                                <span className={`text-[10px] font-black uppercase tracking-widest px-2 py-0.5 rounded ${
                                  todo.priority === 'high' ? 'bg-red-500/10 text-red-500' : 
                                  todo.priority === 'medium' ? 'bg-amber-500/10 text-amber-500' : 
                                  'bg-blue-500/10 text-blue-500'
                                }`}>
                                  {todo.priority}
                                </span>
                                {todo.dueDate && (
                                  <span className="text-[10px] text-zinc-600 flex items-center gap-1.5">
                                    <Calendar className="w-3 h-3" />
                                    {new Date(todo.dueDate).toLocaleDateString()}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                    
                    <div className="pt-4">
                      <button 
                        onClick={() => setActiveTab('search')}
                        className="w-full py-4 bg-emerald-500/5 hover:bg-emerald-500/10 border border-emerald-500/20 rounded-2xl text-emerald-500 text-sm font-bold uppercase tracking-widest transition-all flex items-center justify-center gap-2"
                      >
                        <Search className="w-4 h-4" />
                        Find More Jobs to Meet Requirements
                      </button>
                    </div>
                  </div>
                </section>
              </div>
            </motion.div>
          )}

          {activeTab === 'search' && (
            <motion.div 
              key="search"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-8"
            >
              {/* Material 3 Inspired Search Header */}
              <div className="bg-zinc-900/40 border border-zinc-800/50 rounded-[24px] p-4 md:p-6 space-y-6 shadow-2xl backdrop-blur-md relative overflow-hidden group">
                <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500/5 blur-[100px] rounded-full -mr-32 -mt-32 group-hover:bg-emerald-500/10 transition-colors duration-700" />
                
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-8 relative z-10">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-emerald-500/10 rounded-2xl flex items-center justify-center shadow-inner border border-emerald-500/20 group-hover:scale-105 transition-transform duration-500">
                      <Search className="w-6 h-6 text-emerald-500" />
                    </div>
                    <div>
                      <h2 className="text-2xl font-bold tracking-tight text-white mb-0.5">Job Search</h2>
                      <p className="text-zinc-400 text-xs font-medium tracking-wide">Find opportunities and track your application session.</p>
                    </div>
                  </div>
                </div>

                {/* Unified Search Bar - M3 Style */}
                <div className="flex flex-col lg:flex-row items-stretch gap-3 bg-zinc-950/90 border border-zinc-800/80 rounded-2xl p-2 shadow-xl group/search transition-all focus-within:border-emerald-500/40 focus-within:ring-4 focus-within:ring-emerald-500/5 relative z-10">
                  <div className="flex-1 flex items-center px-4 gap-3 group/input">
                    <Search className="w-5 h-5 text-zinc-600 group-focus-within/input:text-emerald-500 transition-colors duration-300" />
                    <div className="flex-1 flex flex-col">
                      <span className="text-[9px] font-bold uppercase tracking-[0.15em] text-zinc-600 group-focus-within/input:text-emerald-500/70 transition-colors">What</span>
                      <input 
                        type="text" 
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleSearch(0)}
                        placeholder="Job title, keywords, or company..."
                        className="bg-transparent border-none outline-none w-full text-zinc-100 placeholder:text-zinc-700 py-0.5 text-sm font-medium selection:bg-emerald-500/30"
                      />
                    </div>
                  </div>

                  <div className="hidden lg:block w-px bg-zinc-800/50 my-2" />

                  <div className="flex-1 flex items-center px-4 gap-3 group/input">
                    <MapPin className="w-5 h-5 text-zinc-600 group-focus-within/input:text-emerald-500 transition-colors duration-300" />
                    <div className="flex-1 flex flex-col">
                      <span className="text-[9px] font-bold uppercase tracking-[0.15em] text-zinc-600 group-focus-within/input:text-emerald-500/70 transition-colors">City</span>
                      <input 
                        type="text" 
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleSearch(0)}
                        placeholder="City..."
                        className="bg-transparent border-none outline-none w-full text-zinc-100 placeholder:text-zinc-700 py-0.5 text-sm font-medium selection:bg-emerald-500/30"
                      />
                    </div>
                    <div className="flex-1 flex flex-col">
                      <span className="text-[9px] font-bold uppercase tracking-[0.15em] text-zinc-600 group-focus-within/input:text-emerald-500/70 transition-colors">State</span>
                      <select 
                        value={state}
                        onChange={(e) => setState(e.target.value)}
                        className="bg-transparent border-none outline-none w-full text-zinc-100 placeholder:text-zinc-700 py-0.5 text-sm font-medium selection:bg-emerald-500/30"
                      >
                        <option value="">Select State...</option>
                        {US_STATES.map(s => <option key={s} value={s}>{s}</option>)}
                      </select>
                    </div>
                  </div>

                  <button 
                    onClick={() => handleSearch(0)}
                    disabled={searching}
                    className="bg-emerald-500 hover:bg-emerald-400 text-black font-bold px-8 py-3 rounded-xl transition-all disabled:opacity-50 shadow-lg shadow-emerald-500/20 text-sm flex items-center justify-center gap-2 active:scale-95 hover:shadow-emerald-500/30"
                  >
                    {searching ? (
                      <div className="w-4 h-4 border-2 border-black/20 border-t-black rounded-full animate-spin" />
                    ) : (
                      <>
                        <Search className="w-4 h-4" />
                        <span>Find Jobs</span>
                      </>
                    )}
                  </button>
                </div>

                {/* Material 3 Filter Chips - Refined */}
                <div className="flex flex-wrap items-center gap-2 relative z-10">
                  <div className="flex items-center gap-2 px-3 py-2 bg-zinc-950/50 border border-zinc-800 rounded-xl text-zinc-500 select-none">
                    <Filter className="w-3 h-3" />
                    <span className="text-[9px] font-bold uppercase tracking-[0.15em]">Filters</span>
                  </div>

                  <div className="relative group/select">
                    <select 
                      value={jobTypeFilter}
                      onChange={(e) => setJobTypeFilter(e.target.value)}
                      className={`appearance-none bg-zinc-950 border border-zinc-800 text-xs rounded-xl px-4 py-2 outline-none focus:ring-2 focus:ring-emerald-500/50 transition-all pr-8 hover:border-zinc-700 cursor-pointer font-medium ${jobTypeFilter ? 'border-emerald-500/50 text-emerald-500 bg-emerald-500/5' : 'text-zinc-400'}`}
                    >
                      <option value="">Job Type</option>
                      <option value="FULLTIME">Full-time</option>
                      <option value="PARTTIME">Part-time</option>
                      <option value="CONTRACTOR">Contract</option>
                      <option value="INTERN">Internship</option>
                    </select>
                    <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-3 h-3 text-zinc-600 pointer-events-none group-hover/select:text-zinc-400 transition-colors" />
                  </div>

                  <div className="relative group/select">
                    <select 
                      value={datePostedFilter}
                      onChange={(e) => setDatePostedFilter(e.target.value)}
                      className={`appearance-none bg-zinc-950 border border-zinc-800 text-xs rounded-xl px-4 py-2 outline-none focus:ring-2 focus:ring-emerald-500/50 transition-all pr-8 hover:border-zinc-700 cursor-pointer font-medium ${datePostedFilter ? 'border-emerald-500/50 text-emerald-500 bg-emerald-500/5' : 'text-zinc-400'}`}
                    >
                      <option value="">Date Posted</option>
                      <option value="today">Last 24 hours</option>
                      <option value="3days">Last 3 days</option>
                      <option value="week">Last 7 days</option>
                      <option value="month">Last 30 days</option>
                    </select>
                    <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-3 h-3 text-zinc-600 pointer-events-none group-hover/select:text-zinc-400 transition-colors" />
                  </div>

                  <button 
                    onClick={() => setRemoteFilter(!remoteFilter)}
                    className={`px-4 py-2 rounded-xl text-xs font-bold transition-all border flex items-center gap-2 ${
                      remoteFilter 
                        ? 'bg-emerald-500/10 border-emerald-500/50 text-emerald-500 shadow-[0_0_15px_rgba(16,185,129,0.15)]' 
                        : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:border-zinc-700'
                    }`}
                  >
                    <div className={`w-2 h-2 rounded-full transition-all duration-500 ${remoteFilter ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.8)] scale-110' : 'bg-zinc-700'}`} />
                    Remote Only
                  </button>

                  <div className="h-6 w-px bg-zinc-800/50 mx-1 hidden md:block" />

                  <div className="relative group/select">
                    <select 
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value)}
                      className="appearance-none bg-zinc-950 border border-zinc-800 text-xs rounded-xl px-4 py-2 outline-none focus:ring-2 focus:ring-emerald-500/50 transition-all pr-8 hover:border-zinc-700 cursor-pointer text-zinc-400 font-medium"
                    >
                      <option value="relevance">Sort by: Relevance</option>
                      <option value="date">Sort by: Date</option>
                    </select>
                    <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-3 h-3 text-zinc-600 pointer-events-none group-hover/select:text-zinc-400 transition-colors" />
                  </div>

                  {(jobTypeFilter || datePostedFilter || remoteFilter || sortBy !== 'relevance') && (
                    <motion.button 
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      onClick={() => {
                        setJobTypeFilter('');
                        setDatePostedFilter('');
                        setRemoteFilter(false);
                        setSortBy('relevance');
                      }}
                      className="flex items-center gap-2 px-5 py-3 text-zinc-500 hover:text-emerald-500 transition-colors text-[10px] font-bold uppercase tracking-[0.2em] group ml-auto"
                    >
                      <X className="w-4 h-4 group-hover:rotate-90 transition-transform duration-300" />
                      Clear All
                    </motion.button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-2">
                {searchError && (
                  <div className="p-6 bg-red-500/10 border border-red-500/50 rounded-2xl text-red-500 space-y-3">
                    <div>
                      <p className="font-bold mb-1">Search Error</p>
                      <p className="text-sm">{searchError}</p>
                    </div>
                    
                    {searchDiagnostic && (
                      <div className="bg-black/40 p-3 rounded-lg font-mono text-[10px] text-red-400 overflow-x-auto">
                        <p className="font-bold mb-1 uppercase opacity-50">Diagnostic Info:</p>
                        <pre>{JSON.stringify(searchDiagnostic, null, 2)}</pre>
                      </div>
                    )}

                    <div className="flex flex-wrap gap-4 pt-2">
                      <a 
                        href="https://serpapi.com/dashboard" 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="text-xs underline font-bold text-emerald-500"
                      >
                        Check SerpApi Dashboard →
                      </a>
                      <a 
                        href="https://serpapi.com/manage-api-key" 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="text-xs underline font-medium"
                      >
                        Verify API Key →
                      </a>
                    </div>
                  </div>
                )}

                {searching && (
                  <div className="p-12 text-center space-y-4">
                    <div className="flex justify-center">
                      <div className="w-12 h-12 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin" />
                    </div>
                    <div className="space-y-1">
                      <p className="text-emerald-500 font-bold animate-pulse">Searching Google Jobs...</p>
                      <p className="text-xs text-zinc-500">Fetching live listings via SerpApi</p>
                    </div>
                  </div>
                )}
                {searchResults.length === 0 && !searching && !searchError && (
                  <div id="no-results-container" className="p-12 text-center border border-dashed border-zinc-800 rounded-3xl space-y-6 bg-zinc-900/20">
                    <div className="flex justify-center">
                      <div className="p-4 bg-zinc-800/50 rounded-full text-zinc-600">
                        <Search className="w-8 h-8" />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <p className="text-xl font-bold text-white">
                        {isProjectEmpty 
                          ? "Initializing Search Index..." 
                          : "No matches found"}
                      </p>
                      <p className="text-zinc-500 max-w-md mx-auto">
                        {isProjectEmpty 
                          ? "We're setting up your local job search database. This usually takes less than a minute." 
                          : "We couldn't find any jobs matching your current filters. Try expanding your search radius, changing the location, or using broader keywords to find more opportunities."}
                      </p>
                    </div>
                    {!isProjectEmpty && (
                      <div className="flex flex-col items-center gap-4">
                        <button 
                          onClick={() => {
                            setSearchQuery("");
                            setRadius(25);
                            handleSearch();
                          }}
                          className="bg-emerald-500 hover:bg-emerald-600 text-black font-bold px-6 py-2 rounded-xl transition-all shadow-lg shadow-emerald-500/20"
                        >
                          Reset Search Filters
                        </button>
                        <p className="text-xs text-zinc-600 italic">
                          Tip: Try searching for "Remote" or "Hybrid" if local results are limited.
                        </p>
                      </div>
                    )}
                    {isProjectEmpty && (
                      <div className="flex justify-center">
                        <div className="w-6 h-6 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
                      </div>
                    )}
                  </div>
                )}
                {searchResults.length > 0 && (
                  <>
                    <div id="search-results-top" className="flex items-center justify-between mb-2">
                      <h3 className="text-lg font-bold text-white">
                        Showing {searchResults.length} results
                      </h3>
                    </div>

                {searchResults.map((job, i) => (
                  <motion.div 
                    key={i} 
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.03, duration: 0.3 }}
                    className="group relative bg-zinc-900/40 border border-zinc-800/50 p-3 rounded-xl hover:bg-zinc-900/60 hover:border-emerald-500/30 transition-all duration-300 shadow-sm"
                  >
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-3 mb-1">
                          <h4 
                            className="text-base font-bold text-white group-hover:text-emerald-400 transition-colors cursor-pointer truncate"
                            onClick={async () => {
                              await ensureJobIsTracked(job);
                              logJobInteraction(job, 'Viewed');
                              trackEvent('job_view', {
                                job_id: job.id,
                                job_title: job.position,
                                company: job.company,
                                is_ai_recommended: !!job.isAI,
                                click_location: 'search_results_title'
                              });
                              setSelectedJob(job);
                              setIsJobDetailModalOpen(true);
                            }}
                          >
                            {job.position}
                          </h4>
                          <span className="text-emerald-500/90 font-bold text-xs truncate shrink-0">
                            {job.company}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-zinc-500 text-[10px] font-medium">
                          <div className="flex items-center gap-1">
                            <MapPin className="w-3 h-3 text-emerald-500/70" />
                            {job.location}
                          </div>
                          {job.salary && (
                            <div className="flex items-center gap-1 text-emerald-400 font-bold">
                              <DollarSign className="w-3 h-3" />
                              {job.salary}
                            </div>
                          )}
                          {job.jobType && (
                            <div className="flex items-center gap-1">
                              <Briefcase className="w-3 h-3 text-blue-400/70" />
                              {job.jobType}
                            </div>
                          )}
                          <div className="flex items-center gap-1">
                            <Clock className="w-3 h-3 text-zinc-600" />
                            {job.postedAt}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button 
                          onClick={async () => {
                            await ensureJobIsTracked(job);
                            setSelectedJob(job);
                            setIsJobDetailModalOpen(true);
                          }}
                          className="p-2 text-zinc-400 hover:text-white hover:bg-zinc-800 rounded-lg transition-all"
                          title="View Details"
                        >
                          <ArrowRight className="w-4 h-4" />
                        </button>
                        <button 
                          onClick={() => toggleFavorite(job)}
                          className={`p-2 rounded-lg transition-all border ${
                            favorites.find(f => f.jobId === job.id) 
                              ? 'bg-red-500/20 border-red-500/30 text-red-500' 
                              : 'bg-zinc-800/50 border-zinc-700/50 text-zinc-500 hover:text-red-500 hover:border-red-500/50'
                          }`}
                        >
                          <Heart className={`w-4 h-4 ${favorites.find(f => f.jobId === job.id) ? 'fill-current' : ''}`} />
                        </button>
                      </div>
                    </div>
                  </motion.div>
                ))}

                {/* Pagination */}
                <div className="flex items-center justify-center gap-4 pt-8 pb-12">
                    <button 
                      onClick={() => handleSearch(currentPage - 1)}
                      disabled={currentPage === 0 || searching}
                      className="flex items-center gap-2 px-6 py-3 bg-zinc-900 border border-zinc-800 rounded-xl text-white font-bold hover:bg-zinc-800 transition-all disabled:opacity-30"
                    >
                      <ChevronRight className="w-5 h-5 rotate-180" />
                      Previous
                    </button>
                    <div className="flex items-center gap-2">
                      {[...Array(5)].map((_, i) => {
                        const pageNum = Math.max(0, currentPage - 2) + i;
                        const isAvailable = pageNum === 0 || pageTokens[pageNum] !== undefined;
                        return (
                          <button
                            key={pageNum}
                            onClick={() => handleSearch(pageNum)}
                            disabled={searching || !isAvailable}
                            className={`w-10 h-10 rounded-xl font-bold transition-all ${
                              currentPage === pageNum 
                                ? 'bg-emerald-500 text-black' 
                                : 'bg-zinc-900 border border-zinc-800 text-zinc-500 hover:text-white hover:border-zinc-700 disabled:opacity-20 disabled:cursor-not-allowed'
                            }`}
                          >
                            {pageNum + 1}
                          </button>
                        );
                      })}
                    </div>
                    <button 
                      onClick={() => handleSearch(currentPage + 1)}
                      disabled={searching || !pageTokens[currentPage + 1]}
                      className="flex items-center gap-2 px-6 py-3 bg-zinc-900 border border-zinc-800 rounded-xl text-white font-bold hover:bg-zinc-800 transition-all disabled:opacity-30"
                    >
                      Next
                      <ChevronRight className="w-5 h-5" />
                    </button>
                  </div>
                </>
              )}
            </div>
          </motion.div>
        )}

          {activeTab === 'my-jobs' && (
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-10"
            >
              <div className="bg-zinc-900/40 border border-zinc-800/50 rounded-[24px] p-4 md:p-6 shadow-2xl backdrop-blur-md relative overflow-hidden group">
                <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500/5 blur-[100px] rounded-full -mr-32 -mt-32 group-hover:bg-emerald-500/10 transition-colors duration-700" />
                
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-8 relative z-10">
                  <div className="flex items-center gap-6">
                    <div className="w-16 h-16 bg-emerald-500/10 rounded-[24px] flex items-center justify-center shadow-inner border border-emerald-500/20 group-hover:scale-105 transition-transform duration-500">
                      <Heart className="w-8 h-8 text-emerald-500" />
                    </div>
                    <div>
                      <div className="flex items-center gap-3 mb-1">
                        <h2 className="text-4xl font-bold tracking-tight text-white">My Jobs</h2>
                        <span className="bg-emerald-500 text-black text-xs font-black px-2.5 py-1 rounded-full shadow-lg shadow-emerald-500/20">{favorites.length}</span>
                      </div>
                      <p className="text-zinc-400 text-sm font-medium tracking-wide">Manage and discuss your saved opportunities.</p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 w-full md:w-auto relative z-10">
                    <div className="relative group/search w-full md:w-64">
                      <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500 group-focus-within/search:text-emerald-500 transition-colors" />
                      <input 
                        type="text"
                        placeholder="Search favorites..."
                        value={myJobsSearch}
                        onChange={(e) => setMyJobsSearch(e.target.value)}
                        className="bg-zinc-950/80 border border-zinc-800 rounded-xl pl-11 pr-4 py-2.5 text-sm text-white focus:outline-none focus:border-emerald-500/40 transition-all w-full font-medium placeholder:text-zinc-700"
                      />
                    </div>

                    <select 
                      value={myJobsMatchFilter}
                      onChange={(e) => setMyJobsMatchFilter(e.target.value)}
                      className="bg-zinc-950 border border-zinc-800 rounded-xl py-2.5 px-4 text-sm text-zinc-400 focus:ring-1 focus:ring-emerald-500 outline-none appearance-none cursor-pointer w-full sm:w-auto"
                    >
                      <option value="all">All Match Levels</option>
                      <option value="high">High Match (80%+)</option>
                      <option value="medium">Medium Match (60-79%)</option>
                      <option value="low">Low Match (&lt;60%)</option>
                      <option value="none">Not Analyzed</option>
                    </select>

                    <select 
                      value={myJobsStatusFilter}
                      onChange={(e) => setMyJobsStatusFilter(e.target.value)}
                      className="bg-zinc-950 border border-zinc-800 rounded-xl py-2.5 px-4 text-sm text-zinc-400 focus:ring-1 focus:ring-emerald-500 outline-none appearance-none cursor-pointer w-full sm:w-auto"
                    >
                      <option value="all">All Statuses</option>
                      <option value="Saved">Saved</option>
                      <option value="Tailoring">Tailoring</option>
                      <option value="Applied">Applied</option>
                      <option value="Interviewing">Interviewing</option>
                      <option value="Offer">Offer</option>
                      <option value="Rejected">Rejected</option>
                      <option value="Not Applying">Not Applying</option>
                    </select>

                    {(myJobsSearch || myJobsMatchFilter !== 'all' || myJobsStatusFilter !== 'all') && (
                      <button 
                        onClick={() => {
                          setMyJobsSearch('');
                          setMyJobsMatchFilter('all');
                          setMyJobsStatusFilter('all');
                        }}
                        className="text-xs text-zinc-500 hover:text-white transition-colors"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div className="bg-zinc-900/30 border border-zinc-800/50 rounded-[24px] overflow-hidden backdrop-blur-sm shadow-2xl">
                {filteredFavorites.length === 0 ? (
                  <div className="p-20 text-center space-y-6">
                    <div className="w-20 h-20 bg-zinc-900 rounded-full flex items-center justify-center mx-auto border border-zinc-800">
                      <Heart className="w-10 h-10 text-zinc-700" />
                    </div>
                    <div className="space-y-2">
                      <p className="text-xl font-bold text-white">No jobs found in your favorites.</p>
                      <p className="text-zinc-500 max-w-sm mx-auto">Start exploring opportunities and save the ones that catch your eye.</p>
                    </div>
                    <button 
                      onClick={() => setActiveTab('search')}
                      className="bg-emerald-500 hover:bg-emerald-400 text-black font-bold px-8 py-3 rounded-2xl transition-all shadow-lg shadow-emerald-500/10 active:scale-95"
                    >
                      Browse Jobs
                    </button>
                  </div>
                ) : (
                  <div className="space-y-4 p-4 md:p-6">
                    {/* Accountability Prompts */}
                    <AnimatePresence>
                      {accountabilityPrompts.length > 0 && (
                        <motion.div 
                          initial={{ opacity: 0, y: -20 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, scale: 0.95 }}
                          className="space-y-4 mb-8"
                        >
                          <div className="flex items-center gap-2 px-2">
                            <BrainCircuit className="w-4 h-4 text-emerald-500" />
                            <h3 className="text-xs font-black uppercase tracking-widest text-zinc-400">AI Accountability Prompts</h3>
                          </div>
                          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                            {accountabilityPrompts.map(prompt => (
                              <motion.div 
                                key={prompt.id}
                                layout
                                className="bg-zinc-900 border border-zinc-800 p-5 rounded-3xl space-y-4 shadow-xl relative overflow-hidden group"
                              >
                                <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/5 blur-3xl -mr-16 -mt-16 group-hover:bg-emerald-500/10 transition-colors" />
                                <div>
                                  <div className="text-[10px] font-black uppercase tracking-widest text-emerald-500 mb-1">Follow-up Required</div>
                                  <h4 className="font-bold text-white line-clamp-1">{prompt.jobData.position}</h4>
                                  <p className="text-xs text-zinc-500">{prompt.jobData.company}</p>
                                </div>
                                <p className="text-xs text-zinc-400 leading-relaxed">
                                  You favorited this job {Math.floor((new Date().getTime() - new Date(prompt.createdAt).getTime()) / (1000 * 60 * 60 * 24))} days ago. Have you submitted your application yet?
                                </p>
                                <div className="flex gap-2 pt-2">
                                  <button 
                                    onClick={() => handlePromptResponse(prompt.id, true)}
                                    className="flex-1 bg-emerald-500 hover:bg-emerald-400 text-black py-2 rounded-xl text-xs font-bold transition-all"
                                  >
                                    Yes, I Applied
                                  </button>
                                  <button 
                                    onClick={() => handlePromptResponse(prompt.id, false)}
                                    className="flex-1 bg-zinc-800 hover:bg-zinc-700 text-white py-2 rounded-xl text-xs font-bold transition-all"
                                  >
                                    No
                                  </button>
                                </div>
                              </motion.div>
                            ))}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    <div className="grid grid-cols-1 gap-6 p-4 md:p-8">
                      {filteredFavorites.map((job) => {
                        const jobData = job.jobData || job;
                        const jobId = jobData.id || jobData.jobId;

                        return (
                          <motion.div 
                            key={job.id}
                            layout
                            className="bg-zinc-900/50 border border-zinc-800/50 rounded-xl overflow-hidden hover:border-emerald-500/30 transition-all duration-300 group"
                          >
                            <div className="p-4 md:p-5">
                              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                                {/* Job Info */}
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center gap-3 mb-1">
                                    <h3 
                                      className="font-bold text-white group-hover:text-emerald-400 transition-colors cursor-pointer text-base truncate"
                                      onClick={() => {
                                        setSelectedJob(jobData);
                                        setIsJobDetailModalOpen(true);
                                      }}
                                    >
                                      {jobData.position || jobData.jobTitle}
                                    </h3>
                                    <span className="text-emerald-500 text-xs font-bold shrink-0">{jobData.company}</span>
                                  </div>
                                  <div className="flex items-center gap-2 text-zinc-500 text-xs">
                                    <MapPin className="w-3 h-3 text-emerald-500/70" />
                                    {jobData.location}
                                  </div>
                                </div>

                                <div className="flex items-center gap-3 shrink-0">
                                  <div className="flex items-center gap-2">
                                    <div className={`px-2.5 py-1 rounded-full text-[9px] font-black uppercase tracking-widest border ${
                                      job.status === 'Applied' ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20' :
                                      job.status === 'Not Applying' ? 'bg-red-500/10 text-red-500 border-red-500/20' :
                                      job.status === 'Interviewing' ? 'bg-blue-500/10 text-blue-500 border-blue-500/20' :
                                      job.status === 'Offer' ? 'bg-yellow-500/10 text-yellow-500 border-yellow-500/20' :
                                      'bg-zinc-800 text-zinc-400 border-zinc-700'
                                    }`}>
                                      {job.status || 'Saved'}
                                    </div>
                                  </div>
                                  <button 
                                    onClick={() => {
                                      setStatusJobId(job.id);
                                      setNewStatus(job.status || 'Saved');
                                      setStatusReason(job.statusReason || '');
                                      setIsStatusModalOpen(true);
                                    }}
                                    className="text-[10px] text-emerald-500 hover:text-emerald-400 font-black uppercase tracking-widest transition-colors"
                                  >
                                    Update
                                  </button>
                                </div>
                              </div>

                              <div className="mt-4 flex items-center justify-between gap-4 pt-3 border-t border-zinc-800/50">
                                <div className="text-[10px] text-zinc-600 font-medium">
                                  Updated {new Date(job.updatedAt || job.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                                </div>

                                <div className="flex items-center gap-2">
                                  <button 
                                    onClick={() => setExpandedJobId(expandedJobId === job.id ? null : job.id)}
                                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[10px] font-bold transition-all border ${
                                      expandedJobId === job.id 
                                        ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-500' 
                                        : 'bg-zinc-800 border-zinc-700 text-zinc-400 hover:bg-zinc-700 hover:text-white'
                                    }`}
                                  >
                                    <HistoryIcon className="w-3 h-3" />
                                    History
                                  </button>
                                  <button 
                                    onClick={() => {
                                      setSelectedJob(jobData);
                                      setIsJobDetailModalOpen(true);
                                    }}
                                    className="p-1.5 bg-zinc-800 text-zinc-400 rounded-lg hover:bg-zinc-700 hover:text-white transition-all border border-zinc-700"
                                    title="View Details"
                                  >
                                    <Info className="w-3.5 h-3.5" />
                                  </button>
                                  <button 
                                    onClick={() => toggleFavorite(job)}
                                    className="p-1.5 bg-red-500/10 text-red-500 rounded-lg hover:bg-red-500 hover:text-white transition-all border border-red-500/20"
                                    title="Remove"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>
                            </div>

                            <AnimatePresence>
                              {expandedJobId === job.id && (
                                <motion.div 
                                  initial={{ opacity: 0, height: 0 }}
                                  animate={{ opacity: 1, height: 'auto' }}
                                  exit={{ opacity: 0, height: 0 }}
                                  className="bg-black/20 border-t border-zinc-800/50"
                                >
                                  <div className="p-6 md:p-8">
                                    <div className="max-w-4xl mx-auto">
                                      <h4 className="text-xs font-black uppercase tracking-widest text-zinc-500 mb-6 flex items-center gap-2">
                                        <HistoryIcon className="w-3.5 h-3.5 text-emerald-500" />
                                        Activity Audit Trail
                                      </h4>
                                      <div className="space-y-6 relative before:absolute before:inset-0 before:ml-5 before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-0.5 before:bg-gradient-to-b before:from-transparent before:via-zinc-800 before:to-transparent">
                                        {(job.history || []).sort((a: any, b: any) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()).map((entry: any, idx: number) => (
                                          <div key={idx} className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group is-active">
                                            <div className="flex items-center justify-center w-10 h-10 rounded-full border-4 border-zinc-950 bg-zinc-900 text-zinc-500 group-[.is-active]:bg-emerald-500 group-[.is-active]:text-emerald-50 shadow shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2 z-10">
                                              {entry.status === 'Applied' ? <CheckCircle className="w-4 h-4 text-black" /> :
                                               entry.status === 'Interviewing' ? <MessageSquare className="w-4 h-4 text-black" /> :
                                               entry.status === 'Offer' ? <DollarSign className="w-4 h-4 text-black" /> :
                                               entry.status === 'Rejected' ? <AlertCircle className="w-4 h-4 text-black" /> :
                                               <Clock className="w-4 h-4 text-black" />}
                                            </div>
                                            <div className="w-[calc(100%-4rem)] md:w-[calc(50%-2.5rem)] p-5 rounded-[24px] border border-zinc-800 bg-zinc-900/50 shadow-xl backdrop-blur-sm">
                                              <div className="flex items-center justify-between space-x-2 mb-2">
                                                <div className="font-bold text-white text-sm">{entry.status}</div>
                                                <time className="text-[10px] font-black text-emerald-500 uppercase tracking-widest">
                                                  {format(new Date(entry.timestamp), 'MMM d, h:mm a')}
                                                </time>
                                              </div>
                                              {entry.notes && (
                                                <div className="text-xs text-zinc-400 mt-2 bg-black/40 p-3 rounded-xl border border-zinc-800/50 leading-relaxed">
                                                  {entry.notes}
                                                </div>
                                              )}
                                              {entry.proofs && entry.proofs.length > 0 && (
                                                <div className="mt-3 flex flex-wrap gap-2">
                                                  {entry.proofs.map((proof: any, pIdx: number) => (
                                                    <a 
                                                      key={pIdx}
                                                      href={proof.url}
                                                      target="_blank"
                                                      rel="noopener noreferrer"
                                                      className="flex items-center gap-1.5 px-2.5 py-1.5 bg-zinc-800 hover:bg-zinc-700 rounded-lg text-[10px] text-zinc-300 transition-colors border border-zinc-700"
                                                    >
                                                      <FileText className="w-3 h-3 text-emerald-500" />
                                                      <span className="truncate max-w-[120px]">{proof.name}</span>
                                                    </a>
                                                  ))}
                                                </div>
                                              )}
                                            </div>
                                          </div>
                                        ))}
                                        {(!job.history || job.history.length === 0) && (
                                          <div className="text-center py-12 text-zinc-600 text-xs font-medium italic">
                                            No sovereign audit history recorded for this opportunity yet.
                                          </div>
                                        )}
                                      </div>
                                    </div>
                                  </div>
                                </motion.div>
                              )}
                            </AnimatePresence>
                          </motion.div>
                        );
                      })}
                    </div>
                  </div>
                )}
            </div>
          </motion.div>
        )}

        {activeTab === 'profile' && user && (
          <motion.div
            key="profile"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="space-y-8"
          >
            <ProfileDashboard user={user} addNotification={addNotification} />
          </motion.div>
        )}

        {activeTab === 'settings' && user && (
          <motion.div
            key="settings"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="space-y-8"
          >
            <Settings user={user} onLogout={handleLogout} addNotification={addNotification} />
          </motion.div>
        )}

      </main>





      {/* Notification Center */}
      <div className="fixed top-8 right-8 z-[100] flex flex-col gap-4 w-full max-w-sm pointer-events-none">
        <AnimatePresence>
          {notifications.map(notification => (
            <motion.div
              key={notification.id}
              initial={{ opacity: 0, x: 50, scale: 0.9 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: 50, scale: 0.9 }}
              className={`pointer-events-auto p-4 rounded-2xl border shadow-2xl flex items-start gap-4 backdrop-blur-md ${
                notification.type === 'success' ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' :
                notification.type === 'error' ? 'bg-red-500/10 border-red-500/20 text-red-400' :
                notification.type === 'loading' ? 'bg-blue-500/10 border-blue-500/20 text-blue-400' :
                'bg-zinc-900/90 border-zinc-800 text-zinc-300'
              }`}
            >
              <div className="mt-1">
                {notification.type === 'success' && <CheckCircle className="w-5 h-5" />}
                {notification.type === 'error' && <AlertCircle className="w-5 h-5" />}
                {notification.type === 'loading' && <div className="w-5 h-5 border-2 border-blue-400 border-t-transparent rounded-full animate-spin" />}
                {notification.type === 'info' && <Info className="w-5 h-5" />}
              </div>
              <div className="flex-1">
                <h5 className="font-bold text-sm">{notification.title}</h5>
                <p className="text-xs opacity-70 leading-relaxed mt-0.5">{notification.message}</p>
                {notification.action && (
                  <button 
                    onClick={() => {
                      notification.action?.();
                      removeNotification(notification.id);
                    }}
                    className="mt-2 text-[10px] font-bold uppercase tracking-widest bg-white/10 hover:bg-white/20 px-2 py-1 rounded transition-all"
                  >
                    View
                  </button>
                )}
              </div>
              <button 
                onClick={() => removeNotification(notification.id)}
                className="text-zinc-500 hover:text-white transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* Global AI Chat Assistant */}
      <button 
        onClick={() => setIsGlobalChatOpen(true)}
        className="fixed bottom-8 right-8 w-16 h-16 bg-emerald-500 text-black rounded-full shadow-2xl shadow-emerald-500/20 flex items-center justify-center hover:scale-110 active:scale-95 transition-all z-50 group"
      >
        <Sparkles className="w-8 h-8 group-hover:rotate-12 transition-transform" />
        <div className="absolute -top-1 -right-1 w-5 h-5 bg-white text-black text-[10px] font-black rounded-full flex items-center justify-center border-2 border-emerald-500">
          AI
        </div>
      </button>

      <AnimatePresence>
        {isGlobalChatOpen && (
          <>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsGlobalChatOpen(false)}
              className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[60]"
            />
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 20 }}
              className="fixed inset-0 bg-zinc-900 overflow-hidden flex flex-col z-[70]"
            >
              <div className="p-6 border-b border-zinc-800 bg-zinc-900/50 flex justify-between items-center">
                <div>
                  <h3 className="text-lg font-bold text-white flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-emerald-500" />
                    Proof Assistant
                  </h3>
                  <p className="text-xs text-zinc-500 mt-1">Your career expert, always here to help.</p>
                </div>
                <button 
                  onClick={() => setIsGlobalChatOpen(false)}
                  className="p-2 text-zinc-500 hover:text-white hover:bg-zinc-800 rounded-xl transition-all"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              
              <div className="flex-1 overflow-y-auto p-6 space-y-4 scrollbar-hide">
                {globalChatHistory.length === 0 && (
                  <div className="text-center py-12">
                    <BrainCircuit className="w-12 h-12 text-zinc-800 mx-auto mb-4" />
                    <p className="text-sm text-zinc-500 px-8">
                      "What skills should I highlight for my saved jobs?"<br/>
                      "Summarize my best qualifications."
                    </p>
                  </div>
                )}
                {globalChatHistory.map((msg, i) => (
                  <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-[85%] p-4 rounded-2xl text-sm leading-relaxed ${
                      msg.role === 'user' 
                        ? 'bg-emerald-500 text-black font-semibold rounded-tr-none shadow-lg shadow-emerald-500/10' 
                        : 'bg-zinc-800 text-zinc-200 rounded-tl-none border border-zinc-700'
                    }`}>
                      {msg.text}
                    </div>
                  </div>
                ))}
                {isGlobalChatLoading && (
                  <div className="flex justify-start">
                    <div className="bg-zinc-800 p-4 rounded-2xl rounded-tl-none border border-zinc-700">
                      <div className="flex gap-1.5">
                        <div className="w-2 h-2 bg-emerald-500 rounded-full animate-bounce" />
                        <div className="w-2 h-2 bg-emerald-500 rounded-full animate-bounce [animation-delay:0.2s]" />
                        <div className="w-2 h-2 bg-emerald-500 rounded-full animate-bounce [animation-delay:0.4s]" />
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div className="p-6 border-t border-zinc-800 bg-zinc-900/50">
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <input 
                      type="text"
                      placeholder="Ask AI..."
                      value={globalChatInput}
                      onChange={(e) => setGlobalChatInput(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleGlobalChat()}
                      className="w-full bg-zinc-800 border border-zinc-700 rounded-2xl pl-5 pr-14 py-4 text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/50 transition-all shadow-inner"
                    />
                    <button 
                      onClick={() => handleGlobalChat()}
                      disabled={isGlobalChatLoading || !globalChatInput.trim()}
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-3 text-emerald-500 hover:bg-emerald-500/10 rounded-xl transition-all disabled:opacity-50"
                    >
                      <Wand2 className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {isStatusModalOpen && statusJobId && (() => {
          const favorite = favorites.find(f => f.id === statusJobId);
          if (!favorite) return null;
          const jobData = favorite.jobData || favorite;

          return (
            <div className="fixed inset-0 z-[100] bg-zinc-950">
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 20 }}
                className="bg-zinc-900 w-full h-full overflow-hidden flex flex-col"
              >
                <div className="flex-1 overflow-y-auto p-8 md:p-12 space-y-8 scrollbar-hide">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 bg-emerald-500/10 rounded-2xl flex items-center justify-center border border-emerald-500/20">
                        <Sparkles className="w-6 h-6 text-emerald-500" />
                      </div>
                      <div>
                        <h3 className="text-2xl font-bold text-white">Update Status</h3>
                        <p className="text-zinc-500 font-medium">{jobData.position} @ {jobData.company}</p>
                      </div>
                    </div>
                    <button 
                      onClick={() => setIsStatusModalOpen(false)}
                      className="p-3 hover:bg-zinc-800 rounded-2xl text-zinc-500 transition-colors"
                    >
                      <X className="w-8 h-8" />
                    </button>
                  </div>

                  <div className="max-w-2xl mx-auto w-full space-y-8">
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <label className="text-lg font-bold text-white ml-1">What's new about this application?</label>
                        <p className="text-sm text-zinc-400 ml-1 mb-4">Tell us what happened, and we'll update your status automatically.</p>
                        <textarea
                          value={statusUpdateText}
                          onChange={(e) => setStatusUpdateText(e.target.value)}
                          placeholder="e.g. I got an interview! It's on March 3rd."
                          className="w-full bg-zinc-950 border border-zinc-800 rounded-2xl px-6 py-5 text-base text-white focus:outline-none focus:border-emerald-500/40 transition-all min-h-[200px] font-medium placeholder:text-zinc-700 shadow-inner"
                        />
                      </div>
                      
                      <div className="space-y-4">
                        <label className="text-xs uppercase font-black tracking-widest text-zinc-500 ml-1">Proof (Emails, Docs, Screenshots)</label>
                        <input
                          type="file"
                          id="status-proof-upload"
                          className="hidden"
                          multiple
                          onChange={(e) => {
                            if (e.target.files) {
                              const newProofs = Array.from(e.target.files).map(f => ({
                                url: URL.createObjectURL(f),
                                type: f.type,
                                name: f.name
                              }));
                              setStatusProofs(prev => [...prev, ...newProofs]);
                            }
                          }}
                        />
                        <label
                          htmlFor="status-proof-upload"
                          className="w-full bg-zinc-950 border border-zinc-800 rounded-2xl px-6 py-5 text-base text-zinc-400 hover:border-emerald-500/40 transition-all font-medium flex items-center justify-center gap-3 cursor-pointer border-dashed"
                        >
                          <FileUp className="w-6 h-6" />
                          Upload Verification Files
                        </label>
                        {statusProofs.length > 0 && (
                          <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
                            {statusProofs.map((proof, idx) => (
                              <div key={idx} className="flex items-center justify-between bg-zinc-900/50 border border-zinc-800/50 p-4 rounded-xl">
                                <span className="text-sm text-zinc-400 truncate max-w-[80%]">{proof.name}</span>
                                <button 
                                  onClick={() => setStatusProofs(prev => prev.filter((_, i) => i !== idx))}
                                  className="text-zinc-500 hover:text-red-400 transition-colors"
                                >
                                  <X className="w-4 h-4" />
                                </button>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row items-center gap-4 pt-8">
                      <button
                        onClick={() => setIsStatusModalOpen(false)}
                        className="w-full sm:flex-1 px-8 py-4 rounded-2xl text-base font-bold text-zinc-400 hover:text-white hover:bg-zinc-800 transition-all"
                      >
                        Cancel
                      </button>
                      <button
                        onClick={handleAIStatusUpdate}
                        disabled={isAnalyzingStatus || !statusUpdateText.trim()}
                        className="w-full sm:flex-[2] bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 disabled:cursor-not-allowed text-black font-bold px-8 py-4 rounded-2xl transition-all shadow-lg shadow-emerald-500/10 flex items-center justify-center gap-3 text-lg"
                      >
                        {isAnalyzingStatus ? (
                          <div className="w-6 h-6 border-3 border-black border-t-transparent rounded-full animate-spin" />
                        ) : (
                          <>
                            <Sparkles className="w-6 h-6" />
                            Update Status with AI
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              </motion.div>
            </div>
          );
        })()}
      </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>
      </NotificationContext.Provider>
    </ErrorBoundary>
  );
}

function NavButton({ active, onClick, icon, label }: { active: boolean, onClick: () => void, icon: React.ReactNode, label: string }) {
  return (
    <button 
      onClick={onClick}
      className={`w-full flex items-center gap-4 px-4 py-3 rounded-full transition-all duration-300 group relative overflow-hidden ${
        active 
          ? 'text-emerald-500 font-bold' 
          : 'text-zinc-400 hover:text-zinc-100'
      }`}
    >
      {active && (
        <motion.div 
          layoutId="nav-active"
          className="absolute inset-0 bg-emerald-500/10 rounded-full -z-10"
          transition={{ type: "spring", bounce: 0.2, duration: 0.6 }}
        />
      )}
      <div className={`transition-all duration-300 ${active ? 'scale-110' : 'group-hover:scale-110 group-active:scale-95'}`}>
        {icon}
      </div>
      <span className="text-sm tracking-wide">{label}</span>
      {active && (
        <motion.div 
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          className="ml-auto w-1.5 h-1.5 rounded-full bg-emerald-500 shadow-[0_0_12px_rgba(16,185,129,0.8)]" 
        />
      )}
    </button>
  );
}

function StatCard({ label, value, sub, progress, icon }: { label: string, value: string, sub: string, progress?: number, icon?: React.ReactNode }) {
  return (
    <div className="bg-zinc-900/40 border border-zinc-800/50 p-6 rounded-[28px] space-y-5 shadow-xl backdrop-blur-sm hover:border-emerald-500/30 transition-all group">
      <div className="flex justify-between items-start">
        <div className="p-2.5 bg-zinc-950/50 rounded-2xl border border-zinc-800 group-hover:border-emerald-500/30 transition-colors">
          {icon}
        </div>
        {progress !== undefined && (
          <div className="text-[10px] font-bold text-emerald-500 bg-emerald-500/10 px-2 py-1 rounded-full">
            {progress}%
          </div>
        )}
      </div>
      <div className="space-y-1.5">
        <p className="text-zinc-500 text-[10px] font-bold uppercase tracking-[0.2em]">{label}</p>
        <h4 className="text-4xl font-bold tracking-tight text-white">{value}</h4>
        <p className="text-xs text-zinc-500 font-medium">{sub}</p>
      </div>
      {progress !== undefined && (
        <div className="h-1.5 bg-zinc-800/50 rounded-full overflow-hidden">
          <motion.div 
            initial={{ width: 0 }}
            animate={{ width: `${progress}%` }}
            className="h-full bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.3)]"
          />
        </div>
      )}
    </div>
  );
}
