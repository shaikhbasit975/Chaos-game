import { useEffect, useRef } from 'react';
import { Capacitor } from '@capacitor/core';
import { App } from '@capacitor/app';

/** Routes the Android back button and the browser back gesture to the app instead of leaving it. */
export function useBackButton(active: boolean, onBack: () => void) {
  const handler = useRef(onBack);
  handler.current = onBack;

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    const sub = App.addListener('backButton', () => {
      if (active) handler.current();
      else void App.exitApp();
    });
    return () => void sub.then((s) => s.remove());
  }, [active]);

  useEffect(() => {
    if (Capacitor.isNativePlatform() || !active) return;
    const guard = () => {
      if (!window.history.state?.guard) window.history.pushState({ guard: true }, '');
    };
    const pop = () => {
      guard();
      handler.current();
    };
    guard();
    window.addEventListener('popstate', pop);
    return () => window.removeEventListener('popstate', pop);
  }, [active]);
}
