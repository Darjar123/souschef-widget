import { useCallback, useEffect, useRef, useState } from 'react';

const SpeechRecognition =
  typeof window !== 'undefined'
    ? window.SpeechRecognition || window.webkitSpeechRecognition
    : null;

// ─── Word → number map ────────────────────────────────────────────────────────
const WORD_TO_NUM = {
  zero:0,one:1,two:2,three:3,four:4,five:5,
  six:6,seven:7,eight:8,nine:9,ten:10,
  eleven:11,twelve:12,thirteen:13,fourteen:14,fifteen:15,
  sixteen:16,seventeen:17,eighteen:18,nineteen:19,twenty:20,
  first:1,second:2,third:3,fourth:4,fifth:5,
  sixth:6,seventh:7,eighth:8,ninth:9,tenth:10,
  eleventh:11,twelfth:12,thirteenth:13,fourteenth:14,fifteenth:15,
  sixteenth:16,seventeenth:17,eighteenth:18,nineteenth:19,twentieth:20,
};

function parseStepNumber(raw) {
  if (!raw) return null;
  const n = parseInt(raw.trim(), 10);
  if (!isNaN(n)) return n;
  const lower = raw.trim().toLowerCase();
  if (WORD_TO_NUM[lower] !== undefined) return WORD_TO_NUM[lower];
  const m = lower.match(/^twenty[\s-](\w+)$/);
  if (m && WORD_TO_NUM[m[1]] !== undefined) return 20 + WORD_TO_NUM[m[1]];
  return null;
}

