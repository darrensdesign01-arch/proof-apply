import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  ShieldCheck, 
  User, 
  Target, 
  FileUp, 
  CheckCircle2, 
  ChevronRight, 
  ChevronLeft, 
  Info,
  Loader2,
  Plus,
  X,
  Briefcase,
  Calendar,
  Award,
  Upload,
  Camera
} from 'lucide-react';
import { User as UserType, Experience, Education } from '../types';
import { doc, updateDoc } from 'firebase/firestore';
import { db, auth } from '../lib/firebase';
import { handleFirestoreError, OperationType } from '../utils/firestore';
import * as pdfjs from 'pdfjs-dist';
import { resizeImage } from '../utils/image';

// Configure PDF.js worker
pdfjs.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;

interface OnboardingWizardProps {
  user: UserType;
  onComplete: () => void;
}

const GUEST_ID = "guest_user";

type Step = 'personal' | 'interests' | 'location' | 'timing' | 'contact' | 'final';

export const OnboardingWizard: React.FC<OnboardingWizardProps> = ({ user, onComplete }) => {
  const [currentStep, setCurrentStep] = useState<Step>('personal');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Form State
  const [formData, setFormData] = useState({
    legalName: user.name || '',
    birthday: '',
    jobInterests: '',
    city: '',
    county: '',
    bestEmailTime: 'Morning' as 'Morning' | 'Afternoon' | 'Evening',
    phone: '',
    email: user.email || '',
    picture: user.picture || '',
  });

  const steps: Step[] = ['personal', 'interests', 'location', 'timing', 'contact', 'final'];
  const currentStepIndex = steps.indexOf(currentStep);

  const nextStep = () => {
    const nextIndex = currentStepIndex + 1;
    if (nextIndex < steps.length) {
      setCurrentStep(steps[nextIndex]);
    }
  };

  const prevStep = () => {
    const prevIndex = currentStepIndex - 1;
    if (prevIndex >= 0) {
      setCurrentStep(steps[prevIndex]);
    }
  };

  const saveProfile = async () => {
    setLoading(true);
    try {
      const userRef = doc(db, 'users', user.id);
      await updateDoc(userRef, {
        legalName: formData.legalName,
        birthday: formData.birthday,
        jobInterests: formData.jobInterests,
        city: formData.city,
        county: formData.county,
        bestEmailTime: formData.bestEmailTime,
        phone: formData.phone,
        email: formData.email,
        picture: formData.picture,
        profileComplete: true
      });
      onComplete();
    } catch (err: any) {
      console.error(err);
      handleFirestoreError(err, OperationType.UPDATE, `users/${user.id}`);
      setError("Failed to save profile. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const Tooltip = ({ text }: { text: string }) => (
    <div className="group relative inline-block ml-2">
      <Info className="w-4 h-4 text-zinc-500 cursor-help" />
      <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 hidden group-hover:block w-48 p-2 bg-zinc-800 text-[10px] text-zinc-300 rounded-lg shadow-xl border border-zinc-700 z-50">
        {text}
      </div>
    </div>
  );

  return (
    <div className="fixed inset-0 z-[200] bg-zinc-950 overflow-y-auto">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-zinc-950 w-full min-h-full flex flex-col items-center justify-center p-6 md:p-12"
      >
        <div className="w-full max-w-3xl bg-zinc-900/50 border border-zinc-800 rounded-[2.5rem] overflow-hidden shadow-2xl flex flex-col">
          {/* Progress Bar */}
          <div className="h-1.5 bg-zinc-800 w-full">
            <motion.div 
              className="h-full bg-emerald-500 shadow-[0_0_15px_rgba(16,185,129,0.5)]"
              animate={{ width: `${((currentStepIndex + 1) / steps.length) * 100}%` }}
            />
          </div>

          <div className="p-8 md:p-16 flex-1 flex flex-col">
          <AnimatePresence mode="wait">
            {currentStep === 'personal' && (
              <motion.div 
                key="personal"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-8"
              >
                <div className="w-16 h-16 bg-emerald-500/10 rounded-2xl flex items-center justify-center">
                  <User className="w-8 h-8 text-emerald-500" />
                </div>
                <div className="space-y-2">
                  <h2 className="text-3xl font-bold tracking-tight text-white">Who Are You?</h2>
                  <p className="text-zinc-500">Provide your legal identity for sovereign verification.</p>
                </div>

                <div className="space-y-6">
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-zinc-500 uppercase tracking-widest">Full Name</label>
                    <input 
                      type="text"
                      value={formData.legalName}
                      onChange={(e) => setFormData(prev => ({ ...prev, legalName: e.target.value }))}
                      className="w-full bg-zinc-900 border border-zinc-800 rounded-2xl py-4 px-4 focus:ring-2 focus:ring-emerald-500 outline-none transition-all text-white"
                      placeholder="John Doe"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-bold text-zinc-500 uppercase tracking-widest">Birthday</label>
                    <div className="relative">
                      <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-600" />
                      <input 
                        type="date"
                        value={formData.birthday}
                        onChange={(e) => setFormData(prev => ({ ...prev, birthday: e.target.value }))}
                        className="w-full bg-zinc-900 border border-zinc-800 rounded-2xl py-4 pl-12 pr-4 focus:ring-2 focus:ring-emerald-500 outline-none transition-all text-white"
                      />
                    </div>
                  </div>
                </div>

                <button 
                  onClick={nextStep}
                  disabled={!formData.legalName || !formData.birthday}
                  className="w-full bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 disabled:cursor-not-allowed text-black font-bold py-4 rounded-2xl transition-all flex items-center justify-center gap-2 group"
                >
                  Continue
                  <ChevronRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                </button>
              </motion.div>
            )}

            {currentStep === 'interests' && (
              <motion.div 
                key="interests"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-8"
              >
                <div className="w-16 h-16 bg-emerald-500/10 rounded-2xl flex items-center justify-center">
                  <Target className="w-8 h-8 text-emerald-500" />
                </div>
                <div className="space-y-2">
                  <h2 className="text-3xl font-bold tracking-tight text-white">What Kind of Job Are You Looking For?</h2>
                  <p className="text-zinc-500">Details about your target opportunities.</p>
                </div>

                <textarea 
                  value={formData.jobInterests}
                  onChange={(e) => setFormData(prev => ({ ...prev, jobInterests: e.target.value }))}
                  className="w-full bg-zinc-900 border border-zinc-800 rounded-2xl p-4 text-white min-h-[150px] focus:ring-2 focus:ring-emerald-500 outline-none transition-all resize-none"
                  placeholder="Describe the roles, industries, and settings you're interested in..."
                />

                <div className="flex gap-4">
                  <button onClick={prevStep} className="p-4 bg-zinc-900 rounded-2xl border border-zinc-800 text-zinc-400 hover:text-white transition-all">
                    <ChevronLeft className="w-6 h-6" />
                  </button>
                  <button 
                    onClick={nextStep}
                    className="flex-1 bg-emerald-500 hover:bg-emerald-400 text-black font-bold py-4 rounded-2xl transition-all flex items-center justify-center gap-2"
                  >
                    Continue
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </div>
              </motion.div>
            )}

            {currentStep === 'location' && (
              <motion.div 
                key="location"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-8"
              >
                <div className="w-16 h-16 bg-emerald-500/10 rounded-2xl flex items-center justify-center">
                  <Briefcase className="w-8 h-8 text-emerald-500" />
                </div>
                <div className="space-y-2">
                  <h2 className="text-3xl font-bold tracking-tight text-white">Where Do You Live?</h2>
                  <p className="text-zinc-500">Compliance requires location tracking.</p>
                </div>

                <div className="space-y-6">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-zinc-500 uppercase tracking-widest">City</label>
                      <input 
                        type="text"
                        value={formData.city}
                        onChange={(e) => setFormData(prev => ({ ...prev, city: e.target.value }))}
                        className="w-full bg-zinc-900 border border-zinc-800 rounded-2xl py-4 px-4 text-white focus:ring-2 focus:ring-emerald-500 outline-none transition-all"
                        placeholder="Sacramento"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-zinc-500 uppercase tracking-widest">County</label>
                      <input 
                        type="text"
                        value={formData.county}
                        onChange={(e) => setFormData(prev => ({ ...prev, county: e.target.value }))}
                        className="w-full bg-zinc-900 border border-zinc-800 rounded-2xl py-4 px-4 text-white focus:ring-2 focus:ring-emerald-500 outline-none transition-all"
                        placeholder="Yolo"
                      />
                    </div>
                  </div>

                  <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-2xl p-4 flex gap-3">
                    <Info className="w-5 h-5 text-yellow-500 shrink-0" />
                    <p className="text-xs text-yellow-500/80 leading-relaxed">
                      Notice: Proof Apply is currently restricted to California compliance verification.
                    </p>
                  </div>
                </div>

                <div className="flex gap-4">
                  <button onClick={prevStep} className="p-4 bg-zinc-900 rounded-2xl border border-zinc-800 text-zinc-400 hover:text-white transition-all">
                    <ChevronLeft className="w-6 h-6" />
                  </button>
                  <button 
                    onClick={nextStep}
                    className="flex-1 bg-emerald-500 hover:bg-emerald-400 text-black font-bold py-4 rounded-2xl transition-all flex items-center justify-center gap-2"
                  >
                    Continue
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </div>
              </motion.div>
            )}

            {currentStep === 'timing' && (
              <motion.div 
                key="timing"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-8"
              >
                <div className="w-16 h-16 bg-emerald-500/10 rounded-2xl flex items-center justify-center">
                  <Calendar className="w-8 h-8 text-emerald-500" />
                </div>
                <div className="space-y-2">
                  <h2 className="text-3xl font-bold tracking-tight text-white">Best Email Time?</h2>
                  <p className="text-zinc-500">When should we send your compliance digests?</p>
                </div>

                <select 
                  value={formData.bestEmailTime}
                  onChange={(e) => setFormData(prev => ({ ...prev, bestEmailTime: e.target.value as any }))}
                  className="w-full bg-zinc-900 border border-zinc-800 rounded-2xl py-4 px-4 text-white focus:ring-2 focus:ring-emerald-500 outline-none transition-all appearance-none cursor-pointer"
                >
                  <option value="Morning">Morning</option>
                  <option value="Afternoon">Afternoon</option>
                  <option value="Evening">Evening</option>
                </select>

                <div className="flex gap-4">
                  <button onClick={prevStep} className="p-4 bg-zinc-900 rounded-2xl border border-zinc-800 text-zinc-400 hover:text-white transition-all">
                    <ChevronLeft className="w-6 h-6" />
                  </button>
                  <button 
                    onClick={nextStep}
                    className="flex-1 bg-emerald-500 hover:bg-emerald-400 text-black font-bold py-4 rounded-2xl transition-all flex items-center justify-center gap-2"
                  >
                    Continue
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </div>
              </motion.div>
            )}

            {currentStep === 'contact' && (
              <motion.div 
                key="contact"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-8"
              >
                <div className="w-16 h-16 bg-emerald-500/10 rounded-2xl flex items-center justify-center">
                  <ShieldCheck className="w-8 h-8 text-emerald-500" />
                </div>
                <div className="space-y-2">
                  <h2 className="text-3xl font-bold tracking-tight text-white">How can we contact you?</h2>
                  <p className="text-zinc-500">Essential for critical sovereign alerts.</p>
                </div>

                <div className="space-y-6">
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-zinc-500 uppercase tracking-widest">Phone</label>
                    <input 
                      type="tel"
                      value={formData.phone}
                      onChange={(e) => setFormData(prev => ({ ...prev, phone: e.target.value }))}
                      className="w-full bg-zinc-900 border border-zinc-800 rounded-2xl py-4 px-4 text-white focus:ring-2 focus:ring-emerald-500 outline-none transition-all"
                      placeholder="(555) 000-0000"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-zinc-500 uppercase tracking-widest">Email</label>
                    <input 
                      type="email"
                      value={formData.email}
                      onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
                      className="w-full bg-zinc-900 border border-zinc-800 rounded-2xl py-4 px-4 text-white focus:ring-2 focus:ring-emerald-500 outline-none transition-all"
                      placeholder="user@example.com"
                    />
                  </div>
                </div>

                <div className="flex gap-4">
                  <button onClick={prevStep} className="p-4 bg-zinc-900 rounded-2xl border border-zinc-800 text-zinc-400 hover:text-white transition-all">
                    <ChevronLeft className="w-6 h-6" />
                  </button>
                  <button 
                    onClick={nextStep}
                    className="flex-1 bg-emerald-500 hover:bg-emerald-400 text-black font-bold py-4 rounded-2xl transition-all flex items-center justify-center gap-2"
                  >
                    Continue
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </div>
              </motion.div>
            )}

            {currentStep === 'final' && (
              <motion.div 
                key="final"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="text-center space-y-8 py-8"
              >
                <div className="relative inline-block">
                  <div className="w-24 h-24 bg-emerald-500/20 rounded-full flex items-center justify-center mx-auto">
                    <CheckCircle2 className="w-12 h-12 text-emerald-500" />
                  </div>
                  <motion.div 
                    className="absolute inset-0 border-4 border-emerald-500 rounded-full"
                    initial={{ scale: 0.8, opacity: 0 }}
                    animate={{ scale: 1.5, opacity: 0 }}
                    transition={{ duration: 1, repeat: Infinity }}
                  />
                </div>
                
                <div className="space-y-4">
                  <h2 className="text-4xl font-bold tracking-tight text-white">Audit-Ready</h2>
                  <p className="text-zinc-400 text-lg max-w-md mx-auto">
                    Your sovereign identity is synthesized. You are now ready to track jobs and log verified effort.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-4 max-w-sm mx-auto">
                  <div className="p-4 bg-zinc-900 rounded-2xl border border-zinc-800">
                    <Briefcase className="w-5 h-5 text-emerald-500 mx-auto mb-2" />
                    <p className="text-[10px] text-zinc-500 uppercase font-bold">Location</p>
                    <p className="text-sm font-bold text-white">{formData.city}, {formData.county}</p>
                  </div>
                </div>

                <button 
                  onClick={saveProfile}
                  disabled={loading}
                  className="w-full bg-emerald-500 hover:bg-emerald-400 text-black font-bold py-4 rounded-2xl transition-all flex items-center justify-center gap-2"
                >
                  {loading ? <Loader2 className="w-6 h-6 animate-spin" /> : "Enter Dashboard"}
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
      </motion.div>
    </div>
  );
};
