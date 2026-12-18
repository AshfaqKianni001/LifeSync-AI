import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Download, FileUp, Plus, Receipt, Search, Trash2 } from 'lucide-react';
import { useLifeSync } from '../context/LifeSyncContext';
import { formatMoney, parseTransactionsCsv, transactionsToCsv } from '../lib/currency';
import { analyzeBudgetRisks, forecastMonthlyExpenses } from '../lib/predictions';
import type { WalletProvider } from '../types/lifesync';

export const FinanceHubPage: React.FC = () => {
  const { state, theme, addTransaction, setRoute, firebaseUser } = useLifeSync();
  const [ocrBusy, setOcrBusy] = useState(false);
  const [ocrMessage, setOcrMessage] = useState('');

  const forecast = useMemo(() => forecastMonthlyExpenses(state.transactions), [state.transactions]);
  const totalWalletBalance = useMemo(() => state.wallets.reduce((s, w) => s + w.balance, 0), [state.wallets]);

  const categoryChartData = useMemo(() => {
    const map = new Map<string, number>();
    for (const tx of state.transactions) {
      if (tx.type !== 'expense') continue;
      map.set(tx.category, (map.get(tx.category) ?? 0) + tx.amount);
    }
    return Array.from(map.entries()).map(([category, amount]) => ({ category, amount }));
  }, [state.transactions]);

  const handleReceiptUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!state.profile.aiConsent) {
      setOcrMessage('Enable AI Data Processing consent in Settings before scanning receipts.');
      return;
    }
    setOcrBusy(true);
    setOcrMessage('');
    try {
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result).split(',')[1] || '');
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(file);
      });
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (firebaseUser) {
        headers.Authorization = `Bearer ${await firebaseUser.getIdToken()}`;
      } else {
        headers['x-lifesync-demo'] = 'true';
      }
      const res = await fetch('/api/ai/ocr', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          base64Data: base64,
          mimeType: file.type || 'image/jpeg',
          fileName: file.name,
          mode: 'receipt',
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Receipt OCR failed');
      await addTransaction({
        type: 'expense',
        amount: Number(data.amount) > 0 ? Number(data.amount) : 500,
        category: data.category || 'General',
        wallet: (data.wallet as WalletProvider) || 'Cash',
        description: data.title || `Receipt: ${file.name}`,
        date: data.date || new Date().toISOString().slice(0, 10),
      });
      setOcrMessage(`Extracted & recorded: ${data.title} (${formatMoney(Number(data.amount) || 500, state.profile.currency)})`);
    } catch (err) {
      setOcrMessage(err instanceof Error ? err.message : 'Unable to process receipt.');
    } finally {
      setOcrBusy(false);
    }
  };

  const downloadReport = () => {
    const report = [
      `LifeSync AI Financial Report — ${state.profile.displayName}`,
      `Generated: ${new Date().toISOString()}`,
      `Currency: ${state.profile.currency}`,
      `Confirmed Monthly Spend: ${formatMoney(forecast.confirmedSpent, state.profile.currency)}`,
      `Projected Month-End Spend: ${formatMoney(forecast.projectedTotal, state.profile.currency)}`,
      '',
      'Transactions CSV:',
      transactionsToCsv(state.transactions),
    ].join('\n');
    const blob = new Blob([report], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `lifesync-finance-report-${new Date().toISOString().slice(0, 10)}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold font-display">Personal Finance Hub</h1>
          <p className="text-sm text-[#5d5d5d] dark:text-[#afafaf]">
            Manual multi-wallet ledger across Cash, Bank, Easypaisa, and JazzCash.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <label className="cursor-pointer inline-flex items-center gap-2 px-3.5 py-2 rounded-lg ls-btn-secondary text-xs font-semibold">
            <Receipt className="w-4 h-4 text-[#8b5cf6]" />
            {ocrBusy ? 'Scanning Receipt...' : 'Scan Receipt (AI OCR)'}
            <input type="file" accept="image/*,application/pdf" className="hidden" onChange={(e) => void handleReceiptUpload(e)} />
          </label>
          <button
            onClick={downloadReport}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg ls-btn-primary text-xs font-semibold"
          >
            <Download className="w-4 h-4" />
            Download Report
          </button>
        </div>
      </div>

      {ocrMessage && (
        <div className="rounded-lg border border-[#3a843f]/40 bg-[#53b559]/10 p-3 text-xs">
          {ocrMessage}
        </div>
      )}

      {/* Wallets Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="ls-card p-5">
          <p className="text-xs text-[#8f8f8f]">Combined Wallets</p>
          <p className="mt-1 text-xl font-bold font-mono tabular-nums text-[#3a843f] dark:text-[#53b559]">
            {formatMoney(totalWalletBalance, state.profile.currency)}
          </p>
        </div>
        {state.wallets.map((w) => (
          <div key={w.id} className="ls-card p-5">
            <p className="text-xs text-[#8f8f8f]">{w.provider} · {w.name}</p>
            <p className="mt-1 text-lg font-bold font-mono tabular-nums">
              {formatMoney(w.balance, state.profile.currency)}
            </p>
          </div>
        ))}
      </div>

      {/* Category Spending Chart & Forecast */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 ls-card p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold font-display">Spending by Category</h2>
            <button onClick={() => setRoute('transactions')} className="text-xs font-medium text-[#3a843f] dark:text-[#53b559] hover:underline">
              Manage Transactions
            </button>
          </div>
          {categoryChartData.length > 0 ? (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={categoryChartData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} strokeOpacity={0.14} />
                  <XAxis dataKey="category" tick={{ fontSize: 11, fill: theme === 'dark' ? '#afafaf' : '#5d5d5d' }} />
                  <YAxis tick={{ fontSize: 11, fill: theme === 'dark' ? '#afafaf' : '#5d5d5d' }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: theme === 'dark' ? '#1b1b1b' : '#ffffff',
                      border: `1px solid ${theme === 'dark' ? 'rgba(255,255,255,0.15)' : 'rgba(0,0,0,0.12)'}`,
                      borderRadius: '10px',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="amount" fill="#3a843f" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="text-sm text-[#8f8f8f] py-12 text-center">Record an expense to visualize category trends.</p>
          )}
        </div>

        <div className="lg:col-span-4 ls-card p-6 space-y-4">
          <h2 className="text-base font-semibold font-display">Monthly Expense Forecast</h2>
          <div>
            <p className="text-xs text-[#8f8f8f]">Confirmed Spent (Day {forecast.daysElapsed}/{forecast.daysInMonth})</p>
            <p className="mt-1 text-xl font-bold font-mono tabular-nums">
              {formatMoney(forecast.confirmedSpent, state.profile.currency)}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#8f8f8f]">Projected Total (Statistical Estimate)</p>
            <p className="mt-1 text-xl font-bold font-mono tabular-nums text-[#8b5cf6]">
              {formatMoney(forecast.projectedTotal, state.profile.currency)}
            </p>
            <p className="mt-1 text-xs text-[#5d5d5d] dark:text-[#afafaf]">
              {forecast.confidenceLabel}: {formatMoney(forecast.lowEstimate, state.profile.currency)} – {formatMoney(forecast.highEstimate, state.profile.currency)}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export const TransactionsPage: React.FC = () => {
  const { state, addTransaction, deleteTransaction } = useLifeSync();
  const [search, setSearch] = useState('');
  const [walletFilter, setWalletFilter] = useState<string>('all');
  const [type, setType] = useState<'expense' | 'income'>('expense');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('Food & Mess');
  const [wallet, setWallet] = useState<WalletProvider>('Easypaisa');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [recurring, setRecurring] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.transactions.filter((tx) => {
      if (walletFilter !== 'all' && tx.wallet !== walletFilter) return false;
      if (!q) return true;
      return (
        tx.description.toLowerCase().includes(q) ||
        tx.category.toLowerCase().includes(q) ||
        tx.wallet.toLowerCase().includes(q)
      );
    });
  }, [state.transactions, search, walletFilter]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(amount);
    if (Number.isNaN(num) || num <= 0) return;
    await addTransaction({
      type,
      amount: num,
      category: category.trim() || 'General',
      wallet,
      description: description.trim() || category,
      date,
      recurring,
    });
    setAmount('');
    setDescription('');
  };

  const handleExportCsv = () => {
    const csv = transactionsToCsv(state.transactions);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `lifesync-transactions-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportCsv = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const parsed = parseTransactionsCsv(text, state.profile.uid);
    for (const item of parsed.slice(0, 25)) {
      await addTransaction({
        type: item.type,
        amount: item.amount,
        category: item.category,
        wallet: item.wallet,
        description: item.description,
        date: item.date,
        recurring: item.recurring,
      });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold font-display">Transactions Ledger</h1>
          <p className="text-sm text-[#5d5d5d] dark:text-[#afafaf]">
            Search, filter, import, and export daily entries.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <label className="cursor-pointer inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg ls-btn-secondary text-xs font-semibold">
            <FileUp className="w-4 h-4" />
            Import CSV
            <input type="file" accept=".csv" className="hidden" onChange={(e) => void handleImportCsv(e)} />
          </label>
          <button
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg ls-btn-secondary text-xs font-semibold"
          >
            <Download className="w-4 h-4" />
            Export CSV
          </button>
        </div>
      </div>

      {/* Add Transaction Form */}
      <form
        onSubmit={(e) => void handleAdd(e)}
        className="ls-card p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-3 items-end"
      >
        <div>
          <label className="block text-xs text-[#8f8f8f] mb-1">Type</label>
          <select
            value={type}
            onChange={(e) => setType(e.target.value as 'income' | 'expense')}
            className="w-full px-3 py-2 ls-select text-sm"
          >
            <option value="expense">Expense</option>
            <option value="income">Income</option>
          </select>
        </div>
        <div>
          <label className="block text-xs text-[#8f8f8f] mb-1">Amount ({state.profile.currency})</label>
          <input
            type="number"
            min={1}
            required
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="1500"
            className="w-full px-3 py-2 ls-input text-sm font-mono"
          />
        </div>
        <div>
          <label className="block text-xs text-[#8f8f8f] mb-1">Category</label>
          <input
            type="text"
            required
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full px-3 py-2 ls-input text-sm"
          />
        </div>
        <div>
          <label className="block text-xs text-[#8f8f8f] mb-1">Wallet</label>
          <select
            value={wallet}
            onChange={(e) => setWallet(e.target.value as WalletProvider)}
            className="w-full px-3 py-2 ls-select text-sm"
          >
            <option value="Cash">Cash</option>
            <option value="Bank">Bank</option>
            <option value="Easypaisa">Easypaisa</option>
            <option value="JazzCash">JazzCash</option>
          </select>
        </div>
        <div>
          <label className="block text-xs text-[#8f8f8f] mb-1">Date</label>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="w-full px-3 py-2 ls-input text-sm"
          />
        </div>
        <div>
          <label className="block text-xs text-[#8f8f8f] mb-1">Note</label>
          <input
            type="text"
            required
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Lunch or utility bill"
            className="w-full px-3 py-2 ls-input text-sm"
          />
        </div>
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg ls-btn-accent text-sm font-semibold"
        >
          <Plus className="w-4 h-4" />
          Add
        </button>
        <label className="sm:col-span-2 lg:col-span-7 flex items-center gap-2 text-xs text-[#5d5d5d] dark:text-[#afafaf]">
          <input type="checkbox" checked={recurring} onChange={(e) => setRecurring(e.target.checked)} className="accent-[#3a843f]" />
          Mark as recurring monthly transaction
        </label>
      </form>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[220px] max-w-sm">
          <Search className="w-4 h-4 text-[#8f8f8f] absolute left-3 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search description, category, or wallet..."
            className="w-full pl-9 pr-3 py-2 ls-card ls-input text-sm"
          />
        </div>
        <div className="flex items-center gap-1 p-1 rounded-lg bg-[#f3f3f3] dark:bg-[#1b1b1b] border border-black/8 dark:border-white/10">
          {['all', 'Cash', 'Bank', 'Easypaisa', 'JazzCash'].map((w) => (
            <button
              key={w}
              onClick={() => setWalletFilter(w)}
              className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${
                walletFilter === w ? 'bg-white dark:bg-[#303030] shadow-xs text-[#0d0d0d] dark:text-white' : 'text-[#5d5d5d] dark:text-[#afafaf]'
              }`}
            >
              {w === 'all' ? 'All Wallets' : w}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="ls-card overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="border-b border-black/8 dark:border-white/10 text-xs text-[#8f8f8f]">
            <tr>
              <th className="py-3 px-4">Date</th>
              <th className="py-3 px-4">Description</th>
              <th className="py-3 px-4">Category</th>
              <th className="py-3 px-4">Wallet</th>
              <th className="py-3 px-4 text-right">Amount</th>
              <th className="py-3 px-4 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-black/6 dark:divide-white/8">
            {filtered.map((tx) => (
              <tr key={tx.id} className="hover:bg-[#f3f3f3]/60 dark:hover:bg-[#262626]/60">
                <td className="py-3 px-4 font-mono text-xs tabular-nums text-[#8f8f8f]">{tx.date}</td>
                <td className="py-3 px-4 font-medium">{tx.description}</td>
                <td className="py-3 px-4 text-[#5d5d5d] dark:text-[#cdcdcd]">{tx.category}</td>
                <td className="py-3 px-4 text-[#5d5d5d] dark:text-[#cdcdcd]">{tx.wallet}</td>
                <td className={`py-3 px-4 text-right font-mono tabular-nums font-semibold ${tx.type === 'income' ? 'text-[#3a843f] dark:text-[#53b559]' : ''}`}>
                  {tx.type === 'income' ? '+' : '-'}{formatMoney(tx.amount, state.profile.currency)}
                </td>
                <td className="py-3 px-4 text-right">
                  <button
                    onClick={() => void deleteTransaction(tx.id)}
                    aria-label="Delete transaction"
                    className="p-1.5 text-[#8f8f8f] hover:text-rose-500 rounded"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={6} className="py-10 text-center text-sm text-[#8f8f8f]">
                  No matching transactions found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const BudgetsGoalsPage: React.FC = () => {
  const { state, addBudget, deleteBudget, addGoal, updateGoalProgress } = useLifeSync();
  const [cat, setCat] = useState('');
  const [limit, setLimit] = useState('');
  const [period, setPeriod] = useState<'monthly' | 'yearly'>('monthly');

  const [goalTitle, setGoalTitle] = useState('');
  const [goalKind, setGoalKind] = useState<'savings' | 'debt'>('savings');
  const [goalTarget, setGoalTarget] = useState('');
  const [goalDeadline, setGoalDeadline] = useState(new Date(Date.now() + 60 * 86_400_000).toISOString().slice(0, 10));

  const risks = useMemo(() => analyzeBudgetRisks(state.transactions, state.budgets), [state.transactions, state.budgets]);

  const handleAddBudget = async (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(limit);
    if (!cat.trim() || Number.isNaN(num) || num <= 0) return;
    await addBudget({ category: cat.trim(), limit: num, period });
    setCat('');
    setLimit('');
  };

  const handleAddGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(goalTarget);
    if (!goalTitle.trim() || Number.isNaN(num) || num <= 0) return;
    await addGoal({
      title: goalTitle.trim(),
      kind: goalKind,
      targetAmount: num,
      currentAmount: 0,
      deadline: goalDeadline,
    });
    setGoalTitle('');
    setGoalTarget('');
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold font-display">Budgets, Savings &amp; Debt Tracking</h1>
        <p className="text-sm text-[#5d5d5d] dark:text-[#afafaf]">
          Set monthly or yearly category limits and monitor progress toward savings or debt payoff milestones.
        </p>
      </div>

      {/* Budgets Section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={(e) => void handleAddBudget(e)}
          className="lg:col-span-4 ls-card p-5 space-y-4 h-fit"
        >
          <h2 className="text-base font-semibold font-display">Create Budget Limit</h2>
          <div>
            <label className="block text-xs text-[#8f8f8f] mb-1">Category</label>
            <input
              type="text"
              required
              value={cat}
              onChange={(e) => setCat(e.target.value)}
              placeholder="Food & Mess"
              className="w-full px-3 py-2 ls-input text-sm"
            />
          </div>
          <div>
            <label className="block text-xs text-[#8f8f8f] mb-1">Limit ({state.profile.currency})</label>
            <input
              type="number"
              required
              min={1}
              value={limit}
              onChange={(e) => setLimit(e.target.value)}
              placeholder="20000"
              className="w-full px-3 py-2 ls-input text-sm font-mono"
            />
          </div>
          <div>
            <label className="block text-xs text-[#8f8f8f] mb-1">Period</label>
            <select
              value={period}
              onChange={(e) => setPeriod(e.target.value as 'monthly' | 'yearly')}
              className="w-full px-3 py-2 ls-select text-sm"
            >
              <option value="monthly">Monthly</option>
              <option value="yearly">Yearly</option>
            </select>
          </div>
          <button type="submit" className="w-full py-2.5 rounded-lg ls-btn-primary text-sm font-semibold">
            Save Budget
          </button>
        </form>

        <div className="lg:col-span-8 ls-card p-6 space-y-4">
          <h2 className="text-base font-semibold font-display">Active Budgets &amp; Threshold Alerts</h2>
          {state.budgets.map((b) => {
            const r = risks.find((x) => x.category.toLowerCase() === b.category.toLowerCase());
            const spent = r?.spent ?? 0;
            const pct = Math.min(100, Math.round((spent / Math.max(1, b.limit)) * 100));
            return (
              <div key={b.id} className="pb-4 border-b border-black/8 dark:border-white/10 last:border-none">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-semibold">{b.category} · {b.period}</span>
                  <div className="flex items-center gap-3">
                    <span className="font-mono tabular-nums text-xs">
                      {formatMoney(spent, state.profile.currency)} / {formatMoney(b.limit, state.profile.currency)} ({pct}%)
                    </span>
                    <button onClick={() => void deleteBudget(b.id)} className="text-[#8f8f8f] hover:text-rose-500">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                <div className="mt-2 h-1.5 rounded-full bg-[#f3f3f3] dark:bg-[#303030] overflow-hidden">
                  <div
                    className={`h-full rounded-full ${pct >= 95 ? 'bg-rose-500' : pct >= 80 ? 'bg-amber-500' : 'bg-[#16a34a]'}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
          {state.budgets.length === 0 && <p className="text-sm text-[#8f8f8f]">No budgets configured yet.</p>}
        </div>
      </div>

      {/* Savings & Debt Goals */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={(e) => void handleAddGoal(e)}
          className="lg:col-span-4 ls-card p-5 space-y-4 h-fit"
        >
          <h2 className="text-base font-semibold font-display">Add Savings or Debt Goal</h2>
          <input
            type="text"
            required
            value={goalTitle}
            onChange={(e) => setGoalTitle(e.target.value)}
            placeholder="Goal title"
            className="w-full px-3 py-2 ls-input text-sm"
          />
          <div className="grid grid-cols-2 gap-3">
            <select
              value={goalKind}
              onChange={(e) => setGoalKind(e.target.value as 'savings' | 'debt')}
              className="px-3 py-2 ls-select text-sm"
            >
              <option value="savings">Savings</option>
              <option value="debt">Debt Payoff</option>
            </select>
            <input
              type="number"
              required
              min={1}
              value={goalTarget}
              onChange={(e) => setGoalTarget(e.target.value)}
              placeholder="Target amount"
              className="px-3 py-2 ls-input text-sm font-mono"
            />
          </div>
          <input
            type="date"
            value={goalDeadline}
            onChange={(e) => setGoalDeadline(e.target.value)}
            className="w-full px-3 py-2 ls-input text-sm"
          />
          <button type="submit" className="w-full py-2.5 rounded-lg ls-btn-accent text-sm font-semibold">
            Create Goal
          </button>
        </form>

        <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
          {state.goals.map((g) => {
            const pct = Math.min(100, Math.round((g.currentAmount / Math.max(1, g.targetAmount)) * 100));
            return (
              <div key={g.id} className="ls-card p-5 flex flex-col justify-between">
                <div>
                  <p className="text-xs text-[#8f8f8f]">{g.kind === 'debt' ? 'Debt Payoff' : 'Savings Target'} · Due {g.deadline}</p>
                  <h3 className="mt-1 text-base font-semibold">{g.title}</h3>
                  <p className="mt-3 text-lg font-bold font-mono tabular-nums">
                    {formatMoney(g.currentAmount, state.profile.currency)} / {formatMoney(g.targetAmount, state.profile.currency)}
                  </p>
                  <div className="mt-2 h-1.5 rounded-full bg-[#f3f3f3] dark:bg-[#303030] overflow-hidden">
                    <div className="h-full bg-[#8b5cf6] rounded-full" style={{ width: `${pct}%` }} />
                  </div>
                </div>
                <button
                  onClick={() => void updateGoalProgress(g.id, Math.min(g.targetAmount, g.currentAmount + 2500))}
                  className="mt-4 py-2 px-3 rounded-lg ls-btn-secondary text-xs font-semibold"
                >
                  + Add {formatMoney(2500, state.profile.currency)}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
