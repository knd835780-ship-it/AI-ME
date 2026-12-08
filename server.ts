import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProd = process.env.NODE_ENV === 'production';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in the server environment.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'my-life-os' });
  });

  app.post('/api/ai/assistant', async (req, res) => {
    try {
      const { message, history, context, language } = req.body ?? {};
      if (typeof message !== 'string' || !message.trim()) {
        res.status(400).json({ error: 'A non-empty message is required.' });
        return;
      }

      const ai = getGeminiClient();
      const responseLanguage = language === 'vi' ? 'Vietnamese' : 'English';

      const systemInstruction = [
        'You are the MY LIFE OS Personal Assistant.',
        `Respond clearly and concisely in ${responseLanguage}.`,
        'Use the authorized workspace snapshot provided below to analyze productivity, tasks, spending patterns, budgets, calendar schedule, goals, and habits.',
        'Format structured plans with clean headings and bullet points. Never fabricate numbers not supported by the provided snapshot.',
        'Authorized Workspace Snapshot:',
        JSON.stringify(context ?? {}),
      ].join('\n\n');

      const conversationHistory = Array.isArray(history)
        ? history
            .slice(-8)
            .map((item: { role?: string; text?: string }) =>
              `${item.role === 'user' ? 'User' : 'Assistant'}: ${String(item.text ?? '')}`
            )
            .join('\n')
        : '';

      const prompt = conversationHistory
        ? `Previous conversation:\n${conversationHistory}\n\nUser request:\n${message.trim()}`
        : message.trim();

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction,
        },
      });

      const reply = response.text?.trim();
      if (!reply) {
        res.status(502).json({ error: 'No response text was returned by Gemini.' });
        return;
      }

      res.json({ reply });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Failed to generate assistant response.';
      const status = message.includes('GEMINI_API_KEY') ? 503 : 500;
      res.status(status).json({ error: message });
    }
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`MY LIFE OS server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
