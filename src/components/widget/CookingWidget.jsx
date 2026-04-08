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

  const [open, setOpen]               = useState(previewMode);
  const [tab, setTab]                 = useState('Steps');
  const [currentStep, setCurrentStep] = useState(0);
  const [isPlaying, setIsPlaying]     = useState(false);

  const tts = useSpeechSynthesis({ rate: speechRate, pitch: speechPitch, language });

  // ── Refs — always-current values usable inside callbacks without stale closures
  const recipeRef      = useRef(recipe);
  const isPlayingRef   = useRef(isPlaying);
  const currentStepRef = useRef(currentStep);
  useEffect(() => { recipeRef.current      = recipe;      }, [recipe]);
  useEffect(() => { isPlayingRef.current   = isPlaying;   }, [isPlaying]);
  useEffect(() => { currentStepRef.current = currentStep; }, [currentStep]);

  // ── Core speak function — index-based, drives auto-advance via onEnd ─────────
  // Saved by handleInstantStop so handleCommand knows to resume after wake-word flow
  const wasPlayingBeforeWakeRef = useRef(false);

  const speakStepRef = useRef(null);
  speakStepRef.current = (index) => {
    const r = recipeRef.current;
    if (!r?.steps[index]) return;

    tts.speak(r.steps[index], {
      onEnd: () => {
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
    tts.cancel();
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
    tts.cancel();
    setOpen(false);
    setIsPlaying(false);
    isPlayingRef.current = false;
  }, [tts]);

  // ── Voice command handler ─────────────────────────────────────────────────────
  // Called for every matched final command. TTS is already stopped by
  // onInstantStop before this fires for stop/pause/wake-word commands.
  const handleCommand = useCallback(({ cmd, payload }) => {
    const r = recipeRef.current;
    // After a wake-word flow, isPlayingRef is already false (cleared by handleInstantStop).
    // Use the value saved at that moment; fall back to current value for mic-tap path.
    const wasPlaying = wasPlayingBeforeWakeRef.current || isPlayingRef.current;
    wasPlayingBeforeWakeRef.current = false;

    // Guarantee TTS is dead before acting on any command
    tts.cancel();

    switch (cmd) {
      case 'PLAY':
        setIsPlaying(true);
        isPlayingRef.current = true;
        speakStepRef.current(currentStepRef.current);
        break;

      case 'STOP':
      case 'PAUSE':
        setIsPlaying(false);
        isPlayingRef.current = false;
        break;

      case 'RESUME':
        setIsPlaying(true);
        isPlayingRef.current = true;
        speakStepRef.current(currentStepRef.current);
        break;

      case 'REPEAT':
        isPlayingRef.current = wasPlaying;
        setIsPlaying(wasPlaying);
        speakStepRef.current(currentStepRef.current);
        break;

      case 'NEXT': {
        const next = currentStepRef.current + 1;
        if (r && next < r.steps.length) {
          setCurrentStep(next);
          currentStepRef.current = next;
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

      case 'SHOW_INGREDIENTS': setTab('Ingredients'); break;
      case 'SHOW_CHAT':        setTab('Ask AI');      break;
      case 'SHOW_STEPS':       setTab('Steps');       break;
    }
  }, [tts]);

  // Called the instant a stop/wake keyword appears in an interim result —
  // fires BEFORE the final command result so TTS stops with zero noticeable lag.
  const handleInstantStop = useCallback(() => {
    // Save playing state BEFORE clearing it — handleCommand reads this after
    // a wake-word flow so it knows whether to resume after the command.
    wasPlayingBeforeWakeRef.current = isPlayingRef.current;
    tts.cancel();
    setIsPlaying(false);
    isPlayingRef.current = false;
  }, [tts]);

  // Nothing recognised after the 6s command window — resume TTS if it was playing.
  const handleNoMatch = useCallback(() => {
    if (isPlayingRef.current) {
      speakStepRef.current(currentStepRef.current);
    }
  }, []);

  const voice = useSpeechRecognition({
    onCommand:     handleCommand,
    onInstantStop: handleInstantStop,
    onNoMatch:     handleNoMatch,
    language,
  });

  // ── Start always-on wake-word listener as soon as the widget loads
  useEffect(() => {
    if (voice.supported) {
      voice.startListening();
    }
    return () => {
      voice.stopListening();
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Mic button: manual tap-to-command override ───────────────────────────────
  const handleMicTap = useCallback(() => {
    if (voice.commanded) {
      // Already in a command session — cancel it and resume TTS if needed
      voice.abort();
      if (isPlayingRef.current) speakStepRef.current(currentStepRef.current);
      return;
    }
    // Stop TTS so the mic doesn't hear the widget's own voice
    tts.cancel();
    // Pause the wake loop and start a dedicated command session
    voice.listen();
  }, [tts, voice]);

  // ── Positioning / theme ───────────────────────────────────────────────────────
  const positionClass = {
    'bottom-right':  'bottom-5 right-5',
    'bottom-left':   'bottom-5 left-5',
    'bottom-center': 'bottom-5 left-1/2 -translate-x-1/2',
  }[position] ?? 'bottom-5 right-5';

  const wrapperClass = previewMode
    ? 'absolute bottom-4 right-4 z-50'
    : `fixed ${positionClass} z-[9999]`;

  const isDark      = theme === 'dark';
  const panelBg     = isDark ? 'bg-gray-900 text-white'         : 'bg-white text-gray-900';
  const panelBorder = isDark ? 'border-white/10'                : 'border-gray-200';
  const tabBarBg    = isDark ? 'bg-white/8'                     : 'bg-gray-200';
  const tabActive   = isDark ? 'bg-white/15 text-white'         : 'bg-white text-gray-900 shadow-sm';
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
              {/* Mic button — shows wake/command state, tap for manual command */}
              {voice.supported && (
                <button
                  onClick={handleMicTap}
                  className={clsx(
                    'w-7 h-7 rounded-full flex items-center justify-center transition-all duration-200',
                    voice.commanded
                      ? 'bg-white/90 ring-2 ring-white/50 scale-110'   // active command session
                      : voice.awake
                      ? 'bg-white/20 hover:bg-white/30'                 // background wake listening
                      : 'bg-white/10 hover:bg-white/20'                 // idle
                  )}
                  title={
                    voice.commanded ? 'Listening for command… (tap to cancel)' :
                    voice.awake     ? 'Say "Chef" or tap to give a command' :
                                      'Tap to give a voice command'
                  }
                >
                  <MicIcon
                    size={14}
                    active={voice.commanded}
                    awake={voice.awake}
                    primaryColor={primaryColor}
                  />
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

          {/* Voice status — shown during active command session */}
          {voice.commanded && (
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
            {voice.awake
              ? <span style={{ color: primaryColor }} className="font-medium">Say "Chef" to give a command</span>
              : 'Powered by SousChef · Claude AI'
            }
          </div>
        </div>
      )}
    </div>
  );
}

// ── Icons ──────────────────────────────────────────────────────────────────────
function ChefHatIcon({ size = 24 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke="white" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <path d="M6 13.87A4 4 0 0 1 7.41 6a5.11 5.11 0 0 1 1.05-1.54 5 5 0 0 1 7.08 0A5.11 5.11 0 0 1 16.59 6 4 4 0 0 1 18 13.87V21H6Z" />
      <line x1="6" y1="17" x2="18" y2="17" />
    </svg>
  );
}

function MicIcon({ size = 24, active = false, awake = false, primaryColor = '#f97316' }) {
  const stroke = active ? primaryColor : 'white';
  return (
    <svg
      width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke={stroke} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"
      style={active ? { filter: `drop-shadow(0 0 4px ${primaryColor})` } : {}}
    >
      <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
      <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
      <line x1="12" y1="19" x2="12" y2="23" />
      <line x1="8"  y1="23" x2="16" y2="23" />
    </svg>
  );
}
