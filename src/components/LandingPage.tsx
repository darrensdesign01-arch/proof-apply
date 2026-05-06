import React from 'react';
import { motion } from 'motion/react';
import { 
  ShieldCheck, 
  CheckCircle2, 
  Wand2, 
  BarChart3, 
  ChevronRight, 
  Sparkles, 
  FileUp, 
  Search, 
  Bell, 
  Users, 
  LineChart, 
  Check, 
  Star, 
  Play,
  ArrowRight,
  Clock,
  FileText,
  Mail
} from 'lucide-react';
import logoGreen from '../assets/logo.svg';

interface LandingPageProps {
  onSignIn: () => void;
  onNavigate: (path: string) => void;
  isAuthenticated?: boolean;
  onGetStarted?: () => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({ onSignIn, onNavigate, isAuthenticated, onGetStarted }) => {
  const handleCTA = () => {
    if (isAuthenticated) {
      onGetStarted?.();
    } else {
      onSignIn();
    }
  };

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white selection:bg-emerald-500/30 font-sans">
      {/* Navigation */}
      <nav className="fixed top-0 w-full z-50 border-b border-white/5 bg-black/50 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <img src={logoGreen} alt="Proof Apply Logo" className="w-8 h-8" referrerPolicy="no-referrer" />
            <span className="text-lg font-bold tracking-tight">Proof Apply</span>
          </div>
          
          <div className="hidden md:flex items-center gap-8 text-[10px] font-bold text-white/60 uppercase tracking-widest">
            <a href="#features" className="hover:text-white transition-colors">Features</a>
            <a href="#process" className="hover:text-white transition-colors">Process</a>
            <a href="#compliance" className="hover:text-white transition-colors">Compliance</a>
            <a href="#pricing" className="hover:text-white transition-colors">Pricing</a>
          </div>

          <button 
            onClick={handleCTA}
            className="px-5 py-2 rounded-full bg-emerald-500 text-black text-[10px] font-bold uppercase tracking-wider hover:bg-emerald-400 transition-all active:scale-95 shadow-lg shadow-emerald-500/20"
          >
            {isAuthenticated ? 'Open App' : 'Sign In'}
          </button>
        </div>
      </nav>

      <main>
        {/* Hero Section */}
        <section className="relative pt-40 pb-24 px-6 overflow-hidden">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-full -z-10">
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1000px] h-[500px] bg-emerald-500/10 blur-[120px] rounded-full opacity-40" />
          </div>

          <div className="max-w-5xl mx-auto text-center">
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[10px] font-bold uppercase tracking-[0.2em] mb-8"
            >
              <Sparkles className="w-3 h-3" />
              Sovereign Verification System
            </motion.div>

            <motion.h1 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="text-6xl md:text-8xl font-black tracking-tighter mb-8 leading-[0.85] uppercase"
            >
              Master Your Job Search <br />
              <span className="text-emerald-500">
                With Total Accountability.
              </span>
            </motion.h1>

            <motion.p 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="max-w-2xl mx-auto text-zinc-400 text-base md:text-lg mb-12 leading-relaxed font-medium"
            >
              Proof Apply gives you the tools to track every application, upload verifiable proof, 
              and generate compliance reports effortlessly. Stay focused, stay accountable, 
              and get back to work faster.
            </motion.p>

            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-20"
            >
              <button 
                onClick={handleCTA}
                className="w-full sm:w-auto px-10 py-5 rounded-2xl bg-emerald-500 text-black font-black text-sm uppercase tracking-wider hover:bg-emerald-400 transition-all flex items-center justify-center gap-3 shadow-xl shadow-emerald-500/20 group"
              >
                {isAuthenticated ? 'Enter App' : 'Start $0.99 Trial'}
                <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </button>
              <button className="w-full sm:w-auto px-10 py-5 rounded-2xl bg-zinc-900 border border-zinc-800 text-white font-black text-sm uppercase tracking-wider hover:bg-zinc-800 transition-all flex items-center justify-center gap-3">
                <Play className="w-5 h-5 fill-current" />
                Watch Demo
              </button>
            </motion.div>

