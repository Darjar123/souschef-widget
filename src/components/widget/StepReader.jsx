import React from 'react';
import {
  Play, Pause, RotateCcw, ChevronLeft, ChevronRight, Volume2,
} from 'lucide-react';
import clsx from 'clsx';

export default function StepReader({
  recipe,
  currentStep,
  isPlaying,
  speaking,
  onPlay,
  onPause,
  onRepeat,
  onNext,
  onPrev,
  onStepSelect,
  primaryColor,
  isDark,
}) {
  if (!recipe) {
    return (
      <div className="p-6 text-center">
        <p className={clsx('text-sm', isDark ? 'text-gray-500' : 'text-gray-400')}>
          No recipe detected on this page.
        </p>
      </div>
    );
  }

  const total = recipe.steps.length;
  const progress = ((currentStep + 1) / total) * 100;
  const textColor = isDark ? 'text-gray-300' : 'text-gray-700';
  const mutedColor = isDark ? 'text-gray-500' : 'text-gray-400';
  const bgHover = isDark ? 'hover:bg-white/5' : 'hover:bg-gray-50';
  const stepBorder = isDark ? 'border-white/5' : 'border-gray-100';

  return (
    <div className="flex flex-col h-full">
      {/* Progress bar */}
      <div className={clsx('h-1 shrink-0', isDark ? 'bg-white/10' : 'bg-gray-100')}>
        <div
          className="h-full transition-all duration-500 ease-out rounded-full"
          style={{ width: `${progress}%`, backgroundColor: primaryColor }}
        />
      </div>

      {/* Current step */}
      <div className="px-4 pt-4 pb-3 shrink-0">
        <div className="flex items-center justify-between mb-3">
          <span className={clsx('text-xs font-semibold uppercase tracking-wide', mutedColor)}>
            Step {currentStep + 1} of {total}
          </span>
          {speaking && (
            <span
              className="flex items-center gap-1 text-xs font-medium"
              style={{ color: primaryColor }}
            >
              <Volume2 size={12} className="animate-pulse" />
              Reading…
            </span>
          )}
        </div>

        <p className={clsx('text-sm leading-relaxed', textColor)}>
          {recipe.steps[currentStep]}
        </p>
      </div>

      {/* Controls */}
      <div className="px-4 pb-3 shrink-0">
        <div className="flex items-center justify-between">
          <ControlButton
            onClick={onPrev}
            disabled={currentStep === 0}
            isDark={isDark}
            title="Previous step"
          >
            <ChevronLeft size={18} />
          </ControlButton>

          <div className="flex items-center gap-2">
            <ControlButton onClick={onRepeat} isDark={isDark} title="Repeat step">
              <RotateCcw size={16} />
            </ControlButton>

            <button
              onClick={isPlaying ? onPause : onPlay}
              style={{ backgroundColor: primaryColor }}
              className="w-11 h-11 rounded-full flex items-center justify-center text-white hover:opacity-90 active:scale-95 transition-all shadow-lg"
              title={isPlaying ? 'Pause' : 'Play'}
            >
              {isPlaying ? <Pause size={18} /> : <Play size={18} className="ml-0.5" />}
            </button>
          </div>

          <ControlButton
            onClick={onNext}
            disabled={currentStep === total - 1}
            isDark={isDark}
            title="Next step"
          >
            <ChevronRight size={18} />
          </ControlButton>
        </div>
      </div>

      {/* All steps list */}
      <div className={clsx('border-t flex-1 overflow-y-auto', stepBorder)}>
        <p className={clsx('px-4 py-2 text-[11px] uppercase tracking-wide font-semibold', mutedColor)}>
          All steps
        </p>
        {recipe.steps.map((step, i) => (
          <button
            key={i}
            onClick={() => onStepSelect(i)}
            className={clsx(
              'w-full text-left px-4 py-3 flex gap-3 border-t text-xs transition-colors',
              stepBorder, bgHover,
              i === currentStep ? (isDark ? 'bg-white/5' : 'bg-gray-50') : ''
            )}
          >
            <span
              className="w-5 h-5 rounded-full flex items-center justify-center shrink-0 text-[10px] font-bold mt-0.5"
              style={
                i === currentStep
                  ? { backgroundColor: primaryColor, color: 'white' }
                  : { backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : '#e5e7eb', color: isDark ? '#9ca3af' : '#6b7280' }
              }
            >
              {i + 1}
            </span>
            <span className={clsx('leading-relaxed line-clamp-2', i === currentStep ? (isDark ? 'text-white' : 'text-gray-900') : textColor)}>
              {step}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

function ControlButton({ onClick, disabled, isDark, title, children }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      title={title}
      className={clsx(
        'w-9 h-9 rounded-full flex items-center justify-center transition-all',
        disabled
          ? 'opacity-30 cursor-not-allowed'
          : isDark
          ? 'text-gray-300 hover:bg-white/10 hover:text-white'
          : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
      )}
    >
      {children}
    </button>
  );
}