// ─── Command patterns ─────────────────────────────────────────────────────────
const COMMAND_PATTERNS = [
  { re: /\b(play|start|begin|let'?s? cook|resume cooking)\b/i,           cmd: 'PLAY'             },
  { re: /\bstop\b/i,                                                       cmd: 'STOP'             },
  { re: /\b(pause|wait|hold on|hold)\b/i,                                 cmd: 'PAUSE'            },
  { re: /\b(resume|continue|keep going|unpause)\b/i,                      cmd: 'RESUME'           },
  { re: /\b(repeat|again|say that again|what did you say|come again)\b/i, cmd: 'REPEAT'           },
  {
    re: /\b(?:(?:go|jump|skip|navigate)\s+to\s+)?step\s+(?:number\s+)?(\w+(?:\s+\w+)?)\b/i,
    cmd: 'GOTO',
    extract: (m) => parseStepNumber(m[1]),
  },
  { re: /\b(next( step)?|forward|skip( ahead)?)\b/i,                     cmd: 'NEXT'             },
  { re: /\b(back(wards?)?|previous( step)?|go back|last step)\b/i,       cmd: 'PREV'             },
  { re: /\b(ingredients?|what do i need|show ingredients)\b/i,            cmd: 'SHOW_INGREDIENTS' },
  { re: /\b(ask|question|chat|hey (sous|ai))\b/i,                        cmd: 'SHOW_CHAT'        },
  { re: /\b(show steps?|back to steps?|instructions?)\b/i,               cmd: 'SHOW_STEPS'       },
];

// Wake word — "chef" / "hey chef" — transitions to command session (Alexa model)
const WAKE_RE = /\b(hey\s+)?chef\b/i;

// Keywords that should kill TTS the instant they appear in an interim transcript
const INSTANT_STOP_RE = /\b(chef|stop|pause|hold)\b/i;

function matchCommand(text) {
  for (const { re, cmd, extract } of COMMAND_PATTERNS) {
    const match = text.match(re);
    if (match) {
      const payload = extract ? extract(match) : null;
      if (cmd === 'GOTO' && payload === null) continue;
      return { cmd, payload };
    }
  }
  return null;
}

// ─── Hook ─────────────────────────────────────────────────────────────────────
/**
 * Always-on speech recognition with a two-stage wake-word model.
 *
 * Stage 1 — WAKE  (continuous loop, low-priority)
 *   Listens at all times. The moment it sees a stop keyword in an
 *   INTERIM result it fires onInstantStop so the caller can cancel TTS
 *   immediately — before even waiting for a final result.
 *
 * Stage 2 — COMMAND  (6-second one-shot, after wake word detected)
 *   Dedicated recognition session with higher confidence to match a
 *   full command phrase, then returns to Stage 1.
 *
 * The mic-button still works as a manual tap-to-command override.
 */
export default function useSpeechRecognition({
  onCommand,
  onInstantStop,   // called the moment a stop/wake keyword appears in interim
  onNoMatch,
  language = 'en-US',
} = {}) {
  const [mode, setMode]             = useState('idle');   // 'idle'|'wake'|'command'
  const [transcript, setTranscript] = useState('');
  const [lastCommand, setLastCommand] = useState(null);
  const [error, setError]           = useState(null);

  const onCommandRef     = useRef(onCommand);
  const onInstantStopRef = useRef(onInstantStop);
  const onNoMatchRef     = useRef(onNoMatch);
  onCommandRef.current     = onCommand;
  onInstantStopRef.current = onInstantStop;
  onNoMatchRef.current     = onNoMatch;

  // Internal refs for the two recognition instances
  const wakeRecRef    = useRef(null);
  const commandRecRef = useRef(null);
  const wakeActiveRef = useRef(false);   // should the wake loop be running?
  const commandTimeoutRef = useRef(null);

  const supported = Boolean(SpeechRecognition);

  // ── Stage 2: one-shot command recognition ────────────────────────────────────
  const startCommandRecognition = useCallback(() => {
    if (!supported) return;
    commandRecRef.current?.abort();
    clearTimeout(commandTimeoutRef.current);

    const rec = new SpeechRecognition();
    rec.continuous     = false;
    rec.interimResults = true;
    rec.lang           = language;
    rec.maxAlternatives = 3;
    commandRecRef.current = rec;

    setMode('command');
    setTranscript('');

    // Auto-timeout — no speech heard
    commandTimeoutRef.current = setTimeout(() => {
      rec.abort();
      onNoMatchRef.current?.();
    }, 6000);

    rec.onresult = (event) => {
      clearTimeout(commandTimeoutRef.current);
      const result = event.results[0];
      setTranscript(result[0].transcript);

      if (result.isFinal) {
        let matched = null;
        for (let i = 0; i < result.length && !matched; i++) {
          matched = matchCommand(result[i].transcript);
        }
        if (matched) {
          setLastCommand(matched.cmd);
          setTranscript('');
          onCommandRef.current?.(matched);
        } else {
          onNoMatchRef.current?.();
        }
        rec.stop();
      }
    };

    rec.onerror = (e) => {
      clearTimeout(commandTimeoutRef.current);
      if (e.error === 'no-speech') onNoMatchRef.current?.();
      else if (e.error !== 'aborted') setError(e.error);
    };

    rec.onend = () => {
      clearTimeout(commandTimeoutRef.current);
      setTranscript('');
      // Return to wake-word listening after command session ends
      if (wakeActiveRef.current) {
        setMode('wake');
        startWakeLoop();
      } else {
        setMode('idle');
      }
    };

    try { rec.start(); } catch { /* already running */ }
  }, [supported, language]);

  // ── Stage 1: continuous looping wake-word listener ───────────────────────────
  const startWakeLoop = useCallback(() => {
    if (!supported || !wakeActiveRef.current) return;

    const rec = new SpeechRecognition();
    rec.continuous     = false;  // restart manually for reliability
    rec.interimResults = true;
    rec.lang           = language;
    rec.maxAlternatives = 2;
    wakeRecRef.current = rec;

    rec.onresult = (event) => {
      const result = event.results[event.results.length - 1];
      const text   = result[0].transcript;

      // ── Interim: fire instant-stop the moment a wake/stop word appears ──────
      if (!result.isFinal) {
        if (INSTANT_STOP_RE.test(text)) {
          onInstantStopRef.current?.();
        }
        return;
      }

      // ── Final: wake word → open command session (Alexa model) ──────────────
      if (WAKE_RE.test(text)) {
        rec.abort();
        // wakeActiveRef stays true so the wake loop restarts after the command
        startCommandRecognition();
        return;
      }

      // ── Final: direct command in the wake loop (e.g. "stop", "next") ────────
      const matched = matchCommand(text);
      if (matched) {
        rec.abort();
        wakeActiveRef.current = false;
        setLastCommand(matched.cmd);
        onCommandRef.current?.(matched);
        // Restart wake loop after a short delay
        setTimeout(() => {
          wakeActiveRef.current = true;
          setMode('wake');
          startWakeLoop();
        }, 1500);
      }
    };

    rec.onerror = (e) => {
      if (e.error !== 'no-speech' && e.error !== 'aborted') setError(e.error);
    };

    // Auto-restart to keep the loop alive
    rec.onend = () => {
      if (wakeActiveRef.current) {
        setTimeout(startWakeLoop, 150);
      }
    };

    try { rec.start(); } catch { /* already running */ }
  }, [supported, language]);

  // ── Public: activate / deactivate the always-on listener ─────────────────────
  const startListening = useCallback(() => {
    if (!supported || wakeActiveRef.current) return;
    wakeActiveRef.current = true;
    setMode('wake');
    startWakeLoop();
  }, [supported, startWakeLoop]);

  const stopListening = useCallback(() => {
    wakeActiveRef.current = false;
    wakeRecRef.current?.abort();
    commandRecRef.current?.abort();
    clearTimeout(commandTimeoutRef.current);
    setMode('idle');
    setTranscript('');
  }, []);

  // ── Public: manual tap-to-command (overrides wake loop) ──────────────────────
  const listen = useCallback(() => {
    // Pause wake loop while the manual command session runs
    wakeActiveRef.current = false;
    wakeRecRef.current?.abort();
    startCommandRecognition();
  }, [startCommandRecognition]);

  const abort = useCallback(() => {
    wakeRecRef.current?.abort();
    commandRecRef.current?.abort();
    clearTimeout(commandTimeoutRef.current);
    setMode(wakeActiveRef.current ? 'wake' : 'idle');
    setTranscript('');
    // Restart wake loop if it was active
    if (wakeActiveRef.current) setTimeout(startWakeLoop, 150);
  }, [startWakeLoop]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      wakeActiveRef.current = false;
      wakeRecRef.current?.abort();
      commandRecRef.current?.abort();
      clearTimeout(commandTimeoutRef.current);
    };
  }, []);

  return {
    mode,                          // 'idle' | 'wake' | 'command'
    listening: mode !== 'idle',
    awake:     mode === 'wake',    // background wake-word loop is running
    commanded: mode === 'command', // active command session
    transcript,
    lastCommand,
    error,
    supported,
    startListening,   // start always-on background listener
    stopListening,    // stop entirely
    listen,           // manual tap-to-command
    abort,
  };
}
