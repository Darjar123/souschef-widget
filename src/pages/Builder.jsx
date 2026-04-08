import React, { useState, useCallback } from 'react';
import ConfigPanel from '../components/builder/ConfigPanel.jsx';
import PreviewPane from '../components/builder/PreviewPane.jsx';
import EmbedCodePanel from '../components/builder/EmbedCodePanel.jsx';

export const DEFAULT_CONFIG = {
  proxyUrl: '',
  position: 'bottom-right',
  primaryColor: '#f97316',
  speechRate: 0.9,
  speechPitch: 1.0,
  language: 'en-US',
  autoDetect: true,
  theme: 'dark',
};

export default function Builder() {
  const [config, setConfig] = useState(DEFAULT_CONFIG);
  const [tab, setTab] = useState('configure'); // 'configure' | 'embed'

  const updateConfig = useCallback((key, value) => {
    setConfig((prev) => ({ ...prev, [key]: value }));
  }, []);

  return (
    <div className="pt-16 min-h-screen flex flex-col">
      {/* Page header */}
      <div className="border-b border-white/8 bg-gray-950/80 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <h1 className="text-2xl font-bold text-white">Widget Builder</h1>
          <p className="text-gray-400 text-sm mt-1">
            Configure your cooking assistant widget and get the embed code.
          </p>
        </div>
        {/* Tab switcher */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex gap-1 pb-px">
          {[
            { id: 'configure', label: 'Configure' },
            { id: 'embed', label: 'Get Embed Code' },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
                tab === t.id
                  ? 'border-brand-500 text-brand-400'
                  : 'border-transparent text-gray-500 hover:text-gray-300'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Body */}
      <div className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {tab === 'configure' ? (
          <div className="grid lg:grid-cols-[380px_1fr] gap-8 items-start">
            <ConfigPanel config={config} onChange={updateConfig} />
            <PreviewPane config={config} />
          </div>
        ) : (
          <EmbedCodePanel config={config} />
        )}
      </div>
    </div>
  );
}
