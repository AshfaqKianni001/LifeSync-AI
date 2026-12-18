import React, { useMemo, useState } from 'react';
import { BookOpen, BrainCircuit, CheckCircle2, Clock, Plus, RotateCw } from 'lucide-react';
import { useLifeSync } from '../context/LifeSyncContext';

interface QuizQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  rationale: string;
}

interface Flashcard {
  front: string;
  back: string;
}

export const EducationWorkspacePage: React.FC = () => {
  const { state, addCourse, updateCourse, addAssignment, updateAssignmentStatus } = useLifeSync();
  const [code, setCode] = useState('');
  const [title, setTitle] = useState('');
  const [credits, setCredits] = useState('3');
  const [schedule, setSchedule] = useState('');

  const [asgCourse, setAsgCourse] = useState(state.courses[0]?.code || 'CS-401');
  const [asgTitle, setAsgTitle] = useState('');
  const [asgKind, setAsgKind] = useState<'assignment' | 'exam' | 'quiz' | 'project'>('assignment');
  const [asgDue, setAsgDue] = useState(new Date(Date.now() + 3 * 86_400_000).toISOString().slice(0, 10));
  const [asgPriority, setAsgPriority] = useState<'low' | 'medium' | 'high'>('high');

  const [gpaScale, setGpaScale] = useState<'4.0' | '4.3'>('4.0');

  const calculatedGpa = useMemo(() => {
    const totalCredits = state.courses.reduce((s, c) => s + c.credits, 0);
    if (totalCredits === 0) return '0.00';
    const maxScale = gpaScale === '4.3' ? 4.3 : 4.0;
    const weighted = state.courses.reduce((s, c) => s + c.credits * Math.min(maxScale, c.gradePoints), 0);
    return (weighted / totalCredits).toFixed(2);
  }, [state.courses, gpaScale]);

  const handleAddCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim() || !title.trim()) return;
    await addCourse({
      code: code.trim().toUpperCase(),
      title: title.trim(),
      credits: Number(credits) || 3,
      gradePoints: 3.7,
      attendedClasses: 1,
      totalClasses: 1,
      syllabusProgress: 10,
      schedule: schedule.trim(),
    });
    setCode('');
    setTitle('');
    setSchedule('');
  };

  const handleAddAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!asgTitle.trim()) return;
    await addAssignment({
      courseCode: asgCourse || 'GEN-101',
      title: asgTitle.trim(),
      kind: asgKind,
      dueDate: asgDue,
      status: 'pending',
      priority: asgPriority,
    });
    setAsgTitle('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold font-display">Education &amp; Student Workspace</h1>
          <p className="text-sm text-[#5d5d5d] dark:text-[#afafaf]">
            {state.profile.university || 'University'} · {state.profile.semester || 'Active Semester'}
          </p>
        </div>

        <div className="ls-card flex items-center gap-4 px-4 py-2.5">
          <div>
            <p className="text-[11px] text-[#8f8f8f]">Projected Semester GPA</p>
            <p className="text-xl font-bold font-mono tabular-nums text-[#8b5cf6]">
              {calculatedGpa} <span className="text-xs font-normal text-[#8f8f8f]">/ {gpaScale}</span>
            </p>
          </div>
          <select
            value={gpaScale}
            onChange={(e) => setGpaScale(e.target.value as '4.0' | '4.3')}
            className="px-2 py-1 ls-select text-xs"
          >
            <option value="4.0">4.0 Scale</option>
            <option value="4.3">4.3 Scale</option>
          </select>
        </div>
      </div>

      {/* Courses Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {state.courses.map((c) => {
          const attPct = c.totalClasses > 0 ? Math.round((c.attendedClasses / c.totalClasses) * 100) : 100;
          return (
            <div key={c.id} className="ls-card p-5 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-mono text-[#8b5cf6]">{c.code} · {c.credits} Cr · {c.schedule || 'Flexible'}</p>
                  <h3 className="mt-1 text-base font-semibold">{c.title}</h3>
                </div>
                <select
                  value={String(c.gradePoints)}
                  onChange={(e) => void updateCourse(c.id, { gradePoints: Number(e.target.value) })}
                  aria-label="Course Grade"
                  className="px-2 py-1 ls-select text-xs font-mono"
                >
                  <option value="4">A (4.0)</option>
                  <option value="3.7">A- (3.7)</option>
                  <option value="3.3">B+ (3.3)</option>
                  <option value="3">B (3.0)</option>
                  <option value="2.7">B- (2.7)</option>
                  <option value="2.3">C+ (2.3)</option>
                  <option value="2">C (2.0)</option>
                </select>
              </div>

              <div className="flex items-center justify-between text-xs">
                <span>
                  Attendance:{' '}
                  <strong className={`font-mono tabular-nums ${attPct < 75 ? 'text-rose-500' : 'text-[#3a843f] dark:text-[#53b559]'}`}>
                    {c.attendedClasses}/{c.totalClasses} ({attPct}%)
                  </strong>
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() =>
                      void updateCourse(c.id, {
                        attendedClasses: c.attendedClasses + 1,
                        totalClasses: c.totalClasses + 1,
                      })
                    }
                    className="px-2 py-1 rounded bg-[#53b559]/15 text-[#2c6732] dark:text-[#53b559] font-medium hover:bg-[#53b559]/25"
                  >
                    + Present
                  </button>
                  <button
                    onClick={() => void updateCourse(c.id, { totalClasses: c.totalClasses + 1 })}
                    className="px-2 py-1 rounded bg-rose-500/10 text-rose-500 font-medium hover:bg-rose-500/20"
                  >
                    + Missed
                  </button>
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-[#8f8f8f]">Syllabus Progress</span>
                  <span className="font-mono tabular-nums">{c.syllabusProgress}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={c.syllabusProgress}
                  onChange={(e) => void updateCourse(c.id, { syllabusProgress: Number(e.target.value) })}
                  className="w-full accent-[#8b5cf6]"
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Add Course + Assignments */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={(e) => void handleAddCourse(e)}
          className="lg:col-span-5 ls-card p-5 space-y-3 h-fit"
        >
          <h2 className="text-base font-semibold font-display">Add Course</h2>
          <div className="grid grid-cols-2 gap-3">
            <input
              type="text"
              required
              placeholder="Code (CS-401)"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              className="px-3 py-2 ls-input text-sm"
            />
            <input
              type="number"
              min={1}
              max={6}
              value={credits}
              onChange={(e) => setCredits(e.target.value)}
              placeholder="Credits"
              className="px-3 py-2 ls-input text-sm font-mono"
            />
          </div>
          <input
            type="text"
            required
            placeholder="Course title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full px-3 py-2 ls-input text-sm"
          />
          <input
            type="text"
            placeholder="Timetable slot (e.g. Mon / Wed 09:00 AM)"
            value={schedule}
            onChange={(e) => setSchedule(e.target.value)}
            className="w-full px-3 py-2 ls-input text-sm"
          />
          <button type="submit" className="w-full py-2.5 rounded-lg ls-btn-primary text-sm font-semibold">
            Add Course
          </button>
        </form>

        <div className="lg:col-span-7 ls-card p-5 space-y-4">
          <h2 className="text-base font-semibold font-display">Assignments &amp; Exams</h2>
          <form onSubmit={(e) => void handleAddAssignment(e)} className="grid grid-cols-1 sm:grid-cols-5 gap-2.5">
            <input
              type="text"
              value={asgCourse}
              onChange={(e) => setAsgCourse(e.target.value)}
              placeholder="Course"
              className="px-3 py-2 ls-input text-xs"
            />
            <input
              type="text"
              required
              value={asgTitle}
              onChange={(e) => setAsgTitle(e.target.value)}
              placeholder="Assignment or exam title"
              className="sm:col-span-2 px-3 py-2 ls-input text-xs"
            />
            <select
              value={asgKind}
              onChange={(e) => setAsgKind(e.target.value as 'assignment' | 'exam' | 'quiz' | 'project')}
              className="px-2 py-2 ls-select text-xs"
            >
              <option value="assignment">Assignment</option>
              <option value="exam">Exam</option>
              <option value="quiz">Quiz</option>
              <option value="project">Project</option>
            </select>
            <div className="flex gap-1.5">
              <input
                type="date"
                value={asgDue}
                onChange={(e) => setAsgDue(e.target.value)}
                className="flex-1 min-w-0 px-2 py-2 ls-input text-xs"
              />
              <button
                type="submit"
                aria-label="Add assignment"
                className="px-3 py-2 rounded-lg ls-btn-accent text-xs font-semibold"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </form>

          <div className="divide-y divide-black/8 dark:divide-white/10">
            {state.assignments.map((a) => (
              <div key={a.id} className="py-3 flex items-center justify-between gap-3 text-sm">
                <div className="min-w-0">
                  <p className={`font-medium truncate ${a.status === 'completed' ? 'line-through text-[#8f8f8f]' : ''}`}>
                    {a.courseCode} · {a.title}
                  </p>
                  <p className="text-xs text-[#8f8f8f]">
                    {a.kind} · Due {a.dueDate} · Priority: {a.priority}
                  </p>
                </div>
                <select
                  value={a.status}
                  onChange={(e) => void updateAssignmentStatus(a.id, e.target.value as 'pending' | 'in_progress' | 'completed')}
                  className="px-2.5 py-1 ls-select text-xs"
                >
                  <option value="pending">Pending</option>
                  <option value="in_progress">In Progress</option>
                  <option value="completed">Completed</option>
                </select>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export const StudyPlannerPage: React.FC = () => {
  const { state, firebaseUser } = useLifeSync();
  const [selectedCourse, setSelectedCourse] = useState(state.courses[0]?.title || 'Distributed Systems');
  const [notesText, setNotesText] = useState(
    'Raft consensus divides time into terms and uses leader election with randomized election timeouts. Log replication guarantees that committed entries are durable across a majority quorum.'
  );
  const [question, setQuestion] = useState('');
  const [mode, setMode] = useState<'explain' | 'quiz' | 'flashcards'>('explain');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [explanation, setExplanation] = useState('');
  const [quiz, setQuiz] = useState<QuizQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [flashcards, setFlashcards] = useState<Flashcard[]>([]);
  const [flippedCard, setFlippedCard] = useState<Record<number, boolean>>({});

  // Study timer
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [running, setRunning] = useState(false);

  React.useEffect(() => {
    if (!running) return;
    const t = setInterval(() => {
      setSecondsLeft((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => clearInterval(t);
  }, [running]);

  const handleUploadNotes = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.type === 'text/plain' || file.name.endsWith('.md') || file.name.endsWith('.txt')) {
      const txt = await file.text();
      setNotesText(txt.slice(0, 10000));
    } else {
      const base64 = await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result).split(',')[1] || '');
        reader.readAsDataURL(file);
      });
      const res = await fetch('/api/ai/ocr', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-lifesync-demo': 'true' },
        body: JSON.stringify({ base64Data: base64, mimeType: file.type || 'application/pdf', fileName: file.name, mode: 'document' }),
      });
      const data = await res.json();
      if (data.extractedText) setNotesText(data.extractedText);
    }
  };

  const runStudyAi = async (requestedMode: 'explain' | 'quiz' | 'flashcards') => {
    if (!state.profile.aiConsent) {
      setError('Please enable AI Data Processing in Settings first.');
      return;
    }
    setMode(requestedMode);
    setBusy(true);
    setError('');
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (firebaseUser) {
        headers.Authorization = `Bearer ${await firebaseUser.getIdToken()}`;
      } else {
        headers['x-lifesync-demo'] = 'true';
      }
      const res = await fetch('/api/ai/study', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          mode: requestedMode,
          courseTitle: selectedCourse,
          materialText: notesText,
          question: question || `Help me master ${selectedCourse} based on these lecture notes.`,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Study AI request failed');
      setExplanation(data.explanation || '');
      setQuiz(Array.isArray(data.quiz) ? data.quiz : []);
      setFlashcards(Array.isArray(data.flashcards) ? data.flashcards : []);
      setAnswers({});
      setFlippedCard({});
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate study session.');
    } finally {
      setBusy(false);
    }
  };

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold font-display">AI Study Planner, Tutor &amp; Flashcards</h1>
          <p className="text-sm text-[#5d5d5d] dark:text-[#afafaf]">
            Upload lecture notes, ask step-by-step questions, and generate practice quizzes or flashcards.
          </p>
        </div>

        {/* Study Timer */}
        <div className="ls-card flex items-center gap-3 px-4 py-2.5">
          <Clock className="w-4 h-4 text-[#8b5cf6]" />
          <span className="font-mono text-lg font-bold tabular-nums">{mins}:{secs}</span>
          <button
            onClick={() => setRunning((r) => !r)}
            className="px-3 py-1 rounded-lg ls-btn-primary text-xs font-semibold"
          >
            {running ? 'Pause' : 'Start'}
          </button>
          <button
            onClick={() => {
              setRunning(false);
              setSecondsLeft(25 * 60);
            }}
            className="px-2 py-1 rounded-lg ls-btn-secondary text-xs"
          >
            Reset
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 ls-card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold font-display">Lecture Material</h2>
            <label className="cursor-pointer text-xs font-semibold text-[#3a843f] dark:text-[#53b559] hover:underline">
              Upload TXT / PDF
              <input type="file" accept=".txt,.md,.pdf,image/*" className="hidden" onChange={(e) => void handleUploadNotes(e)} />
            </label>
          </div>

          <select
            value={selectedCourse}
            onChange={(e) => setSelectedCourse(e.target.value)}
            className="w-full px-3 py-2 ls-select text-sm"
          >
            {state.courses.map((c) => (
              <option key={c.id} value={c.title}>{c.code} · {c.title}</option>
            ))}
            <option value="General Study">General Study</option>
          </select>

          <textarea
            rows={7}
            value={notesText}
            onChange={(e) => setNotesText(e.target.value)}
            placeholder="Paste lecture notes or key concepts here..."
            className="w-full p-3 ls-input text-sm"
          />

          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Ask a specific question (e.g. Explain Raft leader election step-by-step)"
            className="w-full px-3 py-2 ls-input text-sm"
          />

          <div className="grid grid-cols-3 gap-2">
            <button
              onClick={() => void runStudyAi('explain')}
              disabled={busy}
              className="py-2 px-3 rounded-lg ls-btn-primary text-xs font-semibold disabled:opacity-60"
            >
              Explain
            </button>
            <button
              onClick={() => void runStudyAi('quiz')}
              disabled={busy}
              className="py-2 px-3 rounded-lg ls-btn-secondary text-xs font-semibold disabled:opacity-60"
            >
              Practice Quiz
            </button>
            <button
              onClick={() => void runStudyAi('flashcards')}
              disabled={busy}
              className="py-2 px-3 rounded-lg ls-btn-secondary text-xs font-semibold disabled:opacity-60"
            >
              Flashcards
            </button>
          </div>
        </div>

        <div className="lg:col-span-7 ls-card p-6 space-y-5">
          <div className="flex items-center gap-2">
            <BrainCircuit className="w-5 h-5 text-[#8b5cf6]" />
            <h2 className="text-base font-semibold font-display">
              {busy ? 'Generating study session...' : mode === 'quiz' ? 'Practice Quiz' : mode === 'flashcards' ? 'Interactive Flashcards' : 'Step-by-Step Tutor'}
            </h2>
          </div>

          {error && <p className="text-xs text-rose-500">{error}</p>}

          {explanation && (
            <div className="text-sm text-[#0d0d0d] dark:text-[#ededed] leading-relaxed whitespace-pre-wrap">
              {explanation}
            </div>
          )}

          {quiz.length > 0 && (
            <div className="space-y-4">
              {quiz.map((q, idx) => (
                <div key={idx} className="ls-tile p-4 space-y-2.5">
                  <p className="text-sm font-semibold">{idx + 1}. {q.question}</p>
                  <div className="space-y-1.5">
                    {q.options.map((opt, optIdx) => {
                      const picked = answers[idx] === optIdx;
                      const showResult = answers[idx] !== undefined;
                      const correct = optIdx === q.correctIndex;
                      return (
                        <button
                          key={optIdx}
                          onClick={() => setAnswers((p) => ({ ...p, [idx]: optIdx }))}
                          className={`w-full text-left px-3 py-2 rounded-lg text-xs border transition-colors ${
                            showResult
                              ? correct
                                ? 'border-[#3a843f] bg-[#53b559]/15 text-[#2c6732] dark:text-[#83d197]'
                                : picked
                                  ? 'border-rose-500 bg-rose-500/10 text-rose-500'
                                  : 'border-black/10 dark:border-white/10'
                              : 'border-black/10 dark:border-white/10 hover:bg-white dark:hover:bg-[#303030]'
                          }`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                  {answers[idx] !== undefined && (
                    <p className="text-xs text-[#5d5d5d] dark:text-[#cdcdcd] flex items-start gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#3a843f] dark:text-[#53b559] shrink-0 mt-0.5" />
                      {q.rationale}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}

          {flashcards.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {flashcards.map((fc, idx) => {
                const flipped = !!flippedCard[idx];
                return (
                  <button
                    key={idx}
                    onClick={() => setFlippedCard((p) => ({ ...p, [idx]: !p[idx] }))}
                    className="ls-tile p-4 text-left min-h-[120px] flex flex-col justify-between hover:border-[#8b5cf6] transition-colors"
                  >
                    <span className="text-[11px] font-medium text-[#8b5cf6] flex items-center justify-between">
                      <span>{flipped ? 'Answer' : 'Prompt'}</span>
                      <RotateCw className="w-3 h-3" />
                    </span>
                    <span className="text-sm font-medium mt-2">{flipped ? fc.back : fc.front}</span>
                  </button>
                );
              })}
            </div>
          )}

          {!explanation && quiz.length === 0 && flashcards.length === 0 && !busy && (
            <div className="py-12 text-center text-sm text-[#8f8f8f] flex flex-col items-center gap-2">
              <BookOpen className="w-6 h-6 text-[#8f8f8f]" />
              <p>Select Explain, Practice Quiz, or Flashcards to study with the Education Agent.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
