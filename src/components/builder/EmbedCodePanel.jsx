import React, { useState } from 'react';
import { Copy, Check, Terminal, Server, ExternalLink, AlertCircle } from 'lucide-react';
import clsx from 'clsx';

export default function EmbedCodePanel({ config }) {
  const [copied, setCopied] = useState(null);

  const scriptTag = generateScriptTag(config);
  const proxyCode = generateProxyCode();

  const copy = (text, id) => {
    navigator.clipboard.writeText(text);
    setCopied(id);
    setTimeout(() => setCopied(null), 2000);
  };

  return (
    <div className="max-w-3xl space-y-8">
      {/* Warning if no proxy set */}
      {!config.proxyUrl && (
        <div className="flex items-start gap-3 p-4 rounded-xl bg-yellow-500/10 border border-yellow-500/25 text-yellow-300">
          <AlertCircle size={18} className="shrink-0 mt-0.5" />
          <div className="text-sm">
            <p className="font-semibold mb-1">No proxy URL configured</p>
            <p className="text-yellow-400/70">
              The widget needs a proxy server to call the Claude AI. Go back to{' '}
              <strong>Configure</strong> and add your proxy URL, or follow the guide below to
              deploy one.
            </p>
          </div>
        </div>
      )}

      {/* Step 1 — Deploy proxy */}
      <section>
        <StepHeader number="1" title="Deploy the AI Proxy" icon={Server} />
        <p className="text-gray-400 text-sm mb-4">
          The widget never calls Claude directly — your API key stays on your server. Deploy
          this simple proxy as a serverless function (Vercel, Netlify, or a Node.js server).
        </p>
        <CodeBlock id="proxy" code={proxyCode} onCopy={() => copy(proxyCode, 'proxy')} copied={copied === 'proxy'} language="js" />
        <div className="mt-3 flex flex-wrap gap-3">
          <DeployBadge label="Deploy to Vercel" href="https://vercel.com/new" />
          <DeployBadge label="Deploy to Netlify" href="https://app.netlify.com" />
        </div>
        <p className="text-xs text-gray-600 mt-3">
          Set <code className="text-brand-400">CLAUDE_API_KEY</code> as an environment variable
          in your deployment dashboard.
        </p>
      </section>

      {/* Step 2 — Embed */}
      <section>
        <StepHeader number="2" title="Add the Script Tag" icon={Terminal} />
        <p className="text-gray-400 text-sm mb-4">
          Paste this tag just before <code className="text-brand-400">&lt;/body&gt;</code> on any
          recipe page. The widget will auto-detect the recipe and activate.
        </p>
        <CodeBlock id="script" code={scriptTag} onCopy={() => copy(scriptTag, 'script')} copied={copied === 'script'} language="html" />
      </section>

      {/* Step 3 — Done */}
      <section>
        <StepHeader number="3" title="That's It!" icon={Check} />
        <div className="p-5 rounded-2xl bg-white/[0.04] border border-white/8 text-sm text-gray-400 leading-relaxed">
          The widget will appear on every page that contains{' '}
          <code className="text-brand-400">application/ld+json</code> Schema.org Recipe markup.
          It also detects popular WordPress recipe plugins (WP Recipe Maker, Tasty Recipes,
          Recipe Card Blocks).
          {config.autoDetect ? (
            <p className="mt-2 text-green-400">✓ Auto-detect is enabled in your configuration.</p>
          ) : (
            <p className="mt-2 text-yellow-400">
              ⚠ Auto-detect is disabled. You can call{' '}
              <code className="text-brand-400">window.SousChef.load()</code> manually.
            </p>
          )}
        </div>
      </section>

      {/* Config summary */}
      <section>
        <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-3">
          Your current configuration
        </h3>
        <div className="grid sm:grid-cols-2 gap-3">
          {[
            { label: 'Position', value: config.position },
            { label: 'Theme', value: config.theme },
            { label: 'Language', value: config.language },
            { label: 'Speech Rate', value: `${config.speechRate}×` },
            { label: 'Primary Colour', value: config.primaryColor },
            { label: 'Proxy URL', value: config.proxyUrl || 'Not set' },
          ].map((item) => (
            <div key={item.label} className="flex items-center gap-3 p-3 rounded-lg bg-white/[0.03] border border-white/8">
              <span className="text-xs text-gray-500 min-w-[110px]">{item.label}</span>
              <span className="text-sm text-white font-mono truncate">{item.value}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

function StepHeader({ number, title, icon: Icon }) {
  return (
    <div className="flex items-center gap-3 mb-4">
      <div className="w-8 h-8 rounded-lg bg-brand-500/15 border border-brand-500/30 flex items-center justify-center text-brand-400 font-bold text-sm">
        {number}
      </div>
      <h3 className="text-lg font-semibold text-white">{title}</h3>
    </div>
  );
}

function CodeBlock({ code, onCopy, copied, language }) {
  return (
    <div className="relative rounded-xl bg-gray-900 border border-white/10 overflow-hidden">
      <div className="flex items-center justify-between px-4 py-2.5 bg-white/[0.03] border-b border-white/8">
        <span className="text-xs text-gray-500 font-mono">{language}</span>
        <button
          onClick={onCopy}
          className="flex items-center gap-1.5 text-xs text-gray-400 hover:text-white transition-colors"
        >
          {copied ? <Check size={13} className="text-green-400" /> : <Copy size={13} />}
          {copied ? 'Copied!' : 'Copy'}
        </button>
      </div>
      <pre className="p-4 text-sm text-gray-300 overflow-x-auto leading-relaxed">
        <code>{code}</code>
      </pre>
    </div>
  );
}

function DeployBadge({ label, href }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-sm text-gray-300 hover:bg-white/10 hover:text-white transition-colors"
    >
      {label}
      <ExternalLink size={12} />
    </a>
  );
}

function generateScriptTag(config) {
  const attrs = [
    `  src="https://cdn.souschef.io/widget/cooking-assistant-widget.js"`,
    config.proxyUrl ? `  data-proxy-url="${config.proxyUrl}"` : null,
    `  data-position="${config.position}"`,
    `  data-color="${config.primaryColor}"`,
    `  data-theme="${config.theme}"`,
    `  data-language="${config.language}"`,
    `  data-speech-rate="${config.speechRate}"`,
    `  data-speech-pitch="${config.speechPitch}"`,
    config.autoDetect ? null : `  data-auto-detect="false"`,
  ]
    .filter(Boolean)
    .join('\n');

  return `<script\n${attrs}\n></script>`;
}

function generateProxyCode() {
  return `// proxy/claude.js  (Vercel / Netlify / Express route)
export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();

  const { question, recipeName, ingredients } = req.body;

  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'x-api-key': process.env.CLAUDE_API_KEY,
      'anthropic-version': '2023-06-01',
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      model: 'claude-sonnet-4-6',
      max_tokens: 512,
      system: \`You are a cooking assistant for "\${recipeName}".
Ingredients: \${ingredients?.join(', ')}.
Answer questions about where to find ingredients, substitutions, and preparation tips.
Keep answers to 2-4 sentences.\`,
      messages: [{ role: 'user', content: question }],
    }),
  });

  const data = await response.json();
  res.json({ answer: data.content?.[0]?.text ?? 'No response.' });
}`;
}
