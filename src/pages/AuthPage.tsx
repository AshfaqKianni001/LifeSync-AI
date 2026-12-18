import React, { useState } from 'react';
import { ArrowLeft, Play, ShieldCheck } from 'lucide-react';
import { BrandMark } from '../components/BrandMark';
import { useLifeSync } from '../context/LifeSyncContext';

export const AuthPage: React.FC = () => {
  const { setRoute, signInWithGoogle, enterDemoMode } = useLifeSync();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const handleGoogleSignIn = async () => {
    setBusy(true);
    setError('');
    try {
      await signInWithGoogle();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to complete Google sign-in.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#fcfcfc] dark:bg-[#000000] text-[#0d0d0d] dark:text-[#ededed] flex flex-col justify-center items-center p-6">
      <div className="w-full max-w-md ls-card p-8">
        <button
          onClick={() => setRoute('landing')}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5d5d5d] dark:text-[#afafaf] hover:text-[#0d0d0d] dark:hover:text-white"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to overview
        </button>

        <div className="mt-6 flex items-center gap-3">
          <BrandMark size={32} />
          <div>
            <h1 className="text-xl font-bold font-display">Sign in to LifeSync AI</h1>
            <p className="text-xs text-[#5d5d5d] dark:text-[#afafaf]">Encrypted personal cloud workspace</p>
          </div>
        </div>

        {error && (
          <div className="mt-5 rounded-lg border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 p-3 text-xs text-rose-700 dark:text-rose-300">
            {error}
          </div>
        )}

        <div className="mt-7 space-y-3">
          <button
            onClick={handleGoogleSignIn}
            disabled={busy}
            className="w-full py-3 px-4 rounded-lg ls-btn-primary text-sm font-semibold disabled:opacity-60"
          >
            {busy ? 'Connecting your account...' : 'Continue with Google'}
          </button>

          <div className="relative py-2 flex items-center">
            <div className="flex-grow border-t border-black/10 dark:border-white/12" />
            <span className="mx-3 text-xs text-[#8f8f8f]">or evaluate instantly</span>
            <div className="flex-grow border-t border-black/10 dark:border-white/12" />
          </div>

          <button
            onClick={enterDemoMode}
            className="w-full py-3 px-4 rounded-lg ls-btn-secondary text-sm font-semibold flex items-center justify-center gap-2"
          >
            <Play className="w-4 h-4 text-[#3a843f] dark:text-[#53b559]" />
            Launch Competition Demo Mode
          </button>
        </div>

        <div className="mt-6 pt-5 border-t border-black/10 dark:border-white/12 flex items-start gap-2.5 text-xs text-[#5d5d5d] dark:text-[#afafaf]">
          <ShieldCheck className="w-4 h-4 text-[#3a843f] dark:text-[#53b559] shrink-0 mt-0.5" />
          <p>
            Google sign-in stores your personal records privately in Firestore under your verified user ID. Demo Mode runs on resettable synthetic data.
          </p>
        </div>
      </div>
    </div>
  );
};
