import type { CurrencyCode, LifeSyncState } from '../types/lifesync';

function isoDayOffset(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

export function createDemoState(): LifeSyncState {
  const uid = 'demo_student_islamabad';
  const today = isoDayOffset(0);

  return {
    profile: {
      uid,
      displayName: 'Hamza Tariq (Demo)',
      email: 'hamza.tariq@student.edu.pk',
      currency: 'PKR',
      theme: 'dark',
      islamicModuleEnabled: true,
      wellnessModuleEnabled: true,
      aiConsent: true,
      onboarded: true,
      city: 'Islamabad',
      prayerMethod: 'Karachi',
      university: 'NUST Islamabad',
      semester: 'Fall 2026 · BSCS-7',
      gamificationXp: 1420,
      dashboardWidgets: ['briefing', 'finance', 'schedule', 'academics', 'habits', 'prayer', 'predictions'],
    },
    wallets: [
      { id: 'w1', ownerId: uid, name: 'Meezan Student Account', provider: 'Bank', balance: 64500 },
      { id: 'w2', ownerId: uid, name: 'Easypaisa Mobile', provider: 'Easypaisa', balance: 14200 },
      { id: 'w3', ownerId: uid, name: 'JazzCash Daily', provider: 'JazzCash', balance: 8300 },
      { id: 'w4', ownerId: uid, name: 'Wallet Cash', provider: 'Cash', balance: 5400 },
    ],
    budgets: [
      { id: 'b1', ownerId: uid, category: 'Food & Mess', limit: 22000, period: 'monthly' },
      { id: 'b2', ownerId: uid, category: 'Transport & Careem', limit: 9000, period: 'monthly' },
      { id: 'b3', ownerId: uid, category: 'Utilities & Internet', limit: 8500, period: 'monthly' },
      { id: 'b4', ownerId: uid, category: 'Books & Stationery', limit: 6000, period: 'monthly' },
    ],
    transactions: [
      { id: 't1', ownerId: uid, type: 'income', amount: 45000, category: 'Allowance & Stipend', wallet: 'Bank', description: 'Monthly university stipend & family allowance', date: isoDayOffset(-12), recurring: true },
      { id: 't2', ownerId: uid, type: 'income', amount: 28000, category: 'Freelance Dev', wallet: 'Easypaisa', description: 'React frontend freelance sprint milestone', date: isoDayOffset(-6) },
      { id: 't3', ownerId: uid, type: 'expense', amount: 6500, category: 'Utilities & Internet', wallet: 'Easypaisa', description: 'Nayatel fiber internet monthly bill', date: isoDayOffset(-5), recurring: true },
      { id: 't4', ownerId: uid, type: 'expense', amount: 1850, category: 'Food & Mess', wallet: 'JazzCash', description: 'Campus cafe lunch & chai with FYP team', date: isoDayOffset(-3) },
      { id: 't5', ownerId: uid, type: 'expense', amount: 2400, category: 'Transport & Careem', wallet: 'Cash', description: 'Metrobus card top-up & rides to H-12', date: isoDayOffset(-2) },
      { id: 't6', ownerId: uid, type: 'expense', amount: 4200, category: 'Books & Stationery', wallet: 'Bank', description: 'Distributed Systems textbook & lab printing', date: isoDayOffset(-1) },
      { id: 't7', ownerId: uid, type: 'expense', amount: 980, category: 'Food & Mess', wallet: 'Easypaisa', description: 'Dinner takeout from F-10 Markaz', date: today },
    ],
    goals: [
      { id: 'g1', ownerId: uid, title: 'FYP Hardware & Cloud Fund', kind: 'savings', targetAmount: 60000, currentAmount: 38500, deadline: isoDayOffset(45) },
      { id: 'g2', ownerId: uid, title: 'Emergency Buffer', kind: 'savings', targetAmount: 100000, currentAmount: 54000, deadline: isoDayOffset(90) },
    ],
    courses: [
      { id: 'c1', ownerId: uid, code: 'CS-401', title: 'Distributed Systems & Big Data', credits: 3, gradePoints: 3.7, attendedClasses: 22, totalClasses: 24, syllabusProgress: 78, schedule: 'Mon / Wed 09:00 AM' },
      { id: 'c2', ownerId: uid, code: 'CS-412', title: 'Applied Machine Learning', credits: 3, gradePoints: 4.0, attendedClasses: 21, totalClasses: 23, syllabusProgress: 82, schedule: 'Tue / Thu 11:00 AM' },
      { id: 'c3', ownerId: uid, code: 'CS-499', title: 'Final Year Project (LifeSync)', credits: 3, gradePoints: 4.0, attendedClasses: 14, totalClasses: 14, syllabusProgress: 88, schedule: 'Fri 02:00 PM' },
      { id: 'c4', ownerId: uid, code: 'MG-302', title: 'Technopreneurship', credits: 2, gradePoints: 3.3, attendedClasses: 13, totalClasses: 16, syllabusProgress: 65, schedule: 'Thu 03:30 PM' },
    ],
    assignments: [
      { id: 'a1', ownerId: uid, courseCode: 'CS-401', title: 'Kafka Partitioning & Fault-Tolerance Lab', kind: 'assignment', dueDate: isoDayOffset(2), status: 'in_progress', priority: 'high' },
      { id: 'a2', ownerId: uid, courseCode: 'CS-412', title: 'Midterm Exam: Regularization & Gradient Descent', kind: 'exam', dueDate: isoDayOffset(4), status: 'pending', priority: 'high' },
      { id: 'a3', ownerId: uid, courseCode: 'MG-302', title: 'National Tech Competition Pitch Deck', kind: 'project', dueDate: isoDayOffset(6), status: 'in_progress', priority: 'medium' },
    ],
    tasks: [
      { id: 'tk1', ownerId: uid, title: 'Review Distributed Systems consensus slides', status: 'in_progress', priority: 'high', category: 'Study', dueDate: isoDayOffset(1) },
      { id: 'tk2', ownerId: uid, title: 'Pay IESCO electricity bill via JazzCash', status: 'todo', priority: 'high', category: 'Finance', dueDate: isoDayOffset(2) },
      { id: 'tk3', ownerId: uid, title: 'Export monthly budget PDF for family check-in', status: 'todo', priority: 'medium', category: 'Family', dueDate: isoDayOffset(3) },
      { id: 'tk4', ownerId: uid, title: 'Backup FYP thesis draft to Document Vault', status: 'done', priority: 'medium', category: 'Academics', dueDate: today },
    ],
    habits: [
      { id: 'h1', ownerId: uid, title: 'Deep study block (50 min Pomodoro)', streak: 9, completedToday: true, targetDaysPerWeek: 6 },
      { id: 'h2', ownerId: uid, title: 'Log all expenses before 10 PM', streak: 14, completedToday: true, targetDaysPerWeek: 7 },
      { id: 'h3', ownerId: uid, title: '20-minute evening walk', streak: 5, completedToday: false, targetDaysPerWeek: 5 },
    ],
    calendarEvents: [
      { id: 'ev1', ownerId: uid, title: 'CS-401 Distributed Systems Lecture', domain: 'academic', date: today, time: '09:00 AM' },
      { id: 'ev2', ownerId: uid, title: 'IESCO Electricity Bill Due', domain: 'bill', date: isoDayOffset(2), time: '05:00 PM', amount: 4850, completed: false },
      { id: 'ev3', ownerId: uid, title: 'FYP Mentor Demo Dry-Run', domain: 'academic', date: isoDayOffset(2), time: '02:00 PM' },
      { id: 'ev4', ownerId: uid, title: 'Family Grocery Restock', domain: 'family', date: isoDayOffset(2), time: '07:00 PM' },
    ],
    wellnessLogs: [
      { id: 'wl1', ownerId: uid, date: isoDayOffset(-2), sleepHours: 7.2, waterGlasses: 7, exerciseMinutes: 30, mood: 'focused', note: 'Solid study rhythm' },
      { id: 'wl2', ownerId: uid, date: isoDayOffset(-1), sleepHours: 6.5, waterGlasses: 6, exerciseMinutes: 20, mood: 'calm', note: 'Late lab review' },
      { id: 'wl3', ownerId: uid, date: today, sleepHours: 7.5, waterGlasses: 8, exerciseMinutes: 25, mood: 'energized', note: 'Morning walk complete' },
    ],
    islamicLogs: [
      {
        id: 'il1',
        ownerId: uid,
        date: today,
        fajr: true,
        dhuhr: true,
        asr: true,
        maghrib: false,
        isha: false,
        quranPages: 4,
        tasbeehCount: 99,
        charityAmount: 500,
        reflection: 'Grateful for focus and steady progress ahead of finals.',
      },
    ],
    documents: [
      {
        id: 'doc1',
        ownerId: uid,
        title: 'NUST Official Transcript (Sem 1-6)',
        category: 'Academic',
        fileName: 'hamza_transcript_sem6.pdf',
        mimeType: 'application/pdf',
        sizeBytes: 428000,
        expiryDate: '',
        extractedText: 'CGPA: 3.74 / 4.00. Dean Honor Roll Fall 2025. Credits completed: 98.',
        aiSummary: 'Official academic record showing 3.74 CGPA across 98 credit hours.',
      },
      {
        id: 'doc2',
        ownerId: uid,
        title: 'Student Laptop Warranty Certificate',
        category: 'Certificate',
        fileName: 'laptop_warranty_2027.pdf',
        mimeType: 'application/pdf',
        sizeBytes: 185000,
        expiryDate: isoDayOffset(38),
        extractedText: 'Hardware coverage valid through next month. Serial: LS-PK-9042.',
        aiSummary: 'Warranty expires in 38 days; keep receipt attached for service claims.',
      },
    ],
    notifications: [
      {
        id: 'n1',
        ownerId: uid,
        title: 'Upcoming IESCO Bill Reminder',
        message: 'PKR 4,850 electricity bill is scheduled in 2 days.',
        severity: 'warning',
        read: false,
        source: 'Finance Agent',
        createdAt: new Date().toISOString(),
      },
      {
        id: 'n2',
        ownerId: uid,
        title: 'CS-401 Lab Deadline Approaching',
        message: 'Kafka Partitioning Lab is due in 2 days and currently in progress.',
        severity: 'info',
        read: false,
        source: 'Education Agent',
        createdAt: new Date().toISOString(),
      },
    ],
    pipelineEvents: [
      { id: 'pe1', ownerId: uid, eventType: 'transaction.recorded', domain: 'finance', status: 'processed', latencyMs: 4, summary: 'Logged PKR 980 Food & Mess via Easypaisa', createdAt: new Date(Date.now() - 3600_000).toISOString() },
      { id: 'pe2', ownerId: uid, eventType: 'assignment.updated', domain: 'education', status: 'processed', latencyMs: 3, summary: 'CS-401 Lab moved to in_progress', createdAt: new Date(Date.now() - 1800_000).toISOString() },
      { id: 'pe3', ownerId: uid, eventType: 'habit.checked', domain: 'productivity', status: 'processed', latencyMs: 2, summary: 'Pomodoro habit streak incremented to 9 days', createdAt: new Date(Date.now() - 900_000).toISOString() },
    ],
    agentRuns: [
      {
        id: 'ar1',
        ownerId: uid,
        agentName: 'Master Orchestration',
        prompt: 'Demo baseline coordination',
        recommendation: 'Prioritize CS-401 Kafka Lab today before 6 PM and reserve PKR 4,850 in Easypaisa/Bank for the upcoming IESCO bill.',
        latencyMs: 620,
        createdAt: new Date(Date.now() - 1200_000).toISOString(),
      },
    ],
    family: {
      id: 'fam_tariq_demo',
      name: 'Tariq Household (Islamabad)',
      ownerId: uid,
      monthlySharedBudget: 45000,
      members: [
        { uid, displayName: 'Hamza Tariq (Admin)', role: 'admin', joinedAt: isoDayOffset(-30) },
        { uid: 'member_sana', displayName: 'Sana Tariq (Member)', role: 'member', joinedAt: isoDayOffset(-28) },
      ],
      items: [
        { id: 'fi1', authorId: uid, kind: 'shopping', title: 'Basmati Rice 5kg & Cooking Oil', amount: 4600, completed: false },
        { id: 'fi2', authorId: uid, kind: 'bill', title: 'SNGPL Gas Utility Bill', amount: 3400, completed: true },
        { id: 'fi3', authorId: 'member_sana', kind: 'task', title: 'Collect pharmacy prescription before Friday', completed: false },
      ],
    },
  };
}

export function createEmptyState(uid: string, displayName: string, email: string): LifeSyncState {
  return {
    profile: {
      uid,
      displayName: displayName || 'LifeSync User',
      email: email || 'user@lifesync.local',
      currency: 'PKR' as CurrencyCode,
      theme: 'dark',
      islamicModuleEnabled: true,
      wellnessModuleEnabled: true,
      aiConsent: false,
      onboarded: false,
      city: 'Islamabad',
      prayerMethod: 'Karachi',
      university: '',
      semester: '',
      gamificationXp: 0,
      dashboardWidgets: ['briefing', 'finance', 'schedule', 'academics', 'habits', 'prayer', 'predictions'],
    },
    wallets: [],
    budgets: [],
    transactions: [],
    goals: [],
    courses: [],
    assignments: [],
    tasks: [],
    habits: [],
    calendarEvents: [],
    wellnessLogs: [],
    islamicLogs: [],
    documents: [],
    notifications: [],
    pipelineEvents: [],
    agentRuns: [],
    family: null,
  };
}
