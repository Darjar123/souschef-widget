/**
 * SousChef AI Proxy Server
 *
 * A lightweight Express server that proxies ingredient AI queries to the
 * Claude API. Deploy this (or an equivalent serverless function) alongside
 * your recipe site so your API key never appears in frontend code.
 *
 * Usage:
 *   CLAUDE_API_KEY=sk-ant-... node server/index.js
 *
 * Or with a .env file (requires dotenv):
 *   npm install dotenv
 *   node -r dotenv/config server/index.js
 */

import express from 'express';
import cors from 'cors';

const app = express();
const PORT = process.env.PORT || 3001;
const API_KEY = process.env.CLAUDE_API_KEY || '';
const MODEL = process.env.CLAUDE_MODEL || 'claude-sonnet-4-6';

// ─── Middleware ───────────────────────────────────────────────────────────────

app.use(express.json({ limit: '16kb' }));

// Allow requests from the builder dev server and any origin when in production.
app.use(
  cors({
    origin: (origin, cb) => {
      const allowed = [
        'http://localhost:3000',
        process.env.ALLOWED_ORIGIN,
      ].filter(Boolean);
      // Allow server-to-server or any configured origin.
      if (!origin || allowed.includes(origin) || process.env.NODE_ENV === 'production') {
        cb(null, true);
      } else {
        cb(new Error(`CORS: origin ${origin} not allowed`));
      }
    },
    methods: ['POST', 'OPTIONS'],
  })
);

// ─── Health check ─────────────────────────────────────────────────────────────

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', model: MODEL, keyConfigured: Boolean(API_KEY) });
});

// ─── Claude proxy endpoint ────────────────────────────────────────────────────

app.post('/api/claude', async (req, res) => {
  const { question, recipeName, ingredients } = req.body;

  if (!question || typeof question !== 'string') {
    return res.status(400).json({ error: 'Missing or invalid "question" field.' });
  }

  if (!API_KEY) {
    return res.status(503).json({
      error: 'Claude API key is not configured on the server. Set the CLAUDE_API_KEY environment variable.',
    });
  }

  const system = buildSystemPrompt(
    (recipeName || 'this recipe').substring(0, 200),
    Array.isArray(ingredients) ? ingredients.slice(0, 30).map(String) : []
  );

  try {
    const claudeRes = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'x-api-key': API_KEY,
        'anthropic-version': '2023-06-01',
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        model: MODEL,
        max_tokens: 512,
        system,
        messages: [{ role: 'user', content: question.substring(0, 1000) }],
      }),
    });

    if (!claudeRes.ok) {
      const err = await claudeRes.text();
      console.error('Claude API error:', claudeRes.status, err);
      return res.status(502).json({ error: 'Upstream AI error. Please try again.' });
    }

    const data = await claudeRes.json();
    const answer = data.content?.[0]?.text ?? 'No response received.';

    return res.json({ answer });
  } catch (err) {
    console.error('Proxy error:', err.message);
    return res.status(502).json({ error: 'Could not reach the AI service.' });
  }
});

// ─── Helpers ─────────────────────────────────────────────────────────────────

function buildSystemPrompt(recipeName, ingredients) {
  const list = ingredients.length
    ? ingredients.join(', ')
    : 'not listed';

  return `You are a helpful and friendly cooking assistant helping someone prepare "${recipeName}".
The recipe uses these ingredients: ${list}.

Answer questions about:
- Where to buy or find specific ingredients (grocery stores, specialty shops, online retailers)
- Ingredient substitutions and swaps
- How to prepare, handle, or store ingredients
- Allergy-friendly or dietary alternatives

Keep answers concise (2–4 sentences), practical, and encouraging. If unsure about the user's region, give general guidance.`;
}

// ─── Start server ─────────────────────────────────────────────────────────────

app.listen(PORT, () => {
  console.log(`\n🍳 SousChef proxy server running on http://localhost:${PORT}`);
  console.log(`   API key configured: ${Boolean(API_KEY) ? '✓' : '✗ (set CLAUDE_API_KEY)'}`);
  console.log(`   Health check: http://localhost:${PORT}/health\n`);
});
