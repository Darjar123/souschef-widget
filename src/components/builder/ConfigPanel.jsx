import React, { useState } from 'react';
import { Eye, EyeOff, Info } from 'lucide-react';
import clsx from 'clsx';

const POSITIONS = [
  { value: 'bottom-right', label: 'Bottom Right' },
  { value: 'bottom-left', label: 'Bottom Left' },
  { value: 'bottom-center', label: 'Bottom Center' },
];

const PRESET_COLORS = [
  '#f97316', '#ef4444', '#a855f7', '#3b82f6',
  '#10b981', '#f59e0b', '#ec4899', '#6366f1',
];

const LANGUAGES = [
  { value: 'en-US', label: 'English (US)' },
  { value: 'en-GB', label: 'English (UK)' },
  { value: 'fr-FR', label: 'French' },
  { value: 'de-DE', label: 'German' },
  { value: 'es-ES', label: 'Spanish' },
  { value: 'it-IT', label: 'Italian' },
  { value: 'ja-JP', label: 'Japanese' },
  { value: 'zh-CN', label: 'Chinese (Simplified)' },
];

export default function ConfigPanel({ config, onChange }) {
  const [showKey, setShowKey] = useState(false);

  return (
    <div className="space-y-6">
      {/* AI Settings */}
      <Section title="AI Configuration">
        <Label text="Claude AI Proxy URL" hint="Your server-side proxy that calls the Claude API. Keeps your API key private." />
        <input
          type="url"
          value={config.proxyUrl}
          onChange={(e) => onChange('proxyUrl', e.target.value)}
          placeholder="https://your-site.com/api/claude-proxy"
          className={inputClass}
        />
        <p className="text-xs text-gray-500 mt-1.5 flex items-start gap-1.5">
          <Info size={12} className="shrink-0 mt-0.5 text-gray-600" />
          Need a proxy? See the <a href="#" className="text-brand-400 hover:underline">setup guide</a> for a one-click deploy to Vercel.
        </p>
      </Section>

      {/* Appearance */}
      <Section title="Appearance">
        <Label text="Widget Position" />
        <div className="grid grid-cols-3 gap-2">
          {POSITIONS.map((p) => (
            <button
              key={p.value}
              onClick={() => onChange('position', p.value)}
              className={clsx(
                'px-3 py-2 rounded-lg text-sm font-medium border transition-all',
                config.position === p.value
                  ? 'border-brand-500 bg-brand-500/15 text-brand-400'
                  : 'border-white/10 bg-white/5 text-gray-400 hover:border-white/20 hover:text-white'
              )}
            >
              {p.label}
            </button>
          ))}
        </div>

        <Label text="Primary Colour" className="mt-4" />
        <div className="flex items-center gap-3">
          <div className="flex gap-2 flex-wrap">
            {PRESET_COLORS.map((c) => (
              <button
                key={c}
                onClick={() => onChange('primaryColor', c)}
                style={{ backgroundColor: c }}
                className={clsx(
                  'w-7 h-7 rounded-full transition-all',
                  config.primaryColor === c
                    ? 'ring-2 ring-white ring-offset-2 ring-offset-gray-900 scale-110'
                    : 'hover:scale-105'
                )}
                title={c}
              />
            ))}
          </div>
          <input
            type="color"
            value={config.primaryColor}
            onChange={(e) => onChange('primaryColor', e.target.value)}
            className="w-8 h-8 rounded-lg border border-white/15 bg-transparent cursor-pointer"
            title="Custom colour"
          />
        </div>

        <Label text="Theme" className="mt-4" />
        <div className="grid grid-cols-2 gap-2">
          {['dark', 'light'].map((t) => (
            <button
              key={t}
              onClick={() => onChange('theme', t)}
              className={clsx(
                'px-3 py-2 rounded-lg text-sm font-medium border transition-all capitalize',
                config.theme === t
                  ? 'border-brand-500 bg-brand-500/15 text-brand-400'
                  : 'border-white/10 bg-white/5 text-gray-400 hover:border-white/20 hover:text-white'
              )}
            >
              {t}
            </button>
          ))}
        </div>
      </Section>

      {/* Speech */}
      <Section title="Speech Settings">
        <Label text="Language" />
        <select
          value={config.language}
          onChange={(e) => onChange('language', e.target.value)}
          className={inputClass}
        >
          {LANGUAGES.map((l) => (
            <option key={l.value} value={l.value}>{l.label}</option>
          ))}
        </select>

        <Label text={`Reading Speed — ${config.speechRate}×`} className="mt-4" />
        <input
          type="range"
          min={0.5} max={2} step={0.1}
          value={config.speechRate}
          onChange={(e) => onChange('speechRate', parseFloat(e.target.value))}
          className="w-full accent-brand-500"
        />
        <div className="flex justify-between text-xs text-gray-600 mt-1">
          <span>0.5× Slow</span><span>1× Normal</span><span>2× Fast</span>
        </div>

        <Label text={`Pitch — ${config.speechPitch}`} className="mt-4" />
        <input
          type="range"
          min={0.5} max={2} step={0.1}
          value={config.speechPitch}
          onChange={(e) => onChange('speechPitch', parseFloat(e.target.value))}
          className="w-full accent-brand-500"
        />
      </Section>

      {/* Behaviour */}
      <Section title="Behaviour">
        <label className="flex items-center gap-3 cursor-pointer group">
          <div
            onClick={() => onChange('autoDetect', !config.autoDetect)}
            className={clsx(
              'relative w-10 h-6 rounded-full transition-colors cursor-pointer',
              config.autoDetect ? 'bg-brand-500' : 'bg-white/15'
            )}
          >
            <div className={clsx(
              'absolute top-1 w-4 h-4 rounded-full bg-white shadow transition-transform',
              config.autoDetect ? 'translate-x-5' : 'translate-x-1'
            )} />
          </div>
          <div>
            <p className="text-sm font-medium text-white">Auto-detect Recipe</p>
            <p className="text-xs text-gray-500">Reads Schema.org/Recipe markup automatically</p>
          </div>
        </label>
      </Section>
    </div>
  );
}

function Section({ title, children }) {
  return (
    <div className="p-5 rounded-2xl bg-white/[0.04] border border-white/8">
      <h3 className="text-sm font-semibold text-white mb-4 uppercase tracking-wider">{title}</h3>
      {children}
    </div>
  );
}

function Label({ text, hint, className }) {
  return (
    <div className={clsx('mb-1.5', className)}>
      <span className="text-sm font-medium text-gray-300">{text}</span>
      {hint && <p className="text-xs text-gray-500 mt-0.5">{hint}</p>}
    </div>
  );
}

const inputClass =
  'w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2.5 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-brand-500/60 focus:ring-1 focus:ring-brand-500/30 transition-colors';
