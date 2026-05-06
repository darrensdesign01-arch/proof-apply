import React, { useState } from 'react';
import { User } from '../types';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { 
  Save, 
  User as UserIcon, 
  Mail, 
  Shield, 
  Globe, 
  Loader2, 
  Share2, 
  LogOut, 
  Edit2, 
  Upload, 
  Star, 
  Zap, 
  CreditCard,
  CheckCircle2
} from 'lucide-react';
import { resizeImage } from '../utils/image';

interface SettingsProps {
  user: User;
  onLogout: () => Promise<void>;
  addNotification: (title: string, message: string, type: 'success' | 'error' | 'info') => void;
}

export const Settings: React.FC<SettingsProps> = ({ user, onLogout, addNotification }) => {
  const [isSaving, setIsSaving] = useState(false);
  const [isTestingDigest, setIsTestingDigest] = useState(false);
  const [isUpgrading, setIsUpgrading] = useState(false);
  const [formData, setFormData] = useState({
    name: user.name || '',
    email: user.email || '',
    picture: user.picture || '',
    newsletter: user.newsletter || { subscribed: false, weeklyTarget: 3 },
    weeklyDigest: user.weeklyDigest || { enabled: false, jobTitle: '', location: '' }
  });

  const handleUpgrade = async () => {
    setIsUpgrading(true);
    try {
      const response = await fetch('/api/stripe/create-checkout-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: user.id,
          email: user.email
        })
      });

      const data = await response.json();
      
      if (response.ok && data.url) {
        window.location.href = data.url;
      } else {
        throw new Error(data.error || "Failed to create checkout session");
      }
    } catch (err: any) {
      console.error("Error upgrading subscription:", err);
      addNotification("Upgrade Failed", err.message || "Failed to process subscription update.", "error");
    } finally {
      setIsUpgrading(false);
    }
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      // Handle Mailchimp subscription/unsubscription if it changed
      if (formData.weeklyDigest.enabled !== user.weeklyDigest?.enabled) {
        const endpoint = formData.weeklyDigest.enabled ? '/api/mailchimp/subscribe' : '/api/mailchimp/unsubscribe';
        await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: user.email,
            firstName: formData.name.split(' ')[0],
            lastName: formData.name.split(' ').slice(1).join(' '),
            uid: user.id,
            jobTitle: formData.weeklyDigest.jobTitle,
            location: formData.weeklyDigest.location
          })
        });
      }

      await updateDoc(doc(db, 'users', user.id), {
        name: formData.name,
        picture: formData.picture,
        newsletter: formData.newsletter,
        weeklyDigest: formData.weeklyDigest
      });
      
      addNotification("Settings Saved", "Your account settings have been updated.", "success");
    } catch (err) {
      console.error("Error saving settings:", err);
      addNotification("Save Failed", "Failed to update account settings.", "error");
    } finally {
      setIsSaving(false);
    }
  };

  const handleTestDigest = async () => {
    setIsTestingDigest(true);
    try {
      const response = await fetch('/api/mailchimp/test-digest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: user.email,
          uid: user.id
        })
      });
      
      const data = await response.json();
      
      if (response.ok) {
        addNotification("Test Digest Prepared", `Found ${data.jobCount} jobs for your industry. Check server logs for details.`, "success");
      } else {
        const errorMsg = data.error || "Failed to prepare test digest.";
        const details = data.details ? ` (${JSON.stringify(data.details)})` : "";
        addNotification("Test Failed", `${errorMsg}${details}`, "error");
      }
    } catch (err) {
      console.error("Error testing digest:", err);
      addNotification("Test Failed", "A network error occurred.", "error");
    } finally {
      setIsTestingDigest(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-4xl font-bold tracking-tight text-white">Account Settings</h2>
          <p className="text-zinc-400 mt-2">Manage your personal information and preferences.</p>
        </div>
        <button
          onClick={handleSave}
          disabled={isSaving}
          className="bg-emerald-500 hover:bg-emerald-400 text-black px-6 py-2.5 rounded-xl font-bold flex items-center justify-center gap-2 transition-all shadow-lg shadow-emerald-500/20 active:scale-95 disabled:opacity-50"
        >
          {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          {isSaving ? 'Saving...' : 'Save Changes'}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column: Profile */}
        <div className="lg:col-span-2 space-y-8">
          <section className="bg-zinc-900/30 p-8 rounded-[32px] border border-zinc-800/50 shadow-2xl backdrop-blur-sm space-y-8">
            <div className="flex items-center gap-4 border-b border-zinc-800/50 pb-6">
              <div className="w-12 h-12 bg-emerald-500/20 rounded-xl flex items-center justify-center">
                <UserIcon className="w-6 h-6 text-emerald-500" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-white">Personal Information</h3>
                <p className="text-zinc-500 text-xs">Your public profile identity.</p>
              </div>
            </div>

            <div className="space-y-6">
              <div className="flex items-center gap-6 pb-2">
                <div className="relative group">
                  <div className="w-24 h-24 rounded-2xl bg-zinc-950 border border-zinc-800 overflow-hidden shadow-xl">
                    {formData.picture ? (
                      <img src={formData.picture} alt="Profile" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-zinc-700 bg-zinc-900">
                        <UserIcon className="w-10 h-10" />
                      </div>
                    )}
                  </div>
                  <button 
                    onClick={() => {
                      const url = prompt("Enter profile picture URL:");
                      if (url !== null) setFormData({ ...formData, picture: url });
                    }}
                    className="absolute -bottom-2 -right-2 bg-emerald-500 text-black p-2 rounded-lg shadow-lg hover:bg-emerald-400 transition-all active:scale-95"
                    title="Change Picture"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                </div>
                <div className="flex-1 space-y-1">
                  <h4 className="text-white font-bold">Profile Picture</h4>
                  <p className="text-zinc-500 text-xs">Update your avatar by providing a direct image URL.</p>
                  <button 
                    onClick={() => {
                      const input = document.createElement('input');
                      input.type = 'file';
                      input.accept = 'image/*';
                      input.onchange = async (e: any) => {
                        const file = e.target.files[0];
                        if (file) {
                          const reader = new FileReader();
                          reader.onload = async (event) => {
                            const resized = await resizeImage(event.target?.result as string);
                            setFormData({ ...formData, picture: resized });
                          };
                          reader.readAsDataURL(file);
                        }
                      };
                      input.click();
                    }}
                    className="text-emerald-500 text-xs font-bold hover:text-emerald-400 transition-colors mt-2 flex items-center gap-1"
                  >
                    <Upload className="w-3 h-3" />
                    Upload from computer
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-zinc-500 uppercase tracking-wider ml-1">Full Name</label>
                <input
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 text-white focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/50 transition-all outline-none"
                  value={formData.name}
                  onChange={e => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Jane Doe"
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-bold text-zinc-500 uppercase tracking-wider ml-1">Email Address</label>
                <div className="relative">
                  <input
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 text-zinc-400 cursor-not-allowed outline-none"
                    value={formData.email}
                    disabled
                  />
                  <Shield className="w-4 h-4 text-zinc-600 absolute right-4 top-3.5" />
                </div>
                <p className="text-[10px] text-zinc-500 ml-1">Email is managed by your identity provider.</p>
              </div>
            </div>
          </section>

          <section className="bg-zinc-900/30 p-8 rounded-[32px] border border-zinc-800/50 shadow-2xl backdrop-blur-sm space-y-8">
            <div className="flex items-center gap-4 border-b border-zinc-800/50 pb-6">
              <div className="w-12 h-12 bg-blue-500/20 rounded-xl flex items-center justify-center">
                <Globe className="w-6 h-6 text-blue-500" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-white">Account Connections</h3>
                <p className="text-zinc-500 text-xs">Manage linked social accounts.</p>
              </div>
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 bg-zinc-950 border border-zinc-800 rounded-2xl">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-white rounded-lg flex items-center justify-center">
                    <img src="https://www.google.com/favicon.ico" className="w-5 h-5" alt="Google" />
                  </div>
                  <div>
                    <p className="text-white font-medium">Google Account</p>
                    <p className="text-zinc-500 text-xs">{user.email}</p>
                  </div>
                </div>
                <span className="px-3 py-1 bg-emerald-500/10 text-emerald-500 text-[10px] font-bold rounded-full border border-emerald-500/20 uppercase tracking-wider">Connected</span>
              </div>

              <div className="flex items-center justify-between p-4 bg-zinc-950 border border-zinc-800 rounded-2xl opacity-50 grayscale">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-white rounded-lg flex items-center justify-center">
                    <img src="https://www.apple.com/favicon.ico" className="w-5 h-5" alt="Apple" />
                  </div>
                  <div>
                    <p className="text-white font-medium">Apple ID</p>
                    <p className="text-zinc-500 text-xs">Not connected</p>
                  </div>
                </div>
                <button className="px-3 py-1 bg-zinc-800 text-zinc-400 text-[10px] font-bold rounded-full border border-zinc-700 uppercase tracking-wider hover:bg-zinc-700 transition-colors">Connect</button>
              </div>
            </div>
          </section>
        </div>

        {/* Right Column: Newsletter & Preferences */}
        <div className="space-y-8">
          <section className="bg-zinc-900/30 p-8 rounded-[32px] border border-zinc-800/50 shadow-2xl backdrop-blur-sm space-y-8">
            <div className="flex items-center gap-4 border-b border-zinc-800/50 pb-6">
              <div className="w-12 h-12 bg-yellow-500/20 rounded-xl flex items-center justify-center">
                <Zap className="w-6 h-6 text-yellow-500" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-white">Subscription & Billing</h3>
                <p className="text-zinc-500 text-xs">Manage your plan and tokens.</p>
              </div>
            </div>

            <div className="space-y-6">
              <div className="p-4 bg-zinc-950 border border-zinc-800 rounded-2xl space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-zinc-500 uppercase tracking-widest">Current Plan</span>
                  <span className={`text-[10px] font-black px-3 py-1 rounded-full uppercase tracking-widest ${
                    user.subscription?.status === 'active' ? 'bg-emerald-500 text-black' : 'bg-zinc-800 text-zinc-400'
                  }`}>
                    {user.subscription?.status === 'active' ? 'Full Access' : 'No Active Plan'}
                  </span>
                </div>
                
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-zinc-500 uppercase tracking-widest">Status</span>
                  <div className="flex items-center gap-2">
                    <Shield className={`w-3 h-3 ${user.subscription?.status === 'active' ? 'text-emerald-500' : 'text-zinc-600'}`} />
                    <span className={`text-sm font-black ${user.subscription?.status === 'active' ? 'text-white' : 'text-zinc-500'}`}>
                      {user.subscription?.status === 'active' ? 'Subscribed' : 'Not Subscribed'}
                    </span>
                  </div>
                </div>

                {user.subscription?.status !== 'active' && (
                  <div className="pt-4 border-t border-zinc-800">
                    <div className="space-y-4">
                      <div className="flex items-center gap-3 text-xs text-zinc-400">
                        <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                        1 Day Trial for $0.99
                      </div>
                      <div className="flex items-center gap-3 text-xs text-zinc-400">
                        <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                        Unlimited Job Tracking
                      </div>
                      <div className="flex items-center gap-3 text-xs text-zinc-400">
                        <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                        AI Compliance Reports
                      </div>
                      
                      <button 
                        onClick={handleUpgrade}
                        disabled={isUpgrading}
                        className="w-full py-4 bg-emerald-500 hover:bg-emerald-400 text-black font-black uppercase tracking-widest text-xs rounded-xl transition-all flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20"
                      >
                        {isUpgrading ? <Loader2 className="w-4 h-4 animate-spin" /> : <CreditCard className="w-4 h-4" />}
                        Start Trial ($0.99)
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </section>

          <section className="bg-zinc-900/30 p-8 rounded-[32px] border border-emerald-500/20 shadow-2xl shadow-emerald-500/5 backdrop-blur-sm space-y-8 relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/5 blur-3xl -mr-16 -mt-16 group-hover:bg-emerald-500/10 transition-colors duration-700" />
            <div className="flex items-center gap-4 border-b border-zinc-800/50 pb-6 relative z-10">
              <div className="w-12 h-12 bg-emerald-500/20 rounded-xl flex items-center justify-center">
                <Mail className="w-6 h-6 text-emerald-500" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-white">Weekly Digest</h3>
                <p className="text-zinc-500 text-xs">Personalized job recommendations.</p>
              </div>
            </div>

            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <p className="text-white text-sm font-medium">Subscription Status</p>
                  <p className="text-zinc-500 text-[10px]">Receive matching jobs in your inbox every week.</p>
                </div>
                <button
                  onClick={() => setFormData({
                    ...formData,
                    weeklyDigest: { ...formData.weeklyDigest, enabled: !formData.weeklyDigest.enabled }
                  })}
                  className={`relative inline-flex h-5 w-10 items-center rounded-full transition-colors focus:outline-none ${formData.weeklyDigest.enabled ? 'bg-emerald-500' : 'bg-zinc-700'}`}
                >
                  <span
                    className={`inline-block h-3 w-3 transform rounded-full bg-white transition-transform ${formData.weeklyDigest.enabled ? 'translate-x-6' : 'translate-x-1'}`}
                  />
                </button>
              </div>

              {formData.weeklyDigest.enabled && (
                <div className="space-y-6 pt-4 border-t border-zinc-800/50 animate-in fade-in slide-in-from-top-2 duration-300">
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider ml-1">Job Title Interest</label>
                      <input
                        className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 text-sm text-white focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/50 transition-all outline-none"
                        value={formData.weeklyDigest.jobTitle}
                        onChange={e => setFormData({
                          ...formData,
                          weeklyDigest: { ...formData.weeklyDigest, jobTitle: e.target.value }
                        })}
                        placeholder="e.g. Software Engineer"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider ml-1">Preferred Location</label>
                      <input
                        className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 text-sm text-white focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/50 transition-all outline-none"
                        value={formData.weeklyDigest.location}
                        onChange={e => setFormData({
                          ...formData,
                          weeklyDigest: { ...formData.weeklyDigest, location: e.target.value }
                        })}
                        placeholder="e.g. Remote or New York, NY"
                      />
                    </div>
                  </div>

                  <div className="p-4 bg-emerald-500/5 border border-emerald-500/10 rounded-2xl">
                    <p className="text-[10px] text-emerald-500/80 leading-relaxed italic">
                      * Our system tracks jobs sent to you. You will never receive the same job listing more than twice to ensure your digest stays fresh.
                    </p>
                  </div>

                  <button
                    onClick={handleTestDigest}
                    disabled={isTestingDigest}
                    className="w-full py-2.5 bg-zinc-800 hover:bg-zinc-700 text-white rounded-xl border border-zinc-700 transition-all flex items-center justify-center gap-2 text-xs font-medium disabled:opacity-50"
                  >
                    {isTestingDigest ? (
                      <Loader2 className="w-3 h-3 animate-spin" />
                    ) : (
                      <Share2 className="w-3 h-3" />
                    )}
                    Send Test Digest Now
                  </button>
                </div>
              )}
            </div>
          </section>

          <button 
            onClick={() => onLogout()}
            className="w-full flex items-center justify-center gap-2 p-4 bg-red-500/10 hover:bg-red-500/20 text-red-500 rounded-2xl border border-red-500/20 transition-all font-bold text-sm"
          >
            <LogOut className="w-4 h-4" />
            Sign Out of All Devices
          </button>
        </div>
      </div>
    </div>
  );
};
