import React, { useEffect, useState } from 'react';
import clsx from 'clsx';

const CMD_LABELS = {
  PLAY:             '▶ Playing',
  PAUSE:            '⏸ Paused',
  STOP:             '⏹ Stopped',
  RESUME:           '▶ Resuming',
  REPEAT:           '🔁 Repeating step',
  NEXT:             '⏭ Next step',
  PREV:             '⏮ Previous step',
  GOTO:             '↩ Going to step',
  SHOW_INGREDIENTS: '🥕 Showing ingredients',
  SHOW_CHAT:        '🤖 Opening AI chat',
  SHOW_STEPS:       '📋 Showing steps',
};

const TIMEOUT_S = 6; // must match LISTEN_TIMEOUT_MS in useSpeechRecognition

export default function VoiceStatus({ transcript, lastCommand, primaryColor, isDark }) {
  const [secondsLeft, setSecondsLeft] = useState(TIMEOUT_S);
  const commandLabel = lastCommand ? CMD_LABELS[lastCommand] : null;

  // Count down while listening
  useEffect(() => {
    setSecondsLeft(TIMEOUT_S);
    const interval = setInterval(() => {
      setSecondsLeft((s) => Math.max(0, s - 1));
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div
      className={clsx(
        'px-4 py-2.5 border-t flex items-center gap-3 shrink-0',
        isDark ? 'border-white/5 bg-white/5' : 'border-gray-100 bg-gray-50'
      )}
    >
      {/* Animated mic bars */}
      <div className="flex items-end gap-[2px] h-4 shrink-0">
        {[40, 80, 55, 95, 60].map((h, i) => (
          <div
            key={i}
            className="w-[3px] rounded-full"
            style={{
              backgroundColor: primaryColor,
              height: `${h}%`,
              animation: 'voicePulse 0.6s ease-in-out infinite alternate',
              animationDelay: `${i * 90}ms`,
            }}
          />
        ))}
      </div>

      {/* Transcript or command label */}
      <p className={clsx(
        'text-xs flex-1 truncate',
        commandLabel
          ? 'font-semibold'
          : isDark ? 'text-gray-300 italic' : 'text-gray-500 italic'
      )}
        style={commandLabel ? { color: primaryColor } : {}}
      >
        {commandLabel || (transcript ? `"${transcript}"` : 'Listening…')}
      </p>

      {/* Countdown ring — only shown while waiting for speech */}
      {!commandLabel && (
        <CountdownRing seconds={secondsLeft} total={TIMEOUT_S} color={primaryColor} />
      )}
    </div>
  );
}

function CountdownRing({ seconds, total, color }) {
  const r = 9;
  const circ = 2 * Math.PI * r;
  const progress = (seconds / total) * circ;

  return (
    <div className="relative w-6 h-6 shrink-0" title={`${seconds}s`}>
      <svg width="24" height="24" viewBox="0 0 24 24" className="-rotate-90">
        {/* Track */}
        <circle cx="12" cy="12" r={r} fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="2" />
        {/* Progress */}
        <circle
          cx="12" cy="12" r={r}
          fill="none"
          stroke={color}
          strokeWidth="2"
          strokeDasharray={`${progress} ${circ}`}
          strokeLinecap="round"
          style={{ transition: 'stroke-dasharray 1s linear' }}
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-[9px] font-bold"
        style={{ color }}>
        {seconds}
      </span>
    </div>
  );
}
