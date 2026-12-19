import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { formatMoney } from './currency';
import type { ExpenseForecast, ProductivityBreakdown } from './predictions';
import type { LifeSyncState } from '../types/lifesync';

function safeText(value: unknown, fallback = '—'): string {
  if (value === null || value === undefined) return fallback;
  const text = String(value)
    .replace(/[^\x20-\x7E\u00A0-\u00FF]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  return text || fallback;
}

function getLastTableY(doc: jsPDF, fallback: number): number {
  const withTable = doc as jsPDF & { lastAutoTable?: { finalY?: number } };
  return withTable.lastAutoTable?.finalY ?? fallback;
}

export function exportAnalyticsPdf(
  state: LifeSyncState,
  productivity: ProductivityBreakdown,
  forecast: ExpenseForecast
): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 40;
  const contentWidth = pageWidth - marginX * 2;
  const currency = state.profile.currency;
  const todayStr = new Date().toISOString().slice(0, 10);
  const generatedAt = new Date().toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });

  // Brand colors aligned with LifeSync AI
  const emerald: [number, number, number] = [58, 132, 63];
  const violet: [number, number, number] = [139, 92, 246];
  const charcoal: [number, number, number] = [18, 18, 18];
  const slate: [number, number, number] = [93, 93, 93];
  const borderGray: [number, number, number] = [226, 228, 232];
  const cardBg: [number, number, number] = [248, 249, 250];

  const ensureSpace = (neededHeight: number, currentY: number): number => {
    if (currentY + neededHeight > pageHeight - 54) {
      doc.addPage();
      return 48;
    }
    return currentY;
  };

  const drawSectionHeading = (title: string, yPos: number): number => {
    const nextY = ensureSpace(46, yPos);
    doc.setFillColor(...emerald);
    doc.rect(marginX, nextY - 10, 4, 14, 'F');
    doc.setTextColor(...charcoal);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12.5);
    doc.text(title, marginX + 10, nextY + 1);
    return nextY + 12;
  };

  const renderTable = (
    yPos: number,
    head: string[],
    rows: (string | number)[][],
    emptyLabel: string,
    columnStyles?: Record<number, { cellWidth?: number; halign?: 'left' | 'right' | 'center' }>
  ): number => {
    const body = rows.length > 0 ? rows : [[emptyLabel, ...new Array(Math.max(0, head.length - 1)).fill('')]];
    autoTable(doc, {
      startY: yPos,
      margin: { left: marginX, right: marginX, bottom: 52 },
      head: [head],
      body,
      theme: 'grid',
      styles: {
        font: 'helvetica',
        fontSize: 8.5,
        textColor: [30, 30, 30],
        lineColor: borderGray,
        lineWidth: 0.5,
        cellPadding: { top: 5, right: 6, bottom: 5, left: 6 },
        overflow: 'linebreak',
      },
      headStyles: {
        fillColor: charcoal,
        textColor: [255, 255, 255],
        fontStyle: 'bold',
        fontSize: 8.5,
      },
      alternateRowStyles: {
        fillColor: [250, 251, 252],
      },
      columnStyles,
    });
    return getLastTableY(doc, yPos) + 22;
  };

  // --- Header Banner ---
  doc.setFillColor(...charcoal);
  doc.rect(0, 0, pageWidth, 108, 'F');
  doc.setFillColor(...emerald);
  doc.rect(0, 104, pageWidth, 4, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.text('LifeSync AI', marginX, 42);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(195, 200, 205);
  doc.text('Cross-Domain Analytics & Full Personal OS Report', marginX, 60);

  const metaLeft = `${safeText(state.profile.displayName, 'LifeSync User')}  |  ${safeText(state.profile.email, '')}`;
  const metaRight = `Generated: ${generatedAt}`;
  doc.setFontSize(8.5);
  doc.setTextColor(165, 172, 178);
  doc.text(metaLeft, marginX, 82);
  doc.text(metaRight, pageWidth - marginX, 82, { align: 'right' });

  const subMeta = [
    state.profile.university ? `Institution: ${safeText(state.profile.university)}` : null,
    state.profile.semester ? `Program: ${safeText(state.profile.semester)}` : null,
    `Currency: ${currency}`,
    `City: ${safeText(state.profile.city)}`,
  ]
    .filter(Boolean)
    .join('   ·   ');
  doc.text(subMeta, marginX, 95);

  // --- Executive KPI Cards ---
  let y = 132;
  const cardGap = 10;
  const cardWidth = (contentWidth - cardGap * 2) / 3;
  const cardHeight = 72;

  const totalWallets = state.wallets.reduce((sum, w) => sum + w.balance, 0);
  const kpiCards: {
    label: string;
    value: string;
    sub: string;
    color: [number, number, number];
  }[] = [
    {
      label: 'Transparent Productivity Score',
      value: `${productivity.score}%`,
      sub: '40% Tasks + 35% Habits + 25% Academic',
      color: violet,
    },
    {
      label: 'Projected Month-End Expense',
      value: formatMoney(forecast.projectedTotal, currency),
      sub: forecast.confidenceLabel,
      color: charcoal,
    },
    {
      label: 'Events Processed',
      value: String(state.pipelineEvents.length),
      sub: `Across ${state.agentRuns.length} AI orchestrations`,
      color: emerald,
    },
  ];

  kpiCards.forEach((card, idx) => {
    const x = marginX + idx * (cardWidth + cardGap);
    doc.setFillColor(...cardBg);
    doc.setDrawColor(...borderGray);
    doc.setLineWidth(0.75);
    doc.roundedRect(x, y, cardWidth, cardHeight, 6, 6, 'FD');

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...slate);
    doc.text(card.label, x + 12, y + 19);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(17);
    doc.setTextColor(...card.color);
    doc.text(safeText(card.value), x + 12, y + 43);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.3);
    doc.setTextColor(...slate);
    doc.text(safeText(card.sub), x + 12, y + 60, { maxWidth: cardWidth - 22 });
  });

  y += cardHeight + 22;

  // --- Performance Breakdown Vector Bar Chart ---
  y = drawSectionHeading('Performance Breakdown (%)', y);
  const chartBoxH = 128;
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(...borderGray);
  doc.roundedRect(marginX, y, contentWidth, chartBoxH, 6, 6, 'FD');

  const chartMetrics = [
    { label: 'Tasks Done %', value: productivity.taskCompletionRate, color: emerald },
    { label: 'Habits %', value: productivity.habitConsistencyRate, color: emerald },
    { label: 'Academic %', value: productivity.onTimeAssignmentRate, color: emerald },
    { label: 'Productivity', value: productivity.score, color: violet },
  ];

  const plotLeft = marginX + 42;
  const plotRight = pageWidth - marginX - 24;
  const plotTop = y + 18;
  const plotBottom = y + chartBoxH - 28;
  const plotH = plotBottom - plotTop;
  const plotW = plotRight - plotLeft;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  [0, 25, 50, 75, 100].forEach((tick) => {
    const ty = plotBottom - (tick / 100) * plotH;
    doc.setDrawColor(235, 237, 240);
    doc.line(plotLeft, ty, plotRight, ty);
    doc.setTextColor(...slate);
    doc.text(`${tick}`, plotLeft - 8, ty + 2.5, { align: 'right' });
  });

  const slotW = plotW / chartMetrics.length;
  const barW = Math.min(54, slotW * 0.52);

  chartMetrics.forEach((m, idx) => {
    const clamped = Math.max(0, Math.min(100, m.value));
    const bh = (clamped / 100) * plotH;
    const bx = plotLeft + idx * slotW + (slotW - barW) / 2;
    const by = plotBottom - bh;

    doc.setFillColor(...m.color);
    if (bh > 0) {
      doc.roundedRect(bx, by, barW, bh, 3, 3, 'F');
    }

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(...charcoal);
    doc.text(`${clamped}%`, bx + barW / 2, Math.max(plotTop + 8, by - 4), { align: 'center' });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...slate);
    doc.text(m.label, bx + barW / 2, plotBottom + 14, { align: 'center' });
  });

  y += chartBoxH + 20;

  // --- Financial Summary Snapshot ---
  const totalIncome = state.transactions
    .filter((t) => t.type === 'income')
    .reduce((sum, t) => sum + t.amount, 0);
  const totalExpenses = state.transactions
    .filter((t) => t.type === 'expense')
    .reduce((sum, t) => sum + t.amount, 0);

  y = drawSectionHeading('Financial Snapshot & Wallets', y);
  y = renderTable(
    y,
    ['Metric', 'Value'],
    [
      ['Combined Wallet Balance', formatMoney(totalWallets, currency)],
      ['Total Recorded Income', formatMoney(totalIncome, currency)],
      ['Total Recorded Expenses', formatMoney(totalExpenses, currency)],
      ['Net Cash Flow', formatMoney(totalIncome - totalExpenses, currency)],
      ['Confirmed Spend (Current Month)', formatMoney(forecast.confirmedSpent, currency)],
      ['Projected Month-End Range', `${formatMoney(forecast.lowEstimate, currency)} - ${formatMoney(forecast.highEstimate, currency)}`],
    ],
    'No financial metrics recorded yet.',
    { 1: { halign: 'right' } }
  );

  y = drawSectionHeading('Wallets', y);
  y = renderTable(
    y,
    ['Wallet Name', 'Provider', 'Balance'],
    state.wallets.map((w) => [safeText(w.name), safeText(w.provider), formatMoney(w.balance, currency)]),
    'No wallets configured.',
    { 2: { halign: 'right' } }
  );

  y = drawSectionHeading('Budgets & Financial Goals', y);
  y = renderTable(
    y,
    ['Category / Goal', 'Type', 'Progress / Limit', 'Deadline'],
    [
      ...state.budgets.map((b) => [safeText(b.category), `Budget (${b.period})`, formatMoney(b.limit, currency), '—']),
      ...state.goals.map((g) => [
        safeText(g.title),
        g.kind === 'savings' ? 'Savings Goal' : 'Debt Goal',
        `${formatMoney(g.currentAmount, currency)} / ${formatMoney(g.targetAmount, currency)}`,
        safeText(g.deadline),
      ]),
    ],
    'No budgets or financial goals recorded.',
    { 2: { halign: 'right' } }
  );

  y = drawSectionHeading(`Transactions (${state.transactions.length})`, y);
  y = renderTable(
    y,
    ['Date', 'Type', 'Category', 'Wallet', 'Description', 'Amount'],
    state.transactions.map((t) => [
      safeText(t.date),
      t.type.toUpperCase(),
      safeText(t.category),
      safeText(t.wallet),
      safeText(t.description),
      formatMoney(t.amount, currency),
    ]),
    'No transactions recorded.',
    { 5: { halign: 'right' } }
  );

  // --- Academic Records ---
  y = drawSectionHeading(`Courses & Attendance (${state.courses.length})`, y);
  y = renderTable(
    y,
    ['Code', 'Course Title', 'Credits', 'GPA Pts', 'Attendance', 'Syllabus'],
    state.courses.map((c) => {
      const pct = c.totalClasses > 0 ? Math.round((c.attendedClasses / c.totalClasses) * 100) : 0;
      return [
        safeText(c.code),
        safeText(c.title),
        String(c.credits),
        c.gradePoints.toFixed(2),
        `${c.attendedClasses}/${c.totalClasses} (${pct}%)`,
        `${c.syllabusProgress}%`,
      ];
    }),
    'No courses recorded.',
    { 2: { halign: 'center' }, 3: { halign: 'center' }, 4: { halign: 'center' }, 5: { halign: 'center' } }
  );

  y = drawSectionHeading(`Assignments & Exams (${state.assignments.length})`, y);
  y = renderTable(
    y,
    ['Course', 'Title', 'Type', 'Due Date', 'Priority', 'Status'],
    state.assignments.map((a) => [
      safeText(a.courseCode),
      safeText(a.title),
      safeText(a.kind),
      safeText(a.dueDate),
      safeText(a.priority),
      safeText(a.status.replace('_', ' ')),
    ]),
    'No assignments or exams recorded.'
  );

  // --- Productivity & Calendar ---
  y = drawSectionHeading(`Tasks (${state.tasks.length})`, y);
  y = renderTable(
    y,
    ['Title', 'Category', 'Priority', 'Due Date', 'Status'],
    state.tasks.map((t) => [
      safeText(t.title),
      safeText(t.category),
      safeText(t.priority),
      safeText(t.dueDate),
      safeText(t.status.replace('_', ' ')),
    ]),
    'No tasks recorded.'
  );

  y = drawSectionHeading(`Habits & Streaks (${state.habits.length})`, y);
  y = renderTable(
    y,
    ['Habit', 'Streak (Days)', 'Target / Week', 'Done Today'],
    state.habits.map((h) => [
      safeText(h.title),
      String(h.streak),
      String(h.targetDaysPerWeek),
      h.completedToday ? 'Yes' : 'No',
    ]),
    'No habits recorded.',
    { 1: { halign: 'center' }, 2: { halign: 'center' }, 3: { halign: 'center' } }
  );

  y = drawSectionHeading(`Calendar Events (${state.calendarEvents.length})`, y);
  y = renderTable(
    y,
    ['Date', 'Time', 'Title', 'Domain', 'Amount', 'Status'],
    state.calendarEvents.map((ev) => [
      safeText(ev.date),
      safeText(ev.time),
      safeText(ev.title),
      safeText(ev.domain),
      ev.amount ? formatMoney(ev.amount, currency) : '—',
      ev.completed ? 'Done' : 'Upcoming',
    ]),
    'No calendar events recorded.',
    { 4: { halign: 'right' } }
  );

  // --- Wellness & Islamic Lifestyle ---
  if (state.profile.wellnessModuleEnabled || state.wellnessLogs.length > 0) {
    y = drawSectionHeading(`Wellness Logs (${state.wellnessLogs.length})`, y);
    y = renderTable(
      y,
      ['Date', 'Sleep (hrs)', 'Water (glasses)', 'Exercise (min)', 'Mood', 'Note'],
      state.wellnessLogs.map((w) => [
        safeText(w.date),
        w.sleepHours.toFixed(1),
        String(w.waterGlasses),
        String(w.exerciseMinutes),
        safeText(w.mood),
        safeText(w.note),
      ]),
      'No wellness logs recorded.'
    );
  }

  if (state.profile.islamicModuleEnabled || state.islamicLogs.length > 0) {
    y = drawSectionHeading(`Islamic Lifestyle Logs (${state.islamicLogs.length})`, y);
    y = renderTable(
      y,
      ['Date', 'Prayers Done', 'Quran Pages', 'Tasbeeh', 'Charity', 'Reflection'],
      state.islamicLogs.map((il) => {
        const doneCount = [il.fajr, il.dhuhr, il.asr, il.maghrib, il.isha].filter(Boolean).length;
        return [
          safeText(il.date),
          `${doneCount}/5`,
          String(il.quranPages),
          String(il.tasbeehCount),
          il.charityAmount ? formatMoney(il.charityAmount, currency) : '—',
          safeText(il.reflection),
        ];
      }),
      'No Islamic lifestyle logs recorded.'
    );
  }

  // --- Vault, Family & AI Orchestrations ---
  y = drawSectionHeading(`Document Vault (${state.documents.length})`, y);
  y = renderTable(
    y,
    ['Title', 'Category', 'File Name', 'Expiry', 'Summary'],
    state.documents.map((d) => [
      safeText(d.title),
      safeText(d.category),
      safeText(d.fileName),
      safeText(d.expiryDate),
      safeText(d.aiSummary),
    ]),
    'No documents stored.'
  );

  if (state.family) {
    y = drawSectionHeading(`Shared Family Space: ${safeText(state.family.name)}`, y);
    y = renderTable(
      y,
      ['Item', 'Type', 'Amount', 'Status'],
      state.family.items.map((item) => [
        safeText(item.title),
        safeText(item.kind),
        item.amount ? formatMoney(item.amount, currency) : '—',
        item.completed ? 'Done' : 'Pending',
      ]),
      'No shared family items recorded.',
      { 2: { halign: 'right' } }
    );
  }

  if (state.agentRuns.length > 0) {
    y = drawSectionHeading(`Recent AI Agent Orchestrations (${state.agentRuns.length})`, y);
    renderTable(
      y,
      ['Agent', 'Prompt', 'Recommendation', 'Latency'],
      state.agentRuns.slice(0, 20).map((run) => [
        safeText(run.agentName),
        safeText(run.prompt),
        safeText(run.recommendation),
        `${run.latencyMs} ms`,
      ]),
      'No AI orchestrations recorded.',
      { 3: { halign: 'right' } }
    );
  }

  // --- Page Footers ---
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i += 1) {
    doc.setPage(i);
    doc.setDrawColor(...borderGray);
    doc.setLineWidth(0.5);
    doc.line(marginX, pageHeight - 36, pageWidth - marginX, pageHeight - 36);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...slate);
    doc.text('LifeSync AI — One platform. Your entire life.', marginX, pageHeight - 22);
    doc.text(`Page ${i} of ${totalPages}`, pageWidth - marginX, pageHeight - 22, { align: 'right' });
  }

  doc.save(`lifesync-report-${todayStr}.pdf`);
}
