import type { CurrencyCode, Transaction } from '../types/lifesync';

// Approximate display conversion rates relative to PKR (clearly informational when switching display currency)
const RATES_FROM_PKR: Record<CurrencyCode, number> = {
  PKR: 1,
  USD: 1 / 278,
  EUR: 1 / 302,
  GBP: 1 / 352,
  AED: 1 / 75.7,
  SAR: 1 / 74.1,
};

export function formatMoney(amountInPkr: number, currency: CurrencyCode = 'PKR', convertFromPkr = false): string {
  const value = convertFromPkr ? amountInPkr * (RATES_FROM_PKR[currency] ?? 1) : amountInPkr;
  const decimals = currency === 'PKR' ? 0 : 2;
  const formatted = new Intl.NumberFormat('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(Math.round(value * 100) / 100);
  return `${currency} ${formatted}`;
}

export function transactionsToCsv(transactions: Transaction[]): string {
  const header = ['date', 'type', 'category', 'wallet', 'amount', 'description', 'recurring'];
  const escape = (val: string) => `"${val.replace(/"/g, '""')}"`;
  const rows = transactions.map((t) =>
    [t.date, t.type, escape(t.category), t.wallet, String(t.amount), escape(t.description), String(Boolean(t.recurring))].join(',')
  );
  return [header.join(','), ...rows].join('\n');
}

export function parseTransactionsCsv(csvText: string, ownerId: string): Omit<Transaction, 'id'>[] {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return [];

  const results: Omit<Transaction, 'id'>[] = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i].match(/(".*?"|[^",\s]+)(?=\s*,|\s*$)/g) ?? lines[i].split(',');
    const clean = (idx: number) => (cols[idx] ?? '').replace(/^"|"$/g, '').replace(/""/g, '"').trim();
    const date = clean(0) || new Date().toISOString().slice(0, 10);
    const type = clean(1).toLowerCase() === 'income' ? 'income' : 'expense';
    const category = clean(2) || 'General';
    const rawWallet = clean(3);
    const wallet =
      rawWallet === 'Bank' || rawWallet === 'Easypaisa' || rawWallet === 'JazzCash' || rawWallet === 'Cash'
        ? rawWallet
        : 'Cash';
    const amount = Number(clean(4));
    const description = clean(5) || 'Imported transaction';
    const recurring = clean(6).toLowerCase() === 'true';

    if (!Number.isNaN(amount) && amount > 0) {
      results.push({ ownerId, date, type, category, wallet, amount, description, recurring });
    }
  }
  return results;
}
