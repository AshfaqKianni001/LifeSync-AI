import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowRight,
  BookOpen,
  Calendar,
  ChevronDown,
  CreditCard,
  Database,
  Lock,
  Moon,
  ShieldCheck,
  Sun,
  Wallet,
} from 'lucide-react';
import { BrandMark } from '../components/BrandMark';
import { useLifeSync } from '../context/LifeSyncContext';

const FAQS = [
  {
    q: 'How does LifeSync AI protect my personal financial records and documents?',
    a: 'All authenticated user data is isolated per account ID in Firestore with strict server-enforced access rules. Documents and financial records are never sent to AI models unless you explicitly grant consent in Privacy Preferences.',
  },
  {
    q: 'Does LifeSync AI connect directly to Easypaisa, JazzCash, or banks?',
    a: 'No unverified third-party banking connections are simulated. You track Cash, Bank, Easypaisa, and JazzCash balances transparently through manual entries, CSV import/export, and AI receipt scanning.',
  },
  {
    q: 'Can I disable the Islamic Lifestyle or Wellness modules?',
    a: 'Yes. Both modules are completely optional and can be toggled on or off anytime during onboarding or in Settings.',
  },
  {
    q: 'What is Competition Demonstration Mode?',
    a: 'Demonstration Mode loads an isolated, resettable synthetic student profile in Islamabad so judges and reviewers can test live multi-agent AI reasoning, receipt OCR, and the real-time event pipeline without signing into a personal account.',
  },
];

const PREVIEW_BARS = [
  { day: 'Mon', pct: 34 },
  { day: 'Tue', pct: 58 },
  { day: 'Wed', pct: 46 },
  { day: 'Thu', pct: 74 },
  { day: 'Fri', pct: 92 },
  { day: 'Sat', pct: 52 },
  { day: 'Sun', pct: 38 },
];

