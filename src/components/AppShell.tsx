import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  BarChart3,
  Bell,
  BookOpen,
  Bot,
  Calendar,
  CheckSquare,
  ChevronDown,
  Compass,
  CreditCard,
  Database,
  Download,
  FileLock2,
  Flame,
  GraduationCap,
  HeartPulse,
  Home,
  LayoutDashboard,
  Menu,
  Moon,
  Network,
  PanelLeftClose,
  PanelLeftOpen,
  PiggyBank,
  RotateCcw,
  Search,
  Settings,
  Sun,
  UserCircle2,
  Users,
  Wallet,
  WifiOff,
  X,
} from 'lucide-react';
import { BrandMark } from './BrandMark';
import { useLifeSync } from '../context/LifeSyncContext';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { usePWAInstall } from '../hooks/usePWAInstall';
import type { AppRoute } from '../types/lifesync';

interface NavGroup {
  label: string;
  items: { id: AppRoute; label: string; icon: React.ComponentType<{ className?: string }> }[];
}

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    route,
    setRoute,
    state,
    theme,
    toggleTheme,
    isDemoMode,
    resetDemoMode,
    exitToLanding,
  } = useLifeSync();

  const isOnline = useOnlineStatus();
  const { isInstallable, isInstalled, isIOS, isAndroid, install } = usePWAInstall();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});
  const [cmdOpen, setCmdOpen] = useState(false);
  const [cmdQuery, setCmdQuery] = useState('');
  const [showMobileGuide, setShowMobileGuide] = useState(false);

  const unreadCount = useMemo(
    () => state.notifications.filter((n) => !n.read).length,
    [state.notifications]
  );

  const navGroups: NavGroup[] = useMemo(() => {
    const groups: NavGroup[] = [
      {
        label: 'Core',
        items: [
          { id: 'dashboard', label: 'Overview', icon: LayoutDashboard },
          { id: 'assistant', label: 'AI Assistant', icon: Bot },
          { id: 'calendar', label: 'Calendar', icon: Calendar },
          { id: 'notifications', label: 'Notifications', icon: Bell },
        ],
      },
      {
        label: 'Personal Finance',
        items: [
          { id: 'finance', label: 'Finance Hub', icon: Wallet },
          { id: 'transactions', label: 'Transactions', icon: CreditCard },
          { id: 'budgets', label: 'Budgets & Goals', icon: PiggyBank },
        ],
      },
      {
        label: 'Education & Focus',
        items: [
          { id: 'education', label: 'Academics', icon: GraduationCap },
          { id: 'study-planner', label: 'Study Planner', icon: BookOpen },
          { id: 'tasks', label: 'Tasks & Kanban', icon: CheckSquare },
          { id: 'habits', label: 'Habits & Streaks', icon: Flame },
        ],
      },
      {
        label: 'Lifestyle & Home',
        items: [
          ...(state.profile.islamicModuleEnabled
            ? [{ id: 'islamic' as AppRoute, label: 'Islamic Lifestyle', icon: Compass }]
            : []),
          ...(state.profile.wellnessModuleEnabled
            ? [{ id: 'wellness' as AppRoute, label: 'Wellness', icon: HeartPulse }]
            : []),
          { id: 'vault', label: 'Document Vault', icon: FileLock2 },
          { id: 'family', label: 'Family Space', icon: Users },
        ],
      },
      {
        label: 'Intelligence & System',
        items: [
          { id: 'agents', label: 'AI Agent Network', icon: Network },
          { id: 'pipeline', label: 'Live Data Pipeline', icon: Database },
          { id: 'analytics', label: 'Analytics & Reports', icon: BarChart3 },
          { id: 'profile', label: 'Profile', icon: UserCircle2 },
          { id: 'settings', label: 'Settings', icon: Settings },
        ],
      },
    ];
    return groups;
  }, [state.profile.islamicModuleEnabled, state.profile.wellnessModuleEnabled]);

  const allNavItems = useMemo(() => navGroups.flatMap((g) => g.items), [navGroups]);
  const activeNav = allNavItems.find((i) => i.id === route);

  // Ctrl+K / Cmd+K Command Palette
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setCmdOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const filteredCmdItems = useMemo(() => {
    const q = cmdQuery.trim().toLowerCase();
    if (!q) return allNavItems;
    return allNavItems.filter((item) => item.label.toLowerCase().includes(q));
  }, [allNavItems, cmdQuery]);

  const navigate = (target: AppRoute) => {
    setRoute(target);
    setMobileMenuOpen(false);
    setCmdOpen(false);
    setCmdQuery('');
  };

  const toggleGroup = (label: string) => {
    setCollapsedGroups((prev) => ({ ...prev, [label]: !prev[label] }));
  };

  const initials = (state.profile.displayName || 'LS')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');

  return (
    <div className="min-h-screen flex bg-[#fcfcfc] dark:bg-[#000000] text-[#0d0d0d] dark:text-[#ededed]">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:flex flex-col border-r border-black/10 dark:border-white/12 bg-[#f7f7f7] dark:bg-[#0d0d0d] transition-all duration-200 shrink-0 ${
          sidebarOpen ? 'w-[248px]' : 'w-[68px]'
        }`}
      >
        <div className="h-14 px-3.5 flex items-center justify-between border-b border-black/8 dark:border-white/10">
          <button
            onClick={() => navigate('dashboard')}
            className="flex items-center gap-2.5 font-semibold tracking-tight font-display whitespace-nowrap overflow-hidden"
          >
            <BrandMark size={26} />
            {sidebarOpen && <span className="text-sm font-bold">LifeSync AI</span>}
          </button>
          <button
            onClick={() => setSidebarOpen((p) => !p)}
            aria-label="Toggle sidebar"
            className="p-1.5 rounded-lg text-[#5d5d5d] dark:text-[#afafaf] hover:bg-black/5 dark:hover:bg-white/8 transition-colors"
          >
            {sidebarOpen ? <PanelLeftClose className="w-4 h-4" /> : <PanelLeftOpen className="w-4 h-4" />}
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-2.5 py-3 space-y-4">
          {navGroups.map((group) => {
            const isCollapsed = !!collapsedGroups[group.label];
            return (
              <div key={group.label}>
                {sidebarOpen && (
                  <button
                    onClick={() => toggleGroup(group.label)}
                    className="w-full px-2 mb-1 flex items-center justify-between text-[11px] font-medium text-[#8f8f8f] hover:text-[#0d0d0d] dark:hover:text-[#ededed] transition-colors"
                  >
                    <span>{group.label}</span>
                    <ChevronDown
                      className={`w-3 h-3 transition-transform ${isCollapsed ? '-rotate-90' : ''}`}
                    />
                  </button>
                )}
                {(!isCollapsed || !sidebarOpen) && (
                  <div className="space-y-0.5">
                    {group.items.map((item) => {
                      const Icon = item.icon;
                      const active = route === item.id;
                      return (
                        <button
                          key={item.id}
                          onClick={() => navigate(item.id)}
                          title={item.label}
                          className={`w-full flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-lg text-[13px] font-medium transition-colors whitespace-nowrap ${
                            active
                              ? 'bg-black/[0.07] dark:bg-white/[0.10] text-[#0d0d0d] dark:text-[#ffffff]'
                              : 'text-[#5d5d5d] dark:text-[#cdcdcd] hover:bg-black/[0.04] dark:hover:bg-white/[0.06] hover:text-[#0d0d0d] dark:hover:text-white'
                          }`}
                        >
                          <span className="flex items-center gap-2.5 min-w-0">
                            <Icon
                              className={`w-4 h-4 shrink-0 ${
                                active ? 'text-[#3a843f] dark:text-[#53b559]' : 'text-[#8f8f8f] dark:text-[#afafaf]'
                              }`}
                            />
                            {sidebarOpen && <span className="truncate">{item.label}</span>}
                          </span>
                          {sidebarOpen && item.id === 'notifications' && unreadCount > 0 && (
                            <span className="text-[11px] font-mono tabular-nums px-1.5 py-0.5 rounded-md bg-[#3a843f] text-white">
                              {unreadCount}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        <div className="p-2.5 border-t border-black/8 dark:border-white/10 space-y-2">
          {sidebarOpen && (
            <button
              onClick={() => navigate('profile')}
              className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl bg-black/[0.04] dark:bg-[#1b1b1b] border border-black/6 dark:border-white/8 text-left hover:border-black/15 dark:hover:border-white/20 transition-colors"
            >
              {state.profile.avatarUrl ? (
                <img
                  src={state.profile.avatarUrl}
                  alt={state.profile.displayName}
                  className="w-7 h-7 rounded-full object-cover shrink-0 border border-black/10 dark:border-white/15"
                />
              ) : (
                <div className="w-7 h-7 rounded-full bg-[#3a843f] text-white text-xs font-semibold flex items-center justify-center shrink-0">
                  {initials}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold truncate">{state.profile.displayName}</p>
                <p className="text-[11px] text-[#5d5d5d] dark:text-[#afafaf] truncate font-mono tabular-nums">
                  {state.profile.gamificationXp} XP · {isDemoMode ? 'Demo' : 'Synced'}
                </p>
              </div>
            </button>
          )}

          {isDemoMode && sidebarOpen && (
            <button
              onClick={resetDemoMode}
              className="w-full flex items-center justify-center gap-2 px-2.5 py-1.5 rounded-lg border border-black/12 dark:border-white/14 bg-white dark:bg-[#1b1b1b] text-xs font-medium text-[#0d0d0d] dark:text-[#ededed] hover:bg-[#f3f3f3] dark:hover:bg-[#262626] transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5 text-[#3a843f] dark:text-[#53b559]" />
              Reset Demo Data
            </button>
          )}

          <button
            onClick={() => void exitToLanding()}
            title="Exit to Landing"
            className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium text-[#5d5d5d] dark:text-[#afafaf] hover:bg-black/[0.05] dark:hover:bg-white/[0.06] hover:text-[#0d0d0d] dark:hover:text-white transition-colors"
          >
            <Home className="w-4 h-4 shrink-0" />
            {sidebarOpen && <span>Exit to Landing</span>}
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/60 backdrop-blur-xs" onClick={() => setMobileMenuOpen(false)} />
          <aside className="relative z-10 w-72 max-w-[85vw] bg-[#f7f7f7] dark:bg-[#0d0d0d] h-full flex flex-col border-r border-black/10 dark:border-white/15">
            <div className="h-14 px-4 flex items-center justify-between border-b border-black/10 dark:border-white/10">
              <div className="flex items-center gap-2 font-bold font-display">
                <BrandMark size={24} />
                <span className="text-sm">LifeSync AI</span>
              </div>
              <button onClick={() => setMobileMenuOpen(false)} aria-label="Close navigation" className="p-1">
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto p-3 space-y-4">
              {navGroups.map((group) => (
                <div key={group.label}>
                  <p className="px-2.5 mb-1 text-[11px] font-medium text-[#8f8f8f]">{group.label}</p>
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const active = route === item.id;
                    return (
                      <button
                        key={item.id}
                        onClick={() => navigate(item.id)}
                        className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium ${
                          active
                            ? 'bg-black/[0.08] dark:bg-white/[0.12] text-[#0d0d0d] dark:text-white'
                            : 'text-[#5d5d5d] dark:text-[#cdcdcd]'
                        }`}
                      >
                        <Icon className={`w-4 h-4 ${active ? 'text-[#3a843f] dark:text-[#53b559]' : ''}`} />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              ))}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Header */}
        <header className="h-14 px-4 sm:px-6 border-b border-black/8 dark:border-white/10 bg-[#fcfcfc]/90 dark:bg-[#000000]/90 backdrop-blur-md flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open menu"
              className="lg:hidden p-1.5 rounded-lg border border-black/10 dark:border-white/15"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-[#8f8f8f] hidden sm:inline">LifeSync</span>
              <span className="text-[#8f8f8f] hidden sm:inline">/</span>
              <span className="font-semibold truncate">{activeNav?.label || 'Workspace'}</span>
              {isDemoMode && (
                <span className="hidden md:inline text-xs font-medium text-[#3a843f] dark:text-[#53b559] ml-1">
                  · Demo Sandbox
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => setCmdOpen(true)}
              className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-lg border border-black/12 dark:border-white/15 bg-white dark:bg-[#1b1b1b] text-xs text-[#5d5d5d] dark:text-[#cdcdcd] hover:bg-[#f3f3f3] dark:hover:bg-[#262626] whitespace-nowrap transition-colors"
            >
              <Search className="w-3.5 h-3.5" />
              <span>Command</span>
              <kbd className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-[#f3f3f3] dark:bg-[#303030] text-[#5d5d5d] dark:text-[#cdcdcd]">
                Ctrl K
              </kbd>
            </button>

            {!isInstalled && isInstallable && (
              <button
                onClick={() => void install()}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#3a843f] text-white text-xs font-semibold hover:bg-[#2c6732] whitespace-nowrap transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                Install App
              </button>
            )}

            {!isInstalled && !isInstallable && (isIOS || isAndroid) && (
              <button
                onClick={() => setShowMobileGuide(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-black/12 dark:border-white/15 text-xs font-medium whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                Install
              </button>
            )}

            <button
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="p-2 rounded-lg border border-black/12 dark:border-white/15 bg-white dark:bg-[#1b1b1b] text-[#5d5d5d] dark:text-[#cdcdcd] hover:bg-[#f3f3f3] dark:hover:bg-[#262626] transition-colors"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              onClick={() => navigate('assistant')}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg ls-btn-primary text-xs font-semibold whitespace-nowrap"
            >
              <Bot className="w-3.5 h-3.5" />
              <span>Ask AI</span>
            </button>
          </div>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Offline Connectivity Banner */}
      {!isOnline && (
        <div className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-lg bg-[#1b1b1b] border border-white/15 px-3.5 py-2 text-xs font-semibold text-white shadow-lg">
          <WifiOff className="w-4 h-4 text-amber-400" />
          <span>Offline Mode — Cached non-sensitive schedule active</span>
        </div>
      )}

      {/* Command Palette Modal (Ctrl+K) */}
      {cmdOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-start justify-center pt-20 p-4">
          <div className="w-full max-w-lg rounded-2xl border border-black/12 dark:border-white/15 bg-white dark:bg-[#1b1b1b] shadow-2xl overflow-hidden">
            <div className="flex items-center gap-3 px-4 py-3 border-b border-black/8 dark:border-white/10">
              <Search className="w-4 h-4 text-[#8f8f8f]" />
              <input
                autoFocus
                type="text"
                value={cmdQuery}
                onChange={(e) => setCmdQuery(e.target.value)}
                placeholder="Jump to module, workspace, or intelligence view..."
                className="flex-1 bg-transparent text-sm focus:outline-none"
              />
              <button onClick={() => setCmdOpen(false)} className="text-xs font-mono text-[#8f8f8f]">
                ESC
              </button>
            </div>
            <div className="max-h-80 overflow-y-auto p-2 space-y-1">
              {filteredCmdItems.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    onClick={() => navigate(item.id)}
                    className="w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm hover:bg-[#f3f3f3] dark:hover:bg-[#303030] text-left transition-colors"
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="w-4 h-4 text-[#3a843f] dark:text-[#53b559]" />
                      <span>{item.label}</span>
                    </span>
                    <Activity className="w-3.5 h-3.5 text-[#8f8f8f]" />
                  </button>
                );
              })}
              {filteredCmdItems.length === 0 && (
                <p className="p-4 text-center text-xs text-[#8f8f8f]">No matching workspace route.</p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Mobile PWA Guide Modal (iOS Safari & Android) */}
      {showMobileGuide && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#1b1b1b] border border-black/12 dark:border-white/15 p-6">
            <h3 className="text-base font-semibold font-display">
              {isIOS ? 'Install LifeSync AI on iPhone / iPad' : 'Install LifeSync AI on Android'}
            </h3>
            {isIOS ? (
              <p className="mt-2 text-sm text-[#5d5d5d] dark:text-[#cdcdcd]">
                1. Open this page in <strong>Safari</strong>.<br />
                2. Tap the <strong>Share</strong> icon.<br />
                3. Scroll down and select <strong>Add to Home Screen</strong>.
              </p>
            ) : (
              <p className="mt-2 text-sm text-[#5d5d5d] dark:text-[#cdcdcd]">
                1. Open this page in <strong>Chrome</strong> (avoid in-app browsers like WhatsApp).<br />
                2. Tap the <strong>⋮</strong> menu in the top-right corner.<br />
                3. Select <strong>Install app</strong> or <strong>Add to Home screen</strong>.
              </p>
            )}
            <button
              onClick={() => setShowMobileGuide(false)}
              className="mt-4 w-full py-2 rounded-lg ls-btn-primary text-sm font-medium"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
