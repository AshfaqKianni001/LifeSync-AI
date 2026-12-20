import { useEffect, useState } from 'react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

// Capture beforeinstallprompt globally on page load so it is never lost
// when firing on the landing/auth pages before AppShell mounts.
let globalDeferredPrompt: BeforeInstallPromptEvent | null = null;
let globalInstalled = false;
let listenersAttached = false;
const subscribers = new Set<() => void>();

function notifySubscribers() {
  subscribers.forEach((fn) => fn());
}

function detectStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (window.navigator as unknown as { standalone?: boolean }).standalone === true
  );
}

function detectIOS(): boolean {
  if (typeof window === 'undefined') return false;
  const ua = window.navigator.userAgent.toLowerCase();
  const isIPhoneIPad = /iphone|ipad|ipod/.test(ua);
  const isIPadOS = window.navigator.platform === 'MacIntel' && window.navigator.maxTouchPoints > 1;
  return isIPhoneIPad || isIPadOS;
}

function detectAndroid(): boolean {
  if (typeof window === 'undefined') return false;
  return /android/i.test(window.navigator.userAgent);
}

export function attachGlobalPWAInstallListeners() {
  if (typeof window === 'undefined' || listenersAttached) return;
  listenersAttached = true;
  globalInstalled = detectStandalone();

  window.addEventListener('beforeinstallprompt', (e: Event) => {
    e.preventDefault();
    globalDeferredPrompt = e as BeforeInstallPromptEvent;
    notifySubscribers();
  });

  window.addEventListener('appinstalled', () => {
    globalInstalled = true;
    globalDeferredPrompt = null;
    notifySubscribers();
  });

  try {
    const mq = window.matchMedia('(display-mode: standalone)');
    const onChange = (ev: MediaQueryListEvent) => {
      if (ev.matches) {
        globalInstalled = true;
        globalDeferredPrompt = null;
        notifySubscribers();
      }
    };
    mq.addEventListener?.('change', onChange);
  } catch {
    // Ignore unsupported matchMedia listeners
  }
}

// Immediately attach listener on module evaluation
attachGlobalPWAInstallListeners();

export function usePWAInstall() {
  const [, forceUpdate] = useState(0);
  const [isIOS] = useState(() => detectIOS());
  const [isAndroid] = useState(() => detectAndroid());

  useEffect(() => {
    attachGlobalPWAInstallListeners();
    const bump = () => forceUpdate((n) => n + 1);
    subscribers.add(bump);
    return () => {
      subscribers.delete(bump);
    };
  }, []);

  const install = async () => {
    if (!globalDeferredPrompt) return false;
    await globalDeferredPrompt.prompt();
    const { outcome } = await globalDeferredPrompt.userChoice;
    if (outcome === 'accepted') {
      globalInstalled = true;
      globalDeferredPrompt = null;
      notifySubscribers();
      return true;
    }
    return false;
  };

  return {
    isInstallable: !!globalDeferredPrompt,
    isInstalled: globalInstalled || detectStandalone(),
    isIOS,
    isAndroid,
    install,
  };
}
