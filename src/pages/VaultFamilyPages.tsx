import React, { useMemo, useState } from 'react';
import { CheckCircle2, Download, FileLock2, Plus, Search, ShieldCheck, Trash2, Upload, Users } from 'lucide-react';
import { useLifeSync } from '../context/LifeSyncContext';
import { formatMoney } from '../lib/currency';
import type { FamilyItem, VaultDocument } from '../types/lifesync';

export const DocumentVaultPage: React.FC = () => {
  const { state, addDocument, deleteDocument, firebaseUser } = useLifeSync();
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState<string>('all');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<VaultDocument['category']>('Academic');
  const [expiryDate, setExpiryDate] = useState('');
  const [allowAiScan, setAllowAiScan] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.documents.filter((d) => {
      if (catFilter !== 'all' && d.category !== catFilter) return false;
      if (!q) return true;
      return (
        d.title.toLowerCase().includes(q) ||
        d.fileName.toLowerCase().includes(q) ||
        (d.extractedText || '').toLowerCase().includes(q)
      );
    });
  }, [state.documents, search, catFilter]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setStatusMsg('');
    try {
      let extractedText = '';
      let aiSummary = '';
      let detectedExpiry = expiryDate;

      if (allowAiScan) {
        if (!state.profile.aiConsent) {
          throw new Error('Enable global AI Data Processing consent in Settings before scanning private documents.');
        }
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
            mimeType: file.type || 'text/plain',
            fileName: file.name,
            mode: 'document',
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Document OCR failed');
        extractedText = String(data.extractedText || '').slice(0, 8000);
        aiSummary = String(data.summary || '').slice(0, 2000);
        if (!detectedExpiry && data.expiryDate) detectedExpiry = data.expiryDate;
      }

      await addDocument({
        title: title.trim() || file.name,
        category,
        fileName: file.name,
        mimeType: file.type || 'application/octet-stream',
        sizeBytes: file.size,
        expiryDate: detectedExpiry,
        extractedText,
        aiSummary: aiSummary || 'Stored locally/privately without AI scan.',
      });
      setTitle('');
      setExpiryDate('');
      setStatusMsg(`Document "${file.name}" saved securely to your private vault.`);
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Unable to save document.');
    } finally {
      setUploading(false);
    }
  };

  const downloadSummary = (d: VaultDocument) => {
    const content = [
      `Title: ${d.title}`,
      `Category: ${d.category}`,
      `File: ${d.fileName}`,
      `Expiry Date: ${d.expiryDate || 'None'}`,
      '',
      'AI Summary:',
      d.aiSummary || 'N/A',
      '',
      'Extracted Text:',
      d.extractedText || 'N/A',
    ].join('\n');
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${d.fileName}.summary.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold font-display">Secure Personal Document Vault</h1>
        <p className="text-sm text-[#5d5d5d] dark:text-[#afafaf]">
          Private per-user storage for academic records, certificates, CVs, bills, and receipts. AI OCR runs only when explicitly authorized.
        </p>
      </div>

      {/* Upload Box */}
      <div className="ls-card p-5 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Document title (e.g. HEC Degree Attestation)"
            className="px-3 py-2 ls-input text-sm"
          />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as VaultDocument['category'])}
            className="px-3 py-2 ls-select text-sm"
          >
            <option value="Academic">Academic</option>
            <option value="Certificate">Certificate</option>
            <option value="CV/Resume">CV/Resume</option>
            <option value="Receipt">Receipt</option>
            <option value="Bill">Bill</option>
            <option value="Personal">Personal</option>
          </select>
          <input
            type="date"
            value={expiryDate}
            onChange={(e) => setExpiryDate(e.target.value)}
            aria-label="Optional expiry date"
            className="px-3 py-2 ls-input text-sm"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-black/8 dark:border-white/10">
          <label className="flex items-center gap-2 text-xs text-[#5d5d5d] dark:text-[#cdcdcd] cursor-pointer">
            <input
              type="checkbox"
              checked={allowAiScan}
              onChange={(e) => setAllowAiScan(e.target.checked)}
              className="accent-[#3a843f]"
            />
            <span>I grant explicit permission to send this document for Gemini OCR &amp; AI summarization</span>
          </label>

          <label className="cursor-pointer inline-flex items-center gap-2 px-4 py-2 rounded-lg ls-btn-primary text-xs font-semibold">
            <Upload className="w-4 h-4" />
            {uploading ? 'Processing Document...' : 'Upload Document'}
            <input type="file" accept=".pdf,.txt,.png,.jpg,.jpeg,.webp" className="hidden" onChange={(e) => void handleFileUpload(e)} />
          </label>
        </div>

        {statusMsg && <p className="text-xs text-[#3a843f] dark:text-[#53b559]">{statusMsg}</p>}
      </div>

      {/* Search & Category Filter */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[220px] max-w-sm">
          <Search className="w-4 h-4 text-[#8f8f8f] absolute left-3 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search titles or extracted OCR text..."
            className="w-full pl-9 pr-3 py-2 ls-card ls-input text-sm"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {['all', 'Academic', 'Certificate', 'CV/Resume', 'Receipt', 'Bill', 'Personal'].map((c) => (
            <button
              key={c}
              onClick={() => setCatFilter(c)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium ${
                catFilter === c ? 'ls-btn-primary' : 'ls-card'
              }`}
            >
              {c === 'all' ? 'All' : c}
            </button>
          ))}
        </div>
      </div>

      {/* Documents List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filtered.map((doc) => (
          <div key={doc.id} className="ls-card p-5 space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-2.5 min-w-0">
                <FileLock2 className="w-5 h-5 text-[#8b5cf6] shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <h3 className="text-sm font-semibold truncate">{doc.title}</h3>
                  <p className="text-xs text-[#8f8f8f]">
                    {doc.category} · {doc.fileName} · {(doc.sizeBytes / 1024).toFixed(1)} KB
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  onClick={() => downloadSummary(doc)}
                  aria-label="Download summary"
                  className="p-1.5 text-[#8f8f8f] hover:text-[#3a843f] dark:hover:text-[#53b559]"
                >
                  <Download className="w-4 h-4" />
                </button>
                <button
                  onClick={() => void deleteDocument(doc.id)}
                  aria-label="Delete document"
                  className="p-1.5 text-[#8f8f8f] hover:text-rose-500"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>

            {doc.expiryDate && (
              <p className="text-xs font-medium text-amber-600 dark:text-amber-400">
                Expiry Reminder: {doc.expiryDate}
              </p>
            )}
            {doc.aiSummary && (
              <p className="text-xs text-[#5d5d5d] dark:text-[#cdcdcd] leading-relaxed">
                {doc.aiSummary}
              </p>
            )}
          </div>
        ))}
        {filtered.length === 0 && (
          <p className="col-span-full py-10 text-center text-sm text-[#8f8f8f]">
            No documents match your filter.
          </p>
        )}
      </div>
    </div>
  );
};

export const FamilyWorkspacePage: React.FC = () => {
  const { state, createFamilyWorkspace, addFamilyItem, toggleFamilyItem } = useLifeSync();
  const [wsName, setWsName] = useState('Home Household');
  const [wsBudget, setWsBudget] = useState('45000');

  const [itemTitle, setItemTitle] = useState('');
  const [itemKind, setItemKind] = useState<FamilyItem['kind']>('shopping');
  const [itemAmount, setItemAmount] = useState('');

  if (!state.family) {
    return (
      <div className="max-w-lg mx-auto ls-card p-8 space-y-5">
        <div className="flex items-center gap-2.5">
          <Users className="w-6 h-6 text-[#8b5cf6]" />
          <h1 className="text-xl font-bold font-display">Create Shared Family Space</h1>
        </div>
        <p className="text-sm text-[#5d5d5d] dark:text-[#afafaf]">
          Your private transactions, documents, and grades remain isolated. Only items you add inside this workspace are shared with family members.
        </p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void createFamilyWorkspace(wsName, Number(wsBudget) || 40000);
          }}
          className="space-y-4"
        >
          <input
            type="text"
            required
            value={wsName}
            onChange={(e) => setWsName(e.target.value)}
            placeholder="Household name"
            className="w-full px-3.5 py-2.5 ls-input text-sm"
          />
          <input
            type="number"
            required
            value={wsBudget}
            onChange={(e) => setWsBudget(e.target.value)}
            placeholder="Shared monthly budget"
            className="w-full px-3.5 py-2.5 ls-input text-sm font-mono"
          />
          <button type="submit" className="w-full py-2.5 rounded-lg ls-btn-primary text-sm font-semibold">
            Initialize Family Space
          </button>
        </form>
      </div>
    );
  }

  const sharedSpend = state.family.items
    .filter((i) => i.kind === 'expense' || i.kind === 'bill' || i.kind === 'shopping')
    .reduce((s, i) => s + (i.amount || 0), 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold font-display">{state.family.name}</h1>
          <p className="text-sm text-[#5d5d5d] dark:text-[#afafaf]">
            Role-based shared household coordination · Private records stay strictly private.
          </p>
        </div>
        <div className="ls-card px-4 py-2.5 text-right">
          <p className="text-[11px] text-[#8f8f8f]">Shared Household Spend</p>
          <p className="text-base font-bold font-mono tabular-nums">
            {formatMoney(sharedSpend, state.profile.currency)} / {formatMoney(state.family.monthlySharedBudget, state.profile.currency)}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-4 ls-card p-5 space-y-4">
          <h2 className="text-base font-semibold font-display">Members &amp; Access</h2>
          <div className="space-y-2.5">
            {state.family.members.map((m) => (
              <div key={m.uid} className="ls-tile flex items-center justify-between text-xs p-2.5">
                <span className="font-medium">{m.displayName}</span>
                <span className="font-mono text-[#8b5cf6]">{m.role}</span>
              </div>
            ))}
          </div>
          <div className="pt-3 border-t border-black/8 dark:border-white/10 flex items-start gap-2 text-xs text-[#8f8f8f]">
            <ShieldCheck className="w-4 h-4 text-[#3a843f] dark:text-[#53b559] shrink-0 mt-0.5" />
            <span>Only items created in this family workspace are accessible to listed members.</span>
          </div>
        </div>

        <div className="lg:col-span-8 ls-card p-5 space-y-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!itemTitle.trim()) return;
              void addFamilyItem({
                kind: itemKind,
                title: itemTitle.trim(),
                amount: itemAmount ? Number(itemAmount) : undefined,
                completed: false,
              });
              setItemTitle('');
              setItemAmount('');
            }}
            className="grid grid-cols-1 sm:grid-cols-5 gap-2.5"
          >
            <input
              type="text"
              required
              value={itemTitle}
              onChange={(e) => setItemTitle(e.target.value)}
              placeholder="Shared grocery, bill, or chore..."
              className="sm:col-span-2 px-3 py-2 ls-input text-sm"
            />
            <select
              value={itemKind}
              onChange={(e) => setItemKind(e.target.value as FamilyItem['kind'])}
              className="px-2.5 py-2 ls-select text-sm"
            >
              <option value="shopping">Shopping</option>
              <option value="bill">Bill</option>
              <option value="expense">Expense</option>
              <option value="task">Household Task</option>
            </select>
            <input
              type="number"
              value={itemAmount}
              onChange={(e) => setItemAmount(e.target.value)}
              placeholder="Amount (opt)"
              className="px-3 py-2 ls-input text-sm font-mono"
            />
            <button type="submit" className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-lg ls-btn-primary text-sm font-semibold">
              <Plus className="w-4 h-4" />
              Share
            </button>
          </form>

          <div className="divide-y divide-black/8 dark:divide-white/10">
            {state.family.items.map((item) => (
              <button
                key={item.id}
                onClick={() => void toggleFamilyItem(item.id)}
                className="w-full py-3 flex items-center justify-between gap-3 text-left"
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <CheckCircle2 className={`w-4 h-4 shrink-0 ${item.completed ? 'text-[#3a843f] dark:text-[#53b559]' : 'text-[#8f8f8f]'}`} />
                  <span className={`text-sm truncate ${item.completed ? 'line-through text-[#8f8f8f]' : 'font-medium'}`}>
                    {item.title}
                  </span>
                  <span className="text-xs text-[#8f8f8f]">· {item.kind}</span>
                </span>
                {item.amount !== undefined && (
                  <span className="text-xs font-mono tabular-nums font-semibold">
                    {formatMoney(item.amount, state.profile.currency)}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
