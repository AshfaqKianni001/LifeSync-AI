export type CurrencyCode = 'PKR' | 'USD' | 'EUR' | 'GBP' | 'AED' | 'SAR';
export type WalletProvider = 'Cash' | 'Bank' | 'Easypaisa' | 'JazzCash';

export type AppRoute =
  | 'landing'
  | 'auth'
  | 'onboarding'
  | 'dashboard'
  | 'assistant'
  | 'finance'
  | 'transactions'
  | 'budgets'
  | 'education'
  | 'study-planner'
  | 'calendar'
  | 'tasks'
  | 'habits'
  | 'islamic'
  | 'wellness'
  | 'vault'
  | 'family'
  | 'agents'
  | 'pipeline'
  | 'analytics'
  | 'notifications'
  | 'settings'
  | 'profile';

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  currency: CurrencyCode;
  theme: 'light' | 'dark';
  islamicModuleEnabled: boolean;
  wellnessModuleEnabled: boolean;
  aiConsent: boolean;
  onboarded: boolean;
  city: string;
  prayerMethod: string;
  university: string;
  semester: string;
  gamificationXp: number;
  dashboardWidgets?: string[];
  avatarUrl?: string;
}

export interface Transaction {
  id: string;
  ownerId: string;
  type: 'income' | 'expense';
  amount: number;
  category: string;
  wallet: WalletProvider;
  description: string;
  date: string;
  recurring?: boolean;
}

export interface Budget {
  id: string;
  ownerId: string;
  category: string;
  limit: number;
  period: 'monthly' | 'yearly';
}

export interface Wallet {
  id: string;
  ownerId: string;
  name: string;
  provider: WalletProvider;
  balance: number;
}

export interface FinancialGoal {
  id: string;
  ownerId: string;
  title: string;
  kind: 'savings' | 'debt';
  targetAmount: number;
  currentAmount: number;
  deadline: string;
}

export interface Course {
  id: string;
  ownerId: string;
  code: string;
  title: string;
  credits: number;
  gradePoints: number;
  attendedClasses: number;
  totalClasses: number;
  syllabusProgress: number;
  schedule: string;
}

export interface Assignment {
  id: string;
  ownerId: string;
  courseCode: string;
  title: string;
  kind: 'assignment' | 'exam' | 'quiz' | 'project';
  dueDate: string;
  status: 'pending' | 'in_progress' | 'completed';
  priority: 'low' | 'medium' | 'high';
}

export interface TaskItem {
  id: string;
  ownerId: string;
  title: string;
  status: 'todo' | 'in_progress' | 'done';
  priority: 'low' | 'medium' | 'high';
  category: string;
  dueDate?: string;
}

export interface HabitItem {
  id: string;
  ownerId: string;
  title: string;
  streak: number;
  completedToday: boolean;
  targetDaysPerWeek: number;
}

export interface CalendarEvent {
  id: string;
  ownerId: string;
  title: string;
  domain: 'personal' | 'academic' | 'bill' | 'family' | 'wellness';
  date: string;
  time?: string;
  amount?: number;
  completed?: boolean;
}

export interface WellnessLog {
  id: string;
  ownerId: string;
  date: string;
  sleepHours: number;
  waterGlasses: number;
  exerciseMinutes: number;
  mood: 'calm' | 'focused' | 'energized' | 'tired' | 'stressed';
  note?: string;
}

export interface IslamicLog {
  id: string;
  ownerId: string;
  date: string;
  fajr: boolean;
  dhuhr: boolean;
  asr: boolean;
  maghrib: boolean;
  isha: boolean;
  quranPages: number;
  tasbeehCount: number;
  charityAmount?: number;
  reflection?: string;
}

export interface VaultDocument {
  id: string;
  ownerId: string;
  title: string;
  category: 'Academic' | 'Certificate' | 'CV/Resume' | 'Receipt' | 'Bill' | 'Personal';
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  expiryDate?: string;
  extractedText?: string;
  aiSummary?: string;
}

export interface NotificationItem {
  id: string;
  ownerId: string;
  title: string;
  message: string;
  severity: 'info' | 'warning' | 'success';
  read: boolean;
  source: string;
  createdAt: string;
}

export interface PipelineEvent {
  id: string;
  ownerId: string;
  eventType: string;
  domain: string;
  status: 'processed' | 'retried' | 'failed';
  latencyMs: number;
  summary: string;
  createdAt: string;
}

export interface AgentRun {
  id: string;
  ownerId: string;
  agentName: string;
  prompt: string;
  recommendation: string;
  latencyMs: number;
  createdAt: string;
}

export interface FamilyMember {
  uid: string;
  displayName: string;
  role: 'admin' | 'member';
  joinedAt: string;
}

export interface FamilyItem {
  id: string;
  authorId: string;
  kind: 'shopping' | 'expense' | 'task' | 'bill';
  title: string;
  amount?: number;
  completed: boolean;
}

export interface FamilyWorkspace {
  id: string;
  name: string;
  ownerId: string;
  monthlySharedBudget: number;
  members: FamilyMember[];
  items: FamilyItem[];
}

export interface ProposedAiAction {
  actionType: 'add_task' | 'add_calendar_event' | 'add_transaction' | 'add_budget' | 'add_assignment';
  title: string;
  summary: string;
  categoryOrDomain?: string;
  amount?: number;
  date?: string;
  priority?: 'low' | 'medium' | 'high';
}

export interface AgentFinding {
  agent: string;
  finding: string;
  recommendation: string;
  confidence: number;
}

export interface OrchestrationResult {
  reply: string;
  dailyBriefing: string;
  involvedAgents: AgentFinding[];
  proposedActions: ProposedAiAction[];
  latencyMs: number;
  timestamp: string;
}

export interface LifeSyncState {
  profile: UserProfile;
  transactions: Transaction[];
  budgets: Budget[];
  wallets: Wallet[];
  goals: FinancialGoal[];
  courses: Course[];
  assignments: Assignment[];
  tasks: TaskItem[];
  habits: HabitItem[];
  calendarEvents: CalendarEvent[];
  wellnessLogs: WellnessLog[];
  islamicLogs: IslamicLog[];
  documents: VaultDocument[];
  notifications: NotificationItem[];
  pipelineEvents: PipelineEvent[];
  agentRuns: AgentRun[];
  family: FamilyWorkspace | null;
}
