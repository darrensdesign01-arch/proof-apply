import React from 'react';
import { motion } from 'motion/react';
import { FileText, ArrowLeft } from 'lucide-react';

export const TermsOfService: React.FC<{ onBack: () => void }> = ({ onBack }) => {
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
            <FileText className="w-6 h-6 text-emerald-500" />
          </div>
          <h1 className="text-4xl font-black text-white tracking-tight">Terms of Service</h1>
        </div>

        <div className="space-y-8 text-lg leading-relaxed">
          <section>
            <h2 className="text-xl font-bold text-white mb-4 uppercase tracking-wider">1. Acceptance of Terms</h2>
            <p>
              By accessing or using Proof Apply, you agree to be bound by these Terms of Service and all applicable laws and regulations. If you do not agree with any of these terms, you are prohibited from using this system.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-white mb-4 uppercase tracking-wider">2. Use License</h2>
            <p>
              Permission is granted to use Proof Apply for personal, non-commercial verification of job search activities. This is the grant of a license, not a transfer of title, and under this license, you may not:
            </p>
            <ul className="list-disc list-inside mt-4 space-y-2 ml-4">
              <li>Modify or copy the materials;</li>
              <li>Use the materials for any commercial purpose;</li>
              <li>Attempt to decompile or reverse engineer any software contained in Proof Apply;</li>
              <li>Remove any copyright or other proprietary notations from the materials.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-bold text-white mb-4 uppercase tracking-wider">3. Subscription & Tokens</h2>
            <p>
              Proof Apply uses a tokenized system ("Coins") for certain services. Coins are non-refundable. The Unlimited Subscription ($19.99/month) provides access to all features without coin deductions. Subscriptions can be canceled at any time through your settings.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-white mb-4 uppercase tracking-wider">4. Disclaimer</h2>
            <p>
              The materials on Proof Apply are provided on an 'as is' basis. Proof Apply makes no warranties, expressed or implied, and hereby disclaims and negates all other warranties including, without limitation, implied warranties or conditions of merchantability, fitness for a particular purpose, or non-infringement of intellectual property or other violation of rights.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-white mb-4 uppercase tracking-wider">5. Limitations</h2>
            <p>
              In no event shall Proof Apply or its suppliers be liable for any damages (including, without limitation, damages for loss of data or profit, or due to business interruption) arising out of the use or inability to use Proof Apply.
            </p>
          </section>

          <footer className="pt-12 border-t border-zinc-800 text-sm text-zinc-500">
            <p>Last Updated: April 14, 2026</p>
            <p>Contact: legal@proofapply.com</p>
          </footer>
        </div>
      </div>
    </div>
  );
};
