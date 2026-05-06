export interface Experience {
  id: string;
  title: string;
  company: string;
  startDate: string;
  endDate: string;
  current: boolean;
  description: string;
}

export interface Education {
  id: string;
  degree: string;
  school: string;
  year: string;
}

export interface User {
  id: string;
  email: string;
  name: string;
  picture: string;
  displayName?: string;
  photoURL?: string;
  provider?: string;
  createdAt?: string;
  profileComplete?: boolean;
  legalName?: string;
  birthday?: string;
  jobInterests?: string;
  city?: string;
  county?: string;
  bestEmailTime?: 'Morning' | 'Afternoon' | 'Evening';
  benefitId?: string;
  targetIndustry?: string;
  workType?: 'Remote' | 'Local' | 'Hybrid';
  phone?: string;
  location?: string;
  experience?: Experience[];
  education?: Education[];
  professionalSummary?: string;
  skills?: { name: string; weight: number }[];
  complianceMetadata?: {
    weeklyTarget: number;
    reportingCycleStart: string;
    agencyContact?: string;
    agencyName?: string;
  };
  complianceRequirements?: any;
  resumeStyle?: 'modern' | 'classic' | 'minimalist';
  subscription?: {
    plan: 'free' | 'pro' | 'unlimited';
    status: 'active' | 'inactive' | 'canceled';
    expiryDate?: string;
  };
  newsletter?: {
    subscribed: boolean;
    weeklyTarget: number;
    lastSent?: string;
  };
  weeklyDigest?: {
    enabled: boolean;
    jobTitle: string;
    location: string;
    lastSent?: string;
  };
  sentJobs?: { jobId: string; count: number }[];
}

export interface SessionEvent {
  type: 'app_focus' | 'app_blur' | 'session_start' | 'session_end' | 'navigation' | 'milestone' | 'submission_success' | 'submission_failure' | 'heartbeat';
  timestamp: string;
  details?: string;
  url?: string;
  duration?: number; // duration since last event in seconds
}

export interface Application {
  id: string;
  uid: string;
  company: string;
  position: string;
  url: string;
  method: string;
  status: 'Applied' | 'Interviewing' | 'Offer' | 'Rejected' | 'Logged' | 'Saved' | 'Tailoring' | 'Not Applying';
  createdAt: string;
  updatedAt?: string;
  hash: string;
  locked: boolean;
  timeSpent: number; // in minutes
  verificationStatus: 'Pending' | 'Verified' | 'Flagged';
  matchScore?: number;
  aiReasoning?: string;
  notes?: string;
  sessionLog?: any[];
  isManual?: boolean;
  category?: string;
  type?: 'full_application' | 'status_update' | 'manual_log';
  statusReason?: string;
  proofUrl?: string;
  proofType?: 'email_confirmation' | 'screenshot' | 'other';
  proofs?: { url: string; type: string; name: string }[];
  jobId?: string;
}

export interface Favorite {
  id: string;
  uid: string;
  jobId: string;
  jobData: any;
  createdAt: string;
  status?: 'Saved' | 'Tailoring' | 'Applied' | 'Interviewing' | 'Offer' | 'Rejected' | 'Not Applying';
  statusReason?: string;
  updatedAt?: string;
  analysisRequested?: boolean;
  tailoredWithAI?: boolean;
  edited?: boolean;
  downloaded?: boolean;
  lastPromptedAt?: string;
  insights?: {
    matchScore: number;
    relevanceScore: number;
    explanation: string;
  };
  history?: {
    status: string;
    timestamp: string;
    notes?: string;
    proofs?: { url: string; type: string; name: string }[];
  }[];
  proofs?: { url: string; type: string; name: string }[];
}

export interface ActivityLog {
  id: string;
  type: 'Networking' | 'Career Fair' | 'Interview' | 'Application';
  description: string;
  duration: number; // minutes
  date: string;
}

export interface Notification {
  id: string;
  title: string;
  message: string;
  type: 'info' | 'success' | 'error' | 'loading';
  createdAt: number;
  action?: () => void;
}

export interface Todo {
  id: string;
  task: string;
  completed: boolean;
  type: 'application' | 'profile' | 'compliance' | 'search';
  dueDate?: string;
  priority: 'low' | 'medium' | 'high';
}