            {/* Stats */}
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.5 }}
              className="grid grid-cols-2 md:grid-cols-4 gap-8 max-w-4xl mx-auto pt-12 border-t border-white/5"
            >
              {[
                { label: "Applications tracked", value: "12,400+" },
                { label: "Compliance rate", value: "98%" },
                { label: "Faster job search", value: "3.2×" },
                { label: "User rating", value: "4.9 ★" }
              ].map((stat, i) => (
                <div key={i} className="space-y-1">
                  <p className="text-3xl font-black text-white">{stat.value}</p>
                  <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">{stat.label}</p>
                </div>
              ))}
            </motion.div>
          </div>
        </section>

        {/* Features Section */}
        <section id="features" className="py-32 px-6 bg-[#050505]">
          <div className="max-w-7xl mx-auto">
            <div className="text-center mb-20 space-y-4">
              <h2 className="text-[10px] font-black text-emerald-500 uppercase tracking-[0.3em]">Everything you need</h2>
              <h3 className="text-4xl md:text-6xl font-black tracking-tighter uppercase">A full toolkit for serious <br /> job seekers.</h3>
              <p className="text-zinc-500 max-w-xl mx-auto font-medium">From automated logging to AI-powered resume feedback — every tool you need is built in.</p>
            </div>

            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
              {[
                {
                  icon: ShieldCheck,
                  title: "Automated Logging",
                  desc: "Track every job application automatically with immutable timestamps. Never miss a record or lose proof of your activity."
                },
                {
                  icon: FileUp,
                  title: "Proof Verification",
                  desc: "Upload confirmation emails, screenshots, and cover letters directly. Build an airtight record of every action you've taken."
                },
                {
                  icon: Wand2,
                  title: "AI Analysis",
                  desc: "Get instant, intelligent feedback on your job applications and resume. Our AI highlights gaps and suggests improvements."
                },
                {
                  icon: BarChart3,
                  title: "Compliance Reports",
                  desc: "Generate one-click PDF reports for agencies. Meet unemployment office requirements with professional documentation."
                },
                {
                  icon: Search,
                  title: "Job Search Engine",
                  desc: "Browse thousands of listings aggregated from top job boards. Apply directly and track the application in one click."
                },
                {
                  icon: Bell,
                  title: "Smart Reminders",
                  desc: "Never let a follow-up slip by. Smart notifications remind you to check in, follow up, or hit your weekly job search targets."
                },
                {
                  icon: Users,
                  title: "Contact Manager",
                  desc: "Keep track of recruiters, hiring managers, and referrals. Log conversations and never forget who you've spoken with."
                },
                {
                  icon: LineChart,
                  title: "Progress Analytics",
                  desc: "Visualize your search momentum with real-time dashboards. See your response rates, application volume, and pipeline health."
                }
              ].map((feature, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.05 }}
                  className="p-8 rounded-[32px] bg-zinc-900/50 border border-white/5 hover:border-emerald-500/30 transition-all group"
                >
                  <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                    <feature.icon className="w-6 h-6 text-emerald-500" />
                  </div>
                  <h3 className="text-lg font-bold mb-3 text-white">{feature.title}</h3>
                  <p className="text-sm text-zinc-500 leading-relaxed font-medium">{feature.desc}</p>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* Process Section */}
        <section id="process" className="py-32 px-6 border-t border-white/5">
          <div className="max-w-7xl mx-auto">
            <div className="grid lg:grid-cols-2 gap-20 items-center">
              <div className="space-y-12">
                <div className="space-y-4">
                  <h2 className="text-[10px] font-black text-emerald-500 uppercase tracking-[0.3em]">Simple process</h2>
                  <h3 className="text-4xl md:text-6xl font-black tracking-tighter uppercase leading-tight">From application <br /> to offer <br /> — fully documented.</h3>
                </div>

                <div className="space-y-8">
                  {[
                    {
                      step: "01",
                      title: "Log Every Application",
                      desc: "Manually add jobs or let our browser extension detect and log applications automatically. Each entry is timestamped and stored securely on your behalf."
                    },
                    {
                      step: "02",
                      title: "Attach Your Proof",
                      desc: "Upload confirmation emails, screenshots, or notes directly to each application. Our system creates a verifiable, tamper-evident record tied to your account."
                    },
                    {
                      step: "03",
                      title: "Generate & Submit Reports",
                      desc: "When your agency needs proof of work search activities, generate a clean, formatted PDF report in seconds — pre-formatted to meet most states' unemployment requirements."
                    }
                  ].map((step, i) => (
                    <div key={i} className="flex gap-6 group">
                      <div className="text-2xl font-black text-emerald-500/20 group-hover:text-emerald-500 transition-colors">{step.step}</div>
                      <div className="space-y-2">
                        <h4 className="text-xl font-bold text-white">{step.title}</h4>
                        <p className="text-zinc-500 text-sm font-medium leading-relaxed">{step.desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="relative">
                <div className="absolute inset-0 bg-emerald-500/20 blur-[100px] rounded-full" />
                <div className="relative bg-zinc-900 border border-zinc-800 rounded-[40px] p-8 shadow-2xl">
                  <div className="space-y-6">
                    <div className="flex items-center justify-between border-b border-zinc-800 pb-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 bg-emerald-500/10 rounded-lg flex items-center justify-center">
                          <FileText className="w-4 h-4 text-emerald-500" />
                        </div>
                        <span className="text-xs font-bold text-zinc-400 uppercase tracking-widest">Weekly Activity Report · Week of Apr 7</span>
                      </div>
                    </div>
                    
                    <div className="space-y-3">
                      {[
                        { company: "Stripe", role: "Product Manager", date: "Mon Apr 7", site: "linkedin.com", status: "Applied" },
                        { company: "Figma", role: "Design Lead", date: "Tue Apr 8", site: "greenhouse.io", status: "Interview" },
                        { company: "Notion", role: "UX Researcher", date: "Wed Apr 9", site: "lever.co", status: "Pending" },
                        { company: "Linear", role: "Head of Product", date: "Thu Apr 10", site: "workable.com", status: "Applied" }
                      ].map((item, i) => (
                        <div key={i} className="flex items-center justify-between p-4 bg-zinc-950/50 border border-zinc-800 rounded-2xl">
                          <div className="flex items-center gap-4">
                            <div className="w-10 h-10 bg-zinc-900 rounded-xl flex items-center justify-center font-bold text-emerald-500">
                              {item.company[0]}
                            </div>
                            <div>
                              <p className="text-sm font-bold text-white">{item.company} · {item.role}</p>
                              <p className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider">{item.date} · {item.site}</p>
                            </div>
                          </div>
                          <div className={`text-[10px] font-black px-3 py-1 rounded-full uppercase tracking-widest ${
                            item.status === 'Applied' ? 'bg-emerald-500/10 text-emerald-500' :
                            item.status === 'Interview' ? 'bg-blue-500/10 text-blue-500' :
                            'bg-zinc-800 text-zinc-500'
                          }`}>
                            {item.status}
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="pt-4 border-t border-zinc-800">
                      <div className="flex justify-between items-center mb-2">
                        <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Weekly goal progress — 4 of 5 activities</span>
                        <span className="text-[10px] font-bold text-emerald-500">80%</span>
                      </div>
                      <div className="h-1.5 bg-zinc-800 rounded-full overflow-hidden">
                        <div className="h-full bg-emerald-500 w-[80%]" />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Compliance Section */}
        <section id="compliance" className="py-32 px-6 bg-emerald-500">
          <div className="max-w-7xl mx-auto">
            <div className="grid lg:grid-cols-2 gap-20 items-center">
              <div className="space-y-8">
                <div className="space-y-4">
                  <h2 className="text-[10px] font-black text-black uppercase tracking-[0.3em]">Unemployment Compliance</h2>
                  <h3 className="text-4xl md:text-6xl font-black tracking-tighter uppercase leading-tight text-black">Stay compliant. <br /> Stay covered.</h3>
                  <p className="text-black/70 text-lg font-medium leading-relaxed">Most states require you to document 3–5 job search activities per week to remain eligible for unemployment benefits. Proof Apply makes this effortless — your records are always ready.</p>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  {[
                    "Meets requirements in all 50 U.S. states",
                    "Weekly and monthly report formats available",
                    "Immutable timestamps — no editing after submission",
                    "Export to PDF, CSV, or share a secure link"
                  ].map((item, i) => (
                    <div key={i} className="flex items-center gap-3 bg-black/5 p-4 rounded-2xl">
                      <div className="w-6 h-6 bg-black rounded-full flex items-center justify-center text-emerald-500">
                        <Check className="w-4 h-4" />
                      </div>
                      <span className="text-sm font-bold text-black">{item}</span>
                    </div>
                  ))}
                </div>

                <button 
                  onClick={handleCTA}
                  className="inline-flex items-center gap-3 text-black font-black uppercase tracking-widest text-sm group"
                >
                  {isAuthenticated ? 'Open Dashboard' : 'Start Your Trial'}
                  <ArrowRight className="w-5 h-5 group-hover:translate-x-2 transition-transform" />
                </button>
              </div>

              <div className="relative hidden lg:block">
                <div className="bg-black rounded-[40px] p-12 shadow-2xl rotate-3 scale-110">
                  <div className="space-y-6">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-emerald-500 rounded-2xl flex items-center justify-center">
                        <ShieldCheck className="w-6 h-6 text-black" />
                      </div>
                      <div>
                        <p className="text-white font-black uppercase tracking-widest">Compliance Verified</p>
                        <p className="text-emerald-500/60 text-xs font-bold uppercase tracking-widest">Audit Trail Active</p>
                      </div>
                    </div>
                    <div className="h-px bg-white/10" />
                    <div className="space-y-4">
                      <div className="h-4 bg-white/5 rounded-full w-3/4" />
                      <div className="h-4 bg-white/5 rounded-full w-1/2" />
                      <div className="h-4 bg-white/5 rounded-full w-2/3" />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Pricing Section */}
        <section id="pricing" className="py-32 px-6">
          <div className="max-w-7xl mx-auto">
            <div className="text-center mb-20 space-y-4">
              <h2 className="text-[10px] font-black text-emerald-500 uppercase tracking-[0.3em]">Pricing</h2>
              <h3 className="text-4xl md:text-6xl font-black tracking-tighter uppercase">Simple, Sovereign <br /> Pricing.</h3>
              <p className="text-zinc-500 max-w-xl mx-auto font-medium">No contracts. Cancel anytime. Full access to the sovereign verification suite.</p>
            </div>

            <div className="max-w-md mx-auto">
              {[
                {
                  name: "Full Access",
                  price: "$19.99",
                  sub: "per month after 1-day trial",
                  trial: "$0.99 for first 24 hours",
                  features: [
                    "Unlimited applications",
                    "All compliance report formats",
                    "Browser extension (auto-log)",
                    "AI resume & cover letter analysis",
                    "Smart follow-up reminders",
                    "Contact manager",
                    "Advanced analytics dashboard",
                    "Immutable audit trail"
                  ],
                  cta: "Start 1-Day Trial",
                  popular: true
                }
              ].map((plan, i) => (
                <div 
                  key={i} 
                  className={`relative p-10 rounded-[40px] border flex flex-col ${
                    plan.popular 
                      ? 'bg-emerald-500 border-emerald-500 text-black' 
                      : 'bg-zinc-900/50 border-zinc-800 text-white'
                  }`}
                >
                  {plan.popular && (
                    <div className="absolute -top-4 left-1/2 -translate-x-1/2 bg-white text-black text-[10px] font-black uppercase tracking-widest px-4 py-1.5 rounded-full">
                      Most Popular
                    </div>
                  )}
                  <div className="mb-8">
                    <h4 className="text-xl font-black uppercase tracking-widest mb-4">{plan.name}</h4>
                    <div className="flex items-baseline gap-1">
                      <span className="text-5xl font-black">{plan.price}</span>
                      <span className="text-xs font-bold opacity-60">/mo</span>
                    </div>
                    <p className="text-xs font-bold opacity-60 mt-2 uppercase tracking-widest">{plan.sub}</p>
                    <p className="text-sm font-black text-black mt-4 bg-white/20 px-3 py-1 rounded-lg inline-block">{plan.trial}</p>
                  </div>

                  <div className="flex-1 space-y-4 mb-10">
                    {plan.features.map((f, j) => (
                      <div key={j} className="flex items-start gap-3">
                        <Check className="w-4 h-4 mt-0.5 shrink-0" />
                        <span className="text-sm font-bold leading-tight">{f}</span>
                      </div>
                    ))}
                  </div>

                  <button 
                    onClick={handleCTA}
                    className={`w-full py-4 rounded-2xl font-black uppercase tracking-widest text-sm transition-all ${
                      plan.popular 
                        ? 'bg-black text-white hover:bg-zinc-900' 
                        : 'bg-emerald-500 text-black hover:bg-emerald-400'
                    }`}
                  >
                    {plan.cta}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Testimonials Section */}
        <section className="py-32 px-6 bg-[#050505]">
          <div className="max-w-7xl mx-auto">
            <div className="text-center mb-20 space-y-4">
              <h2 className="text-[10px] font-black text-emerald-500 uppercase tracking-[0.3em]">What people are saying</h2>
              <h3 className="text-4xl md:text-6xl font-black tracking-tighter uppercase">Real people. Real results.</h3>
            </div>

            <div className="grid md:grid-cols-3 gap-8">
              {[
                {
                  text: "Proof Apply saved me during my unemployment claim. My case worker was impressed — I had every application documented with proof and a professional report ready in minutes.",
                  author: "Jordan M.",
                  role: "Marketing Manager, San Francisco",
                  initials: "JM"
                },
                {
                  text: "The AI analysis feature is unreal. It told me my resume was missing quantified results and helped me rewrite key bullets. I got 3 interviews in the first week after updating it.",
                  author: "Tanya K.",
                  role: "Software Engineer, Austin",
                  initials: "TK"
                },
                {
                  text: "I manage a career center and we recommend Proof Apply to every client on benefits. It eliminates the stress of proving work search activity and helps people stay focused on the goal.",
                  author: "Rachel L.",
                  role: "Career Counselor, Chicago",
                  initials: "RL"
                }
              ].map((t, i) => (
                <div key={i} className="p-10 rounded-[40px] bg-zinc-900/30 border border-zinc-800/50 space-y-8">
                  <div className="flex gap-1">
                    {[1, 2, 3, 4, 5].map(s => <Star key={s} className="w-4 h-4 fill-emerald-500 text-emerald-500" />)}
                  </div>
                  <p className="text-lg font-medium text-zinc-300 leading-relaxed italic">"{t.text}"</p>
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 flex items-center justify-center font-black text-emerald-500">
                      {t.initials}
                    </div>
                    <div>
                      <p className="font-bold text-white">{t.author}</p>
                      <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">{t.role}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* CTA Section */}
        <section className="py-40 px-6 relative overflow-hidden">
          <div className="absolute inset-0 bg-emerald-500/5 -z-10" />
          <div className="max-w-4xl mx-auto text-center space-y-12">
            <div className="space-y-4">
              <h2 className="text-[10px] font-black text-emerald-500 uppercase tracking-[0.3em]">Get started today</h2>
              <h3 className="text-5xl md:text-8xl font-black tracking-tighter uppercase leading-[0.85]">Your job search <br /> starts now. <br /> <span className="text-emerald-500">We'll keep you <br /> accountable.</span></h3>
              <p className="text-zinc-500 max-w-xl mx-auto font-medium pt-4">Join thousands of job seekers who are tracking smarter, staying compliant, and finding work faster with Proof Apply.</p>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <button 
                onClick={handleCTA}
                className="w-full sm:w-auto px-12 py-6 rounded-2xl bg-emerald-500 text-black font-black text-sm uppercase tracking-wider hover:bg-emerald-400 transition-all flex items-center justify-center gap-3 shadow-2xl shadow-emerald-500/20 group"
              >
                {isAuthenticated ? 'Go to App' : 'Start $0.99 Trial'}
                <ArrowRight className="w-5 h-5 group-hover:translate-x-2 transition-transform" />
              </button>
              <button className="w-full sm:w-auto px-12 py-6 rounded-2xl bg-zinc-900 border border-zinc-800 text-white font-black text-sm uppercase tracking-wider hover:bg-zinc-800 transition-all">
                See How It Works
              </button>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="py-24 px-6 border-t border-white/5 bg-black">
        <div className="max-w-7xl mx-auto grid md:grid-cols-4 gap-12 mb-20">
          <div className="space-y-6">
            <div className="flex items-center gap-2">
              <img src={logoGreen} alt="Proof Apply Logo" className="w-8 h-8" referrerPolicy="no-referrer" />
              <span className="text-lg font-bold tracking-tight">Proof Apply</span>
            </div>
            <p className="text-zinc-500 text-sm font-medium leading-relaxed">The sovereign verification system for modern job seekers. Track, prove, and succeed.</p>
          </div>
          
          <div>
            <h5 className="text-[10px] font-black text-white uppercase tracking-widest mb-6">Product</h5>
            <ul className="space-y-4 text-sm font-medium text-zinc-500">
              <li><a href="#features" className="hover:text-emerald-500 transition-colors">Features</a></li>
              <li><a href="#process" className="hover:text-emerald-500 transition-colors">Process</a></li>
              <li><a href="#pricing" className="hover:text-emerald-500 transition-colors">Pricing</a></li>
            </ul>
          </div>

          <div>
            <h5 className="text-[10px] font-black text-white uppercase tracking-widest mb-6">Legal</h5>
            <ul className="space-y-4 text-sm font-medium text-zinc-500">
              <li>
                <a 
                  href="/privacy-policy" 
                  onClick={(e) => { e.preventDefault(); onNavigate('/privacy-policy'); }} 
                  className="hover:text-emerald-500 transition-colors"
                >
                  Privacy Policy
                </a>
              </li>
              <li>
                <a 
                  href="/terms-of-service" 
                  onClick={(e) => { e.preventDefault(); onNavigate('/terms-of-service'); }} 
                  className="hover:text-emerald-500 transition-colors"
                >
                  Terms of Service
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h5 className="text-[10px] font-black text-white uppercase tracking-widest mb-6">Connect</h5>
            <ul className="space-y-4 text-sm font-medium text-zinc-500">
              <li><a href="#" className="hover:text-emerald-500 transition-colors">Twitter</a></li>
              <li><a href="#" className="hover:text-emerald-500 transition-colors">LinkedIn</a></li>
              <li><a href="mailto:support@proofapply.com" className="hover:text-emerald-500 transition-colors">Support</a></li>
            </ul>
          </div>
        </div>

        <div className="max-w-7xl mx-auto pt-12 border-t border-white/5 flex flex-col md:flex-row justify-between items-center gap-6">
          <p className="text-zinc-600 text-xs font-bold uppercase tracking-widest">&copy; 2026 Proof Apply. All rights reserved.</p>
          <div className="flex items-center gap-2 text-zinc-600 text-xs font-bold uppercase tracking-widest">
            <span>Made with</span>
            <Sparkles className="w-3 h-3 text-emerald-500" />
            <span>for job seekers</span>
          </div>
        </div>
      </footer>
    </div>
  );
};
