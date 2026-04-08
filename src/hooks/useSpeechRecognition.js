import { useCallback, useRef, useState } from 'react';

const SpeechRecognition =
  typeof window !== 'undefined'
    ? window.SpeechRecognition || window.webkitSpeechRecognition
    : null;

// ─── Word → number map (1–30 + ordinals) ─────────────────────────────────────
const WORD_TO_NUM = {
  zero:0, one:1, two:2, three:3, four:4, five:5,
  six:6, seven:7, eight:8, nine:9, ten:10,
  eleven:11, twelve:12, thirteen:13, fourteen:14, fifteen:15,
  sixteen:16, seventeen:17, eighteen:18, nineteen:19, twenty:20,
  first:1, second:2, third:3, fourth:4, fifth:5,
  sixth:6, seventh:7, eighth:8, ninth:9, tenth:10,
  eleventh:11, twelfth:12, thirteenth:13, fourteenth:14, fifteenth:15,
  sixteenth:16, seventeenth:17, eighteenth:18, nineteenth:19, twentieth:20,
};

function parseStepNumber(raw) {
  if (!raw) return null;
  const trimmed = raw.trim();
  const asInt = parseInt(trimmed, 10);
  if (!isNaN(asInt)) return asInt;
  const lower = trimmed.toLowerCase();
  if (WORD_TO_NUM[lower] !== undefined) return WORD_TO_NUM[lower];
  const m = lower.match(/^twenty[\s-](\w+)$/);
  if (m && WORD_TO_NUM[m[1]] !== undefined) return 20 + WORD_TO_NUM[m[1]];
  return null;
}

// ─── Command patterns ─────────────────────────────────────────────────────────
const COMMAND_PATTERNS = [
  { re: /\b(play|start|begin|let['']?s? cook|resume cooking)\b/i,         cmd: 'PLAY'              },
  { re: /\b(stop)\b/i,                                                     cmd: 'STOP'              },
  { re: /\b(pause|wait|hold on|hold)\b/i,                                  cmd: 'PAUSE'             },
  { re: /\b(resume|continue|keep going|unpause)\b/i,                       cmd: 'RESUME'            },
  { re: /\b(repeat|again|say that again|what did you say|come again)\b/i,  cmd: 'REPEAT'            },
  {
    re: /\b(?:(?:go|jump|skip|navigate)\s+to\s+)?step\s+(?:number\s+)?(\w+(?:\s+\w+)?)\b/i,
    cmd: 'GOTO',
    extract: (m) => parseStepNumber(m[1]),
  },
  { re: /\b(next( step)?|forward|skip( ahead)?)\b/i,                      cmd: 'NEXT'              },
  { re: /\b(back(wards?)?|previous( step)?|go back|last step)\b/i,        cmd: 'PREV'              },
  { re: /\b(ingredients?|what do i need|show ingredients)\b/i,             cmd: 'SHOW_INGREDIENTS'  },
  { re: /\b(ask|question|chat|hey (chef|sous|ai)|assistant)\b/i,           cmd: 'SHOW_CHAT'         },
  { re: /\b(show steps?|back to steps?|instructions?)\b/i,                 cmd: 'SHOW_STEPS'        },
];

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

const LISTEN_TIMEOUT_MS = 6000; // Stop listening after 6s of silence

/**
 * Tap-to-command voice recognition.
 *
 * Call `listen()` to start a single command session:
 *   1. TTS on the host is expected to be paused before calling this.
 *   2. Recognition runs until one final result or LISTEN_TIMEOUT_MS, then stops.
 *   3. `onCommand` fires if a command is matched.
 *   4. `onNoMatch` fires if nothing was recognised (so caller can resume TTS).
 */
export default function useSpeechRecognition({
  onCommand,
  onNoMatch,
  language = 'en-US',
} = {}) {
  const [listening, setListening]     = useState(false);
  const [transcript, setTranscript]   = useState('');
  const [lastCommand, setLastCommand] = useState(null);
  const [error, setError]             = useState(null);

  const onCommandRef = useRef(onCommand);
  const onNoMatchRef = useRef(onNoMatch);
  onCommandRef.current = onCommand;
  onNoMatchRef.current = onNoMatch;

  const timeoutRef = useRef(null);
  const recRef     = useRef(null);

  const supported = Boolean(SpeechRecognition);

  /**
   * Start listening for exactly one command.
   * The caller should pause TTS before calling this.
   */
  const listen = useCallback(() => {
    if (!supported || listening) return;

    // Abort any previous session
    recRef.current?.abort();
    clearTimeout(timeoutRef.current);

    const rec = new SpeechRecognition();
    rec.continuous     = false;   // Stop after first final result
    rec.interimResults = true;    // Show partial text while user speaks
    rec.lang           = language;
    rec.maxAlternatives = 3;      // Try multiple transcription alternatives
    recRef.current = rec;

    let commandFired = false;

    rec.onstart = () => {
      setListening(true);
      setTranscript('');
      setLastCommand(null);

      // Auto-stop if no speech within the timeout window
      timeoutRef.current = setTimeout(() => {
        if (!commandFired) {
          rec.stop();
          onNoMatchRef.current?.();
        }
      }, LISTEN_TIMEOUT_MS);
    };

    rec.onresult = (event) => {
      clearTimeout(timeoutRef.current);
      const result = event.results[0];

      // Show live transcript as user speaks
      setTranscript(result[0].transcript);

      if (result.isFinal) {
        // Try each alternative transcript for a command match
        let matched = null;
        for (let i = 0; i < result.length && !matched; i++) {
          matched = matchCommand(result[i].transcript);
        }

        if (matched) {
          commandFired = true;
          setLastCommand(matched.cmd);
          setTranscript('');
          onCommandRef.current?.(matched);
        } else {
          // Heard speech but no command matched — notify caller to resume
          onNoMatchRef.current?.();
        }

        rec.stop();
      }
    };

    rec.onerror = (e) => {
      clearTimeout(timeoutRef.current);
      if (e.error === 'no-speech') {
        // Timed out with no speech — resume TTS
        onNoMatchRef.current?.();
      } else if (e.error !== 'aborted') {
        setError(e.error);
      }
    };

    rec.onend = () => {
      clearTimeout(timeoutRef.current);
      setListening(false);
      setTranscript('');
    };

    try {
      rec.start();
    } catch { /* already running */ }
  }, [supported, listening, language]);

  const abort = useCallback(() => {
    clearTimeout(timeoutRef.current);
    recRef.current?.abort();
    setListening(false);
    setTranscript('');
  }, []);

  return { listening, transcript, lastCommand, error, supported, listen, abort };
}
