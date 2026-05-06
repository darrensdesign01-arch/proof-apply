import React from 'react';
import { motion } from 'motion/react';
import { ShieldCheck, ArrowLeft } from 'lucide-react';

export const PrivacyPolicy: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  return (
    <div className="min-h-screen bg-[#0a0a0a] text-zinc-300 py-20 px-6">
      <div className="max-w-3xl mx-auto">
        <button 
          onClick={onBack}
          className="flex items-center gap-2 text-emerald-500 hover:text-emerald-400 transition-colors mb-12 group"
        >
          <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
          <span className="text-sm font-bold uppercase tracking-widest">Back to Home</span>
        </button>

        <div className="flex items-center gap-4 mb-8">
          <div className="w-12 h-12 bg-emerald-500/10 rounded-2xl flex items-center justify-center">
            <ShieldCheck className="w-6 h-6 text-emerald-500" />
          </div>
          <h1 className="text-4xl font-black text-white tracking-tight">Privacy Policy</h1>
        </div>

        <div className="space-y-8 text-lg leading-relaxed">
          <section>
            <h2 className="text-xl font-bold text-white mb-4 uppercase tracking-wider">1. Introduction</h2>
            <p>
              Proof Apply ("we," "our," or "us") is committed to protecting your privacy. This Privacy Policy explains how we collect, use, disclose, and safeguard your information when you use our sovereign verification system.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-white mb-4 uppercase tracking-wider">2. Information Collection</h2>
            <p>
              We collect information that you provide directly to us, including your name, email address, professional history, and job application data. We also collect technical data such as your IP address and browser type for security and audit purposes.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-white mb-4 uppercase tracking-wider">3. Use of Information</h2>
            <p>
              Your data is used to provide our verification services, maintain an indisputable audit trail of your job search efforts, and improve our AI-powered analysis tools. We do not sell your personal information to third parties.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-white mb-4 uppercase tracking-wider">4. Data Security</h2>
            <p>
              We implement industry-standard security measures, including encryption and secure hashing (SHA-256), to protect your data. However, no method of transmission over the internet is 100% secure.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-white mb-4 uppercase tracking-wider">5. Your Rights</h2>
            <p>
              You have the right to access, correct, or delete your personal information. You can manage your data directly through your profile settings or by contacting our support team.
            </p>
          </section>

          <footer className="pt-12 border-t border-zinc-800 text-sm text-zinc-500">
            <p>Last Updated: April 14, 2026</p>
            <p>Contact: privacy@proofapply.com</p>
          </footer>
        </div>
      </div>
    </div>
  );
};