export const LandingPage: React.FC = () => {
  const { setRoute, enterDemoMode, theme, toggleTheme } = useLifeSync();
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  return (
    <div className="min-h-screen bg-[#fcfcfc] dark:bg-[#000000] text-[#0d0d0d] dark:text-[#ededed] transition-colors">
      {/* Three-Zone Top Bar Contract */}
      <header className="sticky top-0 z-40 border-b border-black/10 dark:border-white/12 bg-[#fcfcfc]/90 dark:bg-[#000000]/90 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-6 py-3.5 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="flex items-center gap-2.5 text-base font-bold tracking-tight whitespace-nowrap shrink-0 font-display"
          >
            <BrandMark size={26} />
            <span>LifeSync AI</span>
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#5d5d5d] dark:text-[#cdcdcd]">
            <a href="#platform" className="hover:text-[#0d0d0d] dark:hover:text-white transition-colors whitespace-nowrap shrink-0">
              Platform
            </a>
            <a href="#agents" className="hover:text-[#0d0d0d] dark:hover:text-white transition-colors whitespace-nowrap shrink-0">
              Autonomous Agents
            </a>
            <a href="#pipeline" className="hover:text-[#0d0d0d] dark:hover:text-white transition-colors whitespace-nowrap shrink-0">
              Data Pipeline
            </a>
            <a href="#pricing" className="hover:text-[#0d0d0d] dark:hover:text-white transition-colors whitespace-nowrap shrink-0">
              Plans
            </a>
            <a href="#faq" className="hover:text-[#0d0d0d] dark:hover:text-white transition-colors whitespace-nowrap shrink-0">
              FAQ
            </a>
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              onClick={toggleTheme}
              aria-label="Toggle color theme"
              className="p-2 rounded-lg border border-black/12 dark:border-white/15 bg-white dark:bg-[#1b1b1b] text-[#5d5d5d] dark:text-[#cdcdcd] hover:bg-[#f3f3f3] dark:hover:bg-[#262626] transition-colors"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              onClick={enterDemoMode}
              className="px-4 py-2 text-xs font-semibold rounded-lg ls-btn-primary whitespace-nowrap shrink-0"
            >
              Launch Demo
            </button>
          </div>
        </div>
      </header>

      <main id="top">
        {/* Hero Split with Interactive Dashboard Preview Card */}
        <section className="max-w-7xl mx-auto px-6 pt-14 pb-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-xs font-semibold tracking-wide uppercase text-[#3a843f] dark:text-[#53b559]">
                Intelligent Personal Operating System
              </p>
              <h1 className="mt-3 text-4xl sm:text-5xl font-bold tracking-tight leading-[1.08] text-balance font-display">
                One platform. Your entire life.
              </h1>
              <p className="mt-5 text-base sm:text-lg text-[#5d5d5d] dark:text-[#cdcdcd] leading-relaxed max-w-xl">
                Unify Pakistani Rupee personal finance, university coursework, daily planning, family coordination, and optional Islamic lifestyle inside a single workspace coordinated by seven specialized AI agents.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <button
                  onClick={() => setRoute('auth')}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-lg ls-btn-primary text-sm font-semibold whitespace-nowrap shrink-0"
                >
                  Get Started
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  onClick={enterDemoMode}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-lg ls-btn-secondary text-sm font-semibold whitespace-nowrap shrink-0"
                >
                  Launch Interactive Demo
                </button>
              </div>

              <div className="mt-10 pt-8 border-t border-black/10 dark:border-white/12 grid grid-cols-3 gap-6">
                <div>
                  <p className="text-2xl font-bold font-mono tabular-nums">7</p>
                  <p className="mt-1 text-xs text-[#8f8f8f]">Coordinated AI agents</p>
                </div>
                <div>
                  <p className="text-2xl font-bold font-mono tabular-nums text-[#3a843f] dark:text-[#53b559]">PKR</p>
                  <p className="mt-1 text-xs text-[#8f8f8f]">Native multi-wallet ledger</p>
                </div>
                <div>
                  <p className="text-2xl font-bold font-mono tabular-nums">23</p>
                  <p className="mt-1 text-xs text-[#8f8f8f]">Integrated OS views</p>
                </div>
              </div>
            </div>

            {/* Interactive Reference Dashboard Card */}
            <div className="lg:col-span-6">
              <div className="ls-card p-5 sm:p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold font-display">
                    Good morning! Here&apos;s your daily briefing.
                  </p>
                  <span className="text-[11px] font-mono text-[#3a843f] dark:text-[#53b559]">Live OS Preview</span>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="ls-tile p-3.5 space-y-1.5">
                    <p className="text-xs text-[#5d5d5d] dark:text-[#afafaf]">Monthly spending</p>
                    <p className="text-lg font-bold font-mono tabular-nums">Rs. 18,450</p>
                    <p className="text-[11px] text-[#8f8f8f]">Budget: Rs. 25,000</p>
                    <div className="h-1.5 w-full rounded-full bg-black/10 dark:bg-[#303030] overflow-hidden">
                      <div className="h-full rounded-full bg-[#16a34a]" style={{ width: '74%' }} />
                    </div>
                  </div>
                  <div className="ls-tile p-3.5 space-y-1.5">
                    <p className="text-xs text-[#5d5d5d] dark:text-[#afafaf]">Daily tasks</p>
                    <p className="text-lg font-bold font-mono tabular-nums">5 / 8</p>
                    <p className="text-[11px] text-[#8f8f8f]">3 tasks remaining</p>
                    <div className="h-1.5 w-full rounded-full bg-black/10 dark:bg-[#303030] overflow-hidden">
                      <div className="h-full rounded-full bg-[#8b5cf6]" style={{ width: '62.5%' }} />
                    </div>
                  </div>
                </div>

                <div className="pt-1">
                  <p className="text-xs font-semibold mb-2.5">Weekly expenses</p>
                  <div className="h-28 flex items-end gap-2.5 px-2 pt-3 border-t border-b border-dashed border-black/10 dark:border-white/12">
                    {PREVIEW_BARS.map((bar) => (
                      <div key={bar.day} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
                        <div
                          className="w-full rounded-t-md bg-gradient-to-b from-[#53b559] to-[#3a843f] transition-all"
                          style={{ height: `${bar.pct}%` }}
                        />
                        <span className="text-[10px] text-[#8f8f8f] pb-1">{bar.day}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-2 pt-1">
                  <p className="text-xs font-semibold">Today&apos;s schedule</p>
                  {[
                    { icon: BookOpen, label: 'University lecture · CS-401', time: '9:00 AM' },
                    { icon: CreditCard, label: 'Electricity bill due', time: '2:00 PM' },
                    { icon: Calendar, label: 'Algorithm study sprint', time: '5:30 PM' },
                  ].map((item) => {
                    const Icon = item.icon;
                    return (
                      <div key={item.label} className="flex items-center gap-2.5 text-xs py-1">
                        <Icon className="w-3.5 h-3.5 text-[#5d5d5d] dark:text-[#afafaf] shrink-0" />
                        <span className="flex-1 truncate font-medium">{item.label}</span>
                        <span className="font-mono tabular-nums text-[#8f8f8f]">{item.time}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Core Platform Capabilities Bento */}
        <section id="platform" className="max-w-7xl mx-auto px-6 py-16 border-t border-black/10 dark:border-white/12">
          <div className="max-w-2xl">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight font-display">
              Built for daily discipline across every domain
            </h2>
            <p className="mt-3 text-[#5d5d5d] dark:text-[#cdcdcd]">
              Replace fragmented spreadsheets, notes, and calendars with one coherent system where every transaction, deadline, and habit feeds live intelligence.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="md:col-span-2 ls-card p-7">
              <div className="flex items-center gap-2.5 text-[#3a843f] dark:text-[#53b559]">
                <Wallet className="w-5 h-5" />
                <span className="text-sm font-semibold">01. Smart Personal Finance</span>
              </div>
              <h3 className="mt-3 text-xl font-semibold font-display">
                PKR wallets, receipt OCR, and explainable spending forecasts
              </h3>
              <p className="mt-2 text-sm text-[#5d5d5d] dark:text-[#cdcdcd] leading-relaxed">
                Track Cash, Bank, Easypaisa, and JazzCash transactions with monthly budget thresholds, CSV import/export, bill reminders, savings goals, and statistical end-of-month projections.
              </p>
              <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-4 pt-5 border-t border-black/8 dark:border-white/10 text-sm">
                <div>
                  <p className="text-xs text-[#8f8f8f]">Default Currency</p>
                  <p className="mt-1 font-semibold font-mono">PKR / Multi</p>
                </div>
                <div>
                  <p className="text-xs text-[#8f8f8f]">Receipt Scanning</p>
                  <p className="mt-1 font-semibold">Gemini OCR</p>
                </div>
                <div>
                  <p className="text-xs text-[#8f8f8f]">Ledger Export</p>
                  <p className="mt-1 font-semibold">CSV & JSON</p>
                </div>
                <div>
                  <p className="text-xs text-[#8f8f8f]">Forecasting</p>
                  <p className="mt-1 font-semibold">Confidence Range</p>
                </div>
              </div>
            </div>

            <div className="ls-card overflow-hidden flex flex-col justify-between">
              <div className="p-6">
                <div className="flex items-center gap-2.5 text-[#8b5cf6]">
                  <BookOpen className="w-5 h-5" />
                  <span className="text-sm font-semibold">02. Student Workspace</span>
                </div>
                <h3 className="mt-3 text-xl font-semibold font-display">
                  CGPA, attendance, and AI study tutor
                </h3>
                <p className="mt-2 text-sm text-[#5d5d5d] dark:text-[#cdcdcd] leading-relaxed">
                  Manage university semesters, syllabus completion, attendance alerts, practice quizzes, and flashcards from lecture notes.
                </p>
              </div>
              {!heroImgFailed && (
                <div className="h-36 w-full border-t border-black/8 dark:border-white/10">
                  <img
                    src="/src/assets/images/hero_lifesync_workspace_1797611660231.jpg"
                    alt="Minimalist student study desk"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgFailed(true)}
                    className="w-full h-full object-cover"
                  />
                </div>
              )}
            </div>

            <div className="ls-card p-7">
              <div className="flex items-center gap-2.5 text-[#3b82f6]">
                <Database className="w-5 h-5" />
                <span className="text-sm font-semibold">03. Live Data Pipeline</span>
              </div>
              <h3 className="mt-3 text-xl font-semibold font-display">
                Real-time event ingestion and audit logs
              </h3>
              <p className="mt-2 text-sm text-[#5d5d5d] dark:text-[#cdcdcd] leading-relaxed">
                Every transaction, completed assignment, and document upload flows through schema validation, duplicate detection, and latency telemetry.
              </p>
            </div>

            <div className="md:col-span-2 ls-card p-7">
              <div className="flex items-center gap-2.5 text-[#3a843f] dark:text-[#53b559]">
                <ShieldCheck className="w-5 h-5" />
                <span className="text-sm font-semibold">04. Lifestyle, Family & Secure Vault</span>
              </div>
              <h3 className="mt-3 text-xl font-semibold font-display">
                Respectful optional modules with strict privacy boundaries
              </h3>
              <p className="mt-2 text-sm text-[#5d5d5d] dark:text-[#cdcdcd] leading-relaxed">
                Coordinate shared household shopping lists and utility bills, store transcripts and warranties with expiry tracking, and use optional city-accurate prayer timings and Quran reading logs.
              </p>
            </div>
          </div>
        </section>

        {/* Autonomous Multi-Agent AI Section with Radial Hub SVG */}
        <section id="agents" className="max-w-7xl mx-auto px-6 py-16 border-t border-black/10 dark:border-white/12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-6 ls-card p-6 flex items-center justify-center">
              <svg viewBox="0 0 500 320" className="w-full max-w-[460px] h-auto" aria-label="Autonomous Life Agents radial diagram">
                <g stroke="currentColor" strokeOpacity="0.22" strokeWidth="1.5" strokeDasharray="4 4">
                  <line x1="250" y1="160" x2="100" y2="65" />
                  <line x1="250" y1="160" x2="400" y2="65" />
                  <line x1="250" y1="160" x2="72" y2="160" />
                  <line x1="250" y1="160" x2="428" y2="160" />
                  <line x1="250" y1="160" x2="100" y2="255" />
                  <line x1="250" y1="160" x2="400" y2="255" />
                </g>

                {/* Central Orchestrator */}
                <circle cx="250" cy="160" r="46" fill="#8b5cf6" />
                <text x="250" y="155" textAnchor="middle" fill="#ffffff" fontSize="12" fontWeight="700">LifeSync</text>
                <text x="250" y="172" textAnchor="middle" fill="#ededed" fontSize="11" fontWeight="600">Central AI</text>

                {/* 6 Domain Nodes */}
                {[
                  { x: 100, y: 65, label: 'Finance Agent', fill: '#3a843f' },
                  { x: 400, y: 65, label: 'Education Agent', fill: '#2563eb' },
                  { x: 72, y: 160, label: 'Health Agent', fill: '#dc2626' },
                  { x: 428, y: 160, label: 'Schedule Agent', fill: '#7c3aed' },
                  { x: 100, y: 255, label: 'Lifestyle Agent', fill: '#d97706' },
                  { x: 400, y: 255, label: 'Productivity', fill: '#0891b2' },
                ].map((n) => (
                  <g key={n.label}>
                    <rect x={n.x - 58} y={n.y - 18} width="116" height="36" rx="10" fill={n.fill} />
                    <text x={n.x} y={n.y + 4} textAnchor="middle" fill="#ffffff" fontSize="11" fontWeight="600">
                      {n.label}
                    </text>
                  </g>
                ))}
              </svg>
            </div>

            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-xs font-semibold uppercase tracking-wide text-[#8b5cf6]">
                Multi-Agent Coordination
              </p>
              <h2 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight font-display">
                Seven specialized agents coordinated through one orchestrator
              </h2>
              <p className="mt-3 text-[#5d5d5d] dark:text-[#cdcdcd] leading-relaxed">
                Instead of a generic chat box, the Master Orchestration Agent routes your English or Urdu request to domain specialists—Finance, Education, Productivity, Lifestyle, Document, and Family—and previews proposed changes before anything is saved.
              </p>
              <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div className="ls-tile p-4">
                  <p className="font-semibold">Finance + Education Sync</p>
                  <p className="mt-1 text-xs text-[#5d5d5d] dark:text-[#afafaf]">
                    Reserves upcoming utility bills while scheduling exam prep around your class timetable.
                  </p>
                </div>
                <div className="ls-tile p-4">
                  <p className="font-semibold">Human-in-the-Loop</p>
                  <p className="mt-1 text-xs text-[#5d5d5d] dark:text-[#afafaf]">
                    Every schedule edit, budget creation, or task proposal requires your explicit confirmation.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Big Data Pipeline Architecture Diagram Section */}
        <section id="pipeline" className="max-w-7xl mx-auto px-6 py-16 border-t border-black/10 dark:border-white/12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-6 space-y-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-[#3b82f6]">
                Big Data Engineering Architecture
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight font-display">
                End-to-end event processing built for scale
              </h2>
              <p className="text-[#5d5d5d] dark:text-[#cdcdcd] leading-relaxed">
                Every ledger entry, receipt OCR scan, and study update flows through schema validation, deduplication, and analytics aggregation with clean Kafka and Spark scale-out contracts.
              </p>
              <div className="pt-2">
                <button
                  onClick={enterDemoMode}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg ls-btn-secondary text-xs font-semibold"
                >
                  Inspect Live Pipeline in Demo
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="lg:col-span-6 ls-card p-6 flex flex-col items-center gap-2.5 text-center">
              <div className="w-full py-2.5 px-4 rounded-lg border border-black/12 dark:border-white/15">
                <p className="text-xs font-semibold">User Events &amp; Sensors</p>
                <p className="text-[11px] text-[#8f8f8f]">Transactions, Deadlines, Receipt OCR, Habits</p>
              </div>
              <ArrowDown className="w-4 h-4 text-[#8f8f8f]" />
              <div className="w-full py-2.5 px-4 rounded-lg bg-[#2563eb]/10 border border-[#2563eb]/20">
                <p className="text-xs font-semibold">Apache Kafka Contract</p>
                <p className="text-[11px] text-[#5d5d5d] dark:text-[#cdcdcd]">Real-time domain event ingestion</p>
              </div>
              <ArrowDown className="w-4 h-4 text-[#8f8f8f]" />
              <div className="w-full py-2.5 px-4 rounded-lg bg-[#8b5cf6]/10 border border-[#8b5cf6]/20">
                <p className="text-xs font-semibold">Validation &amp; Processing</p>
                <p className="text-[11px] text-[#5d5d5d] dark:text-[#cdcdcd]">Cleaning, deduplication &amp; Spark Bronze-to-Silver</p>
              </div>
              <ArrowDown className="w-4 h-4 text-[#8f8f8f]" />
              <div className="w-full py-2.5 px-4 rounded-lg border border-black/12 dark:border-white/15">
                <p className="text-xs font-semibold">Firestore + Gemini Optimization</p>
                <p className="text-[11px] text-[#8f8f8f]">Per-user isolated persistence &amp; forecast scoring</p>
              </div>
              <ArrowDown className="w-4 h-4 text-[#8f8f8f]" />
              <div className="w-full py-2.5 px-4 rounded-lg bg-[#16a34a]/12 border border-[#16a34a]/25">
                <p className="text-xs font-semibold text-[#2c6732] dark:text-[#83d197]">Live User Dashboard</p>
                <p className="text-[11px] text-[#5d5d5d] dark:text-[#cdcdcd]">Real-time briefings, alerts &amp; analytics</p>
              </div>
            </div>
          </div>
        </section>

        {/* Privacy & Security */}
        <section id="security" className="max-w-7xl mx-auto px-6 py-16 border-t border-black/10 dark:border-white/12">
          <div className="ls-card p-8 sm:p-10">
            <div className="flex items-center gap-2.5 text-[#3a843f] dark:text-[#53b559]">
              <Lock className="w-5 h-5" />
              <span className="text-sm font-semibold">Privacy &amp; Zero-Trust Architecture</span>
            </div>
            <h2 className="mt-3 text-2xl sm:text-3xl font-bold tracking-tight font-display">
              Your personal records remain isolated under your account
            </h2>
            <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-8 text-sm">
              <div>
                <h3 className="font-semibold">Account-Level Isolation</h3>
                <p className="mt-2 text-[#5d5d5d] dark:text-[#cdcdcd]">
                  Firestore security rules verify your authenticated identity on every document read, query, and write. Cross-account access is blocked at the database layer.
                </p>
              </div>
              <div>
                <h3 className="font-semibold">Explicit AI Processing Consent</h3>
                <p className="mt-2 text-[#5d5d5d] dark:text-[#cdcdcd]">
                  AI orchestration and document OCR only run when you opt in. Server-side Gemini API keys remain strictly on the backend and never reach the browser.
                </p>
              </div>
              <div>
                <h3 className="font-semibold">Full Portability &amp; Deletion</h3>
                <p className="mt-2 text-[#5d5d5d] dark:text-[#cdcdcd]">
                  Export your entire ledger and workspace as JSON or CSV anytime, or permanently delete all stored records from Settings.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Pricing Concept */}
        <section id="pricing" className="max-w-7xl mx-auto px-6 py-16 border-t border-black/10 dark:border-white/12">
          <div className="max-w-xl">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight font-display">
              Transparent pricing concept
            </h2>
            <p className="mt-2 text-[#5d5d5d] dark:text-[#cdcdcd]">
              Designed for Pakistani students and households with accessible local pricing.
            </p>
          </div>
          <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="ls-card p-7 flex flex-col justify-between">
              <div>
                <h3 className="text-lg font-semibold">Student Core</h3>
                <p className="mt-1 text-xs text-[#8f8f8f]">For individual university students</p>
                <p className="mt-5 text-3xl font-bold font-mono tabular-nums">PKR 0 <span className="text-sm font-normal text-[#8f8f8f]">/ month</span></p>
                <ul className="mt-6 space-y-2.5 text-sm text-[#5d5d5d] dark:text-[#cdcdcd]">
                  <li>Unlimited transactions, budgets &amp; goals</li>
                  <li>Courses, CGPA calculator &amp; Pomodoro</li>
                  <li>Optional Islamic &amp; Wellness trackers</li>
                </ul>
              </div>
              <button
                onClick={() => setRoute('auth')}
                className="mt-8 w-full py-2.5 px-4 rounded-lg ls-btn-secondary text-sm font-semibold"
              >
                Start Free
              </button>
            </div>

            <div className="rounded-2xl border-2 border-[#3a843f] dark:border-[#53b559] bg-white dark:bg-[#1b1b1b] p-7 flex flex-col justify-between">
              <div>
                <h3 className="text-lg font-semibold">LifeSync Pro AI</h3>
                <p className="mt-1 text-xs text-[#3a843f] dark:text-[#53b559]">For power users &amp; exam preparation</p>
                <p className="mt-5 text-3xl font-bold font-mono tabular-nums">PKR 750 <span className="text-sm font-normal text-[#8f8f8f]">/ month</span></p>
                <ul className="mt-6 space-y-2.5 text-sm text-[#5d5d5d] dark:text-[#cdcdcd]">
                  <li>Full 7-Agent Master Orchestration</li>
                  <li>Receipt &amp; lecture PDF Gemini OCR</li>
                  <li>AI flashcards, quizzes &amp; Urdu commands</li>
                </ul>
              </div>
              <button
                onClick={enterDemoMode}
                className="mt-8 w-full py-2.5 px-4 rounded-lg ls-btn-accent text-sm font-semibold"
              >
                Preview in Demo
              </button>
            </div>

            <div className="ls-card p-7 flex flex-col justify-between">
              <div>
                <h3 className="text-lg font-semibold">Household &amp; Family</h3>
                <p className="mt-1 text-xs text-[#8f8f8f]">Up to 6 household members</p>
                <p className="mt-5 text-3xl font-bold font-mono tabular-nums">PKR 1,450 <span className="text-sm font-normal text-[#8f8f8f]">/ month</span></p>
                <ul className="mt-6 space-y-2.5 text-sm text-[#5d5d5d] dark:text-[#cdcdcd]">
                  <li>Shared household bills &amp; grocery lists</li>
                  <li>Role-based private vs shared controls</li>
                  <li>Shared Document Vault &amp; warranty alerts</li>
                </ul>
              </div>
              <button
                onClick={() => setRoute('auth')}
                className="mt-8 w-full py-2.5 px-4 rounded-lg ls-btn-secondary text-sm font-semibold"
              >
                Create Family Space
              </button>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="max-w-4xl mx-auto px-6 py-16 border-t border-black/10 dark:border-white/12">
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight font-display">
            Frequently asked questions
          </h2>
          <div className="mt-8 divide-y divide-black/10 dark:divide-white/12 border-y border-black/10 dark:border-white/12">
            {FAQS.map((item, idx) => (
              <div key={item.q} className="py-5">
                <button
                  onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                  className="w-full flex items-center justify-between text-left gap-4 font-semibold text-base"
                >
                  <span>{item.q}</span>
                  <ChevronDown className={`w-4 h-4 shrink-0 transition-transform ${openFaq === idx ? 'rotate-180' : ''}`} />
                </button>
                {openFaq === idx && (
                  <p className="mt-3 text-sm text-[#5d5d5d] dark:text-[#cdcdcd] leading-relaxed">
                    {item.a}
                  </p>
                )}
              </div>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t border-black/10 dark:border-white/12 py-10">
        <div className="max-w-7xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-[#5d5d5d] dark:text-[#afafaf]">
          <div className="flex items-center gap-2 font-semibold text-[#0d0d0d] dark:text-[#ededed]">
            <BrandMark size={22} />
            <span>LifeSync AI</span>
          </div>
          <p>One platform. Your entire life.</p>
          <div className="flex items-center gap-5">
            <button onClick={enterDemoMode} className="hover:text-[#0d0d0d] dark:hover:text-white">
              Competition Demo
            </button>
            <button onClick={() => setRoute('auth')} className="hover:text-[#0d0d0d] dark:hover:text-white">
              Sign In
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};
