import React, { useState, useCallback, useRef, useEffect } from 'react';
import { X } from 'lucide-react';
import clsx from 'clsx';
import StepReader from './StepReader.jsx';
import IngredientPanel from './IngredientPanel.jsx';
import AIChat from './AIChat.jsx';
import VoiceStatus from './VoiceStatus.jsx';
import useSpeechSynthesis from '../../hooks/useSpeechSynthesis.js';
import useSpeechRecognition from '../../hooks/useSpeechRecognition.js';

const TABS = ['Steps', 'Ingredients', 'Ask AI'];

/**
 * Main Cooking Widget component.
 *
 * @param {object}  config      Widget configuration (from builder or data-* attrs).
 * @param {object}  recipe      Recipe data (steps, ingredients, name).
 * @param {boolean} previewMode When true, renders inline (builder preview).
 */
export default function CookingWidget({ config = {}, recipe, previewMode = false }) {
  const {
    primaryColor = '#f97316',
    speechRate   = 0.9,
    speechPitch  = 1.0,
    language     = 'en-US',
    position     = 'bottom-right',
    theme        = 'dark',
    proxyUrl     = '',
  } = config;

  const [open, setOpen]             = useState(previewMode);
  const [tab, setTab]               = useState('Steps');
  const [currentStep, setCurrentStep] = useState(0);
  const [isPlaying, setIsPlaying]   = useState(false);

  const tts = useSpeechSynthesis({ rate: speechRate, pitch: speechPitch, language });

  // ── Refs so callbacks always read the latest values without stale closures ──
  const recipeRef      = useRef(recipe);
  const isPlayingRef   = useRef(isPlaying);
  const currentStepRef = useRef(currentStep);
  useEffect(() => { recipeRef.current    = recipe;      }, [recipe]);
  useEffect(() => { isPlayingRef.current = isPlaying;   }, [isPlaying]);
  useEffect(() => { currentStepRef.current = currentStep; }, [currentStep]);

  // ── Core speak function — index-based, no stale closures ────────────────────
  // Declared with useRef so it can reference itself recursively in onEnd.
  const speakStepRef = useRef(null);
  speakStepRef.current = (index) => {
    const r = recipeRef.current;
    if (!r?.steps[index]) return;

    tts.speak(r.steps[index], {
      onEnd: () => {
        // Bail if paused/stopped between steps.
        if (!isPlayingRef.current) return;

        const next = index + 1;
        if (next < recipeRef.current.steps.length) {
          setCurrentStep(next);
          currentStepRef.current = next;
          speakStepRef.current(next);
        } else {
          setIsPlaying(false);
          isPlayingRef.current = false;
        }
      },
    });
  };

  // ── Playback controls ────────────────────────────────────────────────────────
  const handlePlay = useCallback(() => {
    if (!recipeRef.current) return;
    setIsPlaying(true);
    isPlayingRef.current = true;
    speakStepRef.current(currentStepRef.current);
  }, []);

  const handlePause = useCallback(() => {
    tts.pause();
    setIsPlaying(false);
    isPlayingRef.current = false;
  }, [tts]);

  const handleRepeat = useCallback(() => {
    tts.cancel();
    speakStepRef.current(currentStepRef.current);
  }, [tts]);

  const handleNext = useCallback(() => {
    const r = recipeRef.current;
    if (!r) return;
    const next = currentStepRef.current + 1;
    if (next >= r.steps.length) return;
    tts.cancel();
    setCurrentStep(next);
    currentStepRef.current = next;
    if (isPlayingRef.current) speakStepRef.current(next);
  }, [tts]);

  const handlePrev = useCallback(() => {
    const prev = currentStepRef.current - 1;
    if (prev < 0) return;
    tts.cancel();
    setCurrentStep(prev);
    currentStepRef.current = prev;
    if (isPlayingRef.current) speakStepRef.current(prev);
  }, [tts]);

  const handleStepSelect = useCallback((index) => {
    tts.cancel();
    setCurrentStep(index);
    currentStepRef.current = index;
    if (isPlayingRef.current) speakStepRef.current(index);
  }, [tts]);

  const handleClose = useCallback(() => {
    setOpen(false);
    tts.cancel();
    setIsPlaying(false);
    isPlayingRef.current = false;
  }, [tts]);

  // ── Voice commands ────────────────────────────────────────────────────────────
  const handleCommand = useCallback(({ cmd, payload }) => {
    const r = recipeRef.current;
    const wasPlaying = isPlayingRef.current;

    // ── RULE: every new command instantly stops current speech ────────────────
    tts.cancel();

    switch (cmd) {
      // ── Playback ─────────────────────────────────────────────────────────────
      case 'PLAY':
        setIsPlaying(true);
        isPlayingRef.current = true;
        speakStepRef.current(currentStepRef.current);
        break;

      case 'STOP':
      case 'PAUSE':
        // Speech already cancelled above; just stop the play state.
        setIsPlaying(false);
        isPlayingRef.current = false;
        break;

      case 'RESUME':
        // Restart speech for the current step (cancel already killed it).
        setIsPlaying(true);
        isPlayingRef.current = true;
        speakStepRef.current(currentStepRef.current);
        break;

      case 'REPEAT':
        // Always speak the current step, keep play state unchanged.
        isPlayingRef.current = wasPlaying;
        setIsPlaying(wasPlaying);
        speakStepRef.current(currentStepRef.current);
        break;

      // ── Navigation ───────────────────────────────────────────────────────────
      case 'NEXT': {
        const next = currentStepRef.current + 1;
        if (r && next < r.steps.length) {
          setCurrentStep(next);
          currentStepRef.current = next;
          // Keep playing if we were playing
          isPlayingRef.current = wasPlaying;
          setIsPlaying(wasPlaying);
          if (wasPlaying) speakStepRef.current(next);
        }
        break;
      }

      case 'PREV': {
        const prev = currentStepRef.current - 1;
        if (prev >= 0) {
          setCurrentStep(prev);
          currentStepRef.current = prev;
          isPlayingRef.current = wasPlaying;
          setIsPlaying(wasPlaying);
          if (wasPlaying) speakStepRef.current(prev);
        }
        break;
      }

      case 'GOTO': {
        // "Go to step five" — always reads the target step aloud
        if (payload && r && payload >= 1 && payload <= r.steps.length) {
          const idx = payload - 1;
          setCurrentStep(idx);
          currentStepRef.current = idx;
          setIsPlaying(true);
          isPlayingRef.current = true;
          speakStepRef.current(idx);
        }
        break;
      }

      // ── UI ───────────────────────────────────────────────────────────────────
      case 'SHOW_INGREDIENTS': setTab('Ingredients'); break;
      case 'SHOW_CHAT':        setTab('Ask AI');      break;
      case 'SHOW_STEPS':       setTab('Steps');       break;
    }
  }, [tts]);

  // ── Tap-to-command: pause TTS, listen once, resume if nothing heard ──────────
  const handleNoMatch = useCallback(() => {
    // Nothing recognised — restore TTS if it was playing before the tap
    if (isPlayingRef.current) {
      speakStepRef.current(currentStepRef.current);
    }
  }, []);

  const voice = useSpeechRecognition({
    onCommand: handleCommand,
    onNoMatch:  handleNoMatch,
    language,
  });

  /**
   * Mic button handler.
   * 1. Immediately stops TTS so the mic doesn't pick up the widget's own voice.
   * 2. Starts a single-command recognition session.
   * 3. If a command fires → handleCommand executes it.
   * 4. If nothing heard after 6s → handleNoMatch resumes TTS.
   */
  const handleMicTap = useCallback(() => {
    if (voice.listening) {
      voice.abort();
      // Restore TTS if it was playing
      if (isPlayingRef.current) speakStepRef.current(currentStepRef.current);
      return;
    }
    // Hard-stop TTS immediately so mic doesn't hear the widget reading
    tts.cancel();
    voice.listen();
  }, [tts, voice]);

  // ── Positioning ───────────────────────────────────────────────────────────────
  const positionClass = {
    'bottom-right':  'bottom-5 right-5',
    'bottom-left':   'bottom-5 left-5',
    'bottom-center': 'bottom-5 left-1/2 -translate-x-1/2',
  }[position] ?? 'bottom-5 right-5';

  const wrapperClass = previewMode
    ? 'absolute bottom-4 right-4 z-50'
    : `fixed ${positionClass} z-[9999]`;

  const isDark = theme === 'dark';
  const panelBg     = isDark ? 'bg-gray-900 text-white'      : 'bg-white text-gray-900';
  const panelBorder = isDark ? 'border-white/10'             : 'border-gray-200';
  const tabBarBg    = isDark ? 'bg-white/8'                  : 'bg-gray-200';
  const tabActive   = isDark ? 'bg-white/15 text-white'      : 'bg-white text-gray-900 shadow-sm';
  const tabInactive = isDark ? 'text-gray-400 hover:text-white' : 'text-gray-500 hover:text-gray-800';

  return (
    <div className={wrapperClass}>
      {/* Floating toggle button */}
      {!open && (
        <button
          onClick={() => setOpen(true)}
          style={{ backgroundColor: primaryColor }}
          className="w-14 h-14 rounded-full flex items-center justify-center shadow-2xl hover:scale-105 active:scale-95 transition-transform"
          aria-label="Open cooking assistant"
          title="Open SousChef"
        >
          <ChefHatIcon />
        </button>
      )}

      {/* Widget panel */}
      {open && (
        <div
          className={clsx(
            'rounded-2xl border shadow-2xl flex flex-col overflow-hidden w-80',
            panelBg, panelBorder
          )}
          style={{ maxHeight: '520px' }}
        >
          {/* Header */}
          <div
            className="px-4 py-3 flex items-center justify-between shrink-0"
            style={{ backgroundColor: primaryColor }}
          >
            <div className="flex items-center gap-2.5">
              <ChefHatIcon size={18} />
              <div>
                <p className="text-white font-semibold text-sm leading-tight">SousChef</p>
                {recipe && (
                  <p className="text-white/70 text-xs truncate max-w-[180px]">{recipe.name}</p>
                )}
              </div>
            </div>
            <div className="flex items-center gap-1">
              {/* Tap-to-command mic button */}
              {voice.supported && (
                <button
                  onClick={handleMicTap}
                  className={clsx(
                    'w-7 h-7 rounded-full flex items-center justify-center transition-all',
                    voice.listening
                      ? 'bg-white/90 ring-2 ring-white/50 scale-110'
                      : 'bg-white/10 hover:bg-white/20'
                  )}
                  title={voice.listening ? 'Listening… (tap to cancel)' : 'Tap to give a voice command'}
                >
                  <MicIcon size={14} listening={voice.listening} primaryColor={primaryColor} />
                </button>
              )}
              <button
                onClick={handleClose}
                className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center ml-1"
                aria-label="Close"
              >
                <X size={14} className="text-white" />
              </button>
            </div>
          </div>

          {/* Tab bar */}
          <div className={clsx('px-3 pt-3 pb-1 shrink-0', isDark ? 'bg-white/5' : 'bg-gray-100')}>
            <div className={clsx('flex rounded-lg p-0.5', tabBarBg)}>
              {TABS.map((t) => (
                <button
                  key={t}
                  onClick={() => setTab(t)}
                  className={clsx(
                    'flex-1 py-1.5 text-xs font-medium rounded-md transition-all',
                    tab === t ? tabActive : tabInactive
                  )}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          {/* Tab content */}
          <div className="flex-1 overflow-y-auto scrollbar-hide">
            {tab === 'Steps' && (
              <StepReader
                recipe={recipe}
                currentStep={currentStep}
                isPlaying={isPlaying}
                speaking={tts.speaking}
                onPlay={handlePlay}
                onPause={handlePause}
                onRepeat={handleRepeat}
                onNext={handleNext}
                onPrev={handlePrev}
                onStepSelect={handleStepSelect}
                primaryColor={primaryColor}
                isDark={isDark}
              />
            )}
            {tab === 'Ingredients' && (
              <IngredientPanel
                ingredients={recipe?.ingredients || []}
                primaryColor={primaryColor}
                isDark={isDark}
              />
            )}
            {tab === 'Ask AI' && (
              <AIChat
                recipe={recipe}
                proxyUrl={proxyUrl}
                primaryColor={primaryColor}
                isDark={isDark}
              />
            )}
          </div>

          {/* Voice status bar */}
          {voice.listening && (
            <VoiceStatus
              transcript={voice.transcript}
              lastCommand={voice.lastCommand}
              primaryColor={primaryColor}
              isDark={isDark}
            />
          )}

          {/* Footer */}
          <div className={clsx(
            'px-3 py-2 text-center shrink-0 border-t text-[10px]',
            isDark ? 'border-white/5 text-gray-600' : 'border-gray-100 text-gray-400'
          )}>
            Powered by SousChef · Claude AI
          </div>
        </div>
      )}
    </div>
  );
}

// ── Inline SVG icons (avoids lucide bundle overhead in embedded widget) ────────
function ChefHatIcon({ size = 24 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke="white" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <path d="M6 13.87A4 4 0 0 1 7.41 6a5.11 5.11 0 0 1 1.05-1.54 5 5 0 0 1 7.08 0A5.11 5.11 0 0 1 16.59 6 4 4 0 0 1 18 13.87V21H6Z" />
      <line x1="6" y1="17" x2="18" y2="17" />
    </svg>
  );
}

function MicIcon({ size = 24, listening = false, primaryColor = '#f97316' }) {
  const stroke = listening ? primaryColor : 'white';
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke={stroke} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"
      style={listening ? { filter: `drop-shadow(0 0 3px ${primaryColor})` } : {}}>
      <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
      <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
      <line x1="12" y1="19" x2="12" y2="23" />
      <line x1="8" y1="23" x2="16" y2="23" />
    </svg>
  );
}
