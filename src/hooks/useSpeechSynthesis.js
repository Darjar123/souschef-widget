import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Hook wrapping the Web Speech API SpeechSynthesis.
 * Returns { speak, pause, resume, cancel, speaking, paused, supported }
 */
export default function useSpeechSynthesis({ rate = 0.9, pitch = 1.0, language = 'en-US' } = {}) {
  const [speaking, setSpeaking] = useState(false);
  const [paused, setPaused] = useState(false);
  const [voices, setVoices] = useState([]);

  const supported = typeof window !== 'undefined' && 'speechSynthesis' in window;

  // Load voices — Chrome populates them asynchronously via voiceschanged.
  useEffect(() => {
    if (!supported) return;

    const load = () => setVoices(window.speechSynthesis.getVoices());
    load(); // synchronous in Firefox / Safari
    window.speechSynthesis.addEventListener('voiceschanged', load);
    return () => {
      window.speechSynthesis.removeEventListener('voiceschanged', load);
      window.speechSynthesis.cancel();
    };
  }, [supported]);

  const speak = useCallback(
    (text, { onEnd } = {}) => {
      if (!supported) return;
      window.speechSynthesis.cancel();

      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate  = rate;
      utterance.pitch = pitch;
      utterance.lang  = language;

      // Pick the best matching voice from the already-loaded list.
      const langPrefix = language.split('-')[0];
      const voice =
        voices.find((v) => v.lang === language) ||          // exact match
        voices.find((v) => v.lang.startsWith(langPrefix));  // language prefix
      if (voice) utterance.voice = voice;

      utterance.onstart = () => { setSpeaking(true);  setPaused(false); };
      utterance.onend   = () => { setSpeaking(false); setPaused(false); onEnd?.(); };
      utterance.onerror = (e) => {
        // 'interrupted' fires when we cancel() before starting the next step — ignore it.
        if (e.error !== 'interrupted' && e.error !== 'canceled') {
          console.warn('SpeechSynthesis error:', e.error);
        }
        setSpeaking(false);
        setPaused(false);
      };

      window.speechSynthesis.speak(utterance);
    },
    [supported, rate, pitch, language, voices]
  );

  const pause = useCallback(() => {
    if (!supported) return;
    window.speechSynthesis.pause();
    setPaused(true);
    setSpeaking(false);
  }, [supported]);

  const resume = useCallback(() => {
    if (!supported) return;
    window.speechSynthesis.resume();
    setPaused(false);
    setSpeaking(true);
  }, [supported]);

  const cancel = useCallback(() => {
    if (!supported) return;
    window.speechSynthesis.cancel();
    setSpeaking(false);
    setPaused(false);
  }, [supported]);

  return { speak, pause, resume, cancel, speaking, paused, supported };
}
