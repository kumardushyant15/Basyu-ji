import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, LiveServerMessage, Modality } from '@google/genai';
import { WebSocket, WebSocketServer } from 'ws';
import {
  APP_VERSION,
  DEFAULT_BASYU_SETTINGS,
  VOICE_PRESETS,
  buildBasyuSystemInstruction,
  buildMultiTurnChatPrompt,
  sanitizeHistory,
  type BasyuSettings,
} from './src/lib/basyuConfig.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

// Dedicated module-scope clients following @google/genai v1beta rules
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const liveAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const audioAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

function hasApiKey(): boolean {
  return Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim().length > 0);
}

interface VoiceCatalogItem {
  id: string;
  display_name: string;
  description: string;
  gender: string;
  language_code: string;
  accent: string;
  pitch: string;
}

const FALLBACK_VOICES: VoiceCatalogItem[] = VOICE_PRESETS.map((p) => ({
  id: p.voiceName,
  display_name: `${p.voiceName} (${p.label})`,
  description: p.toneSummary,
  gender: p.role,
  language_code: 'hi-IN / en-IN',
  accent: 'Indian Hinglish style',
  pitch: p.role === 'female' ? 'medium-high' : 'medium-low',
}));

function mergeSettings(raw: unknown): BasyuSettings {
  if (!raw || typeof raw !== 'object') return DEFAULT_BASYU_SETTINGS;
  const obj = raw as Partial<BasyuSettings>;
  const dialect =
    obj.dialect === 'rajasthani-hinglish' ||
    obj.dialect === 'casual-hinglish' ||
    obj.dialect === 'hindi-english'
      ? obj.dialect
      : DEFAULT_BASYU_SETTINGS.dialect;
  const voiceRole =
    obj.voiceRole === 'male' || obj.voiceRole === 'female'
      ? obj.voiceRole
      : DEFAULT_BASYU_SETTINGS.voiceRole;
  const wakeLang =
    obj.wakeLang === 'hi-IN' || obj.wakeLang === 'en-IN'
      ? obj.wakeLang
      : DEFAULT_BASYU_SETTINGS.wakeLang;
  const backgroundPresetId =
    obj.backgroundPresetId === 'couple' ||
    obj.backgroundPresetId === 'jeep' ||
    obj.backgroundPresetId === 'custom'
      ? obj.backgroundPresetId
      : DEFAULT_BASYU_SETTINGS.backgroundPresetId;
  const backgroundFocus =
    obj.backgroundFocus === 'top' ||
    obj.backgroundFocus === 'center' ||
    obj.backgroundFocus === 'bottom'
      ? obj.backgroundFocus
      : DEFAULT_BASYU_SETTINGS.backgroundFocus;
  return {
    ...DEFAULT_BASYU_SETTINGS,
    ...obj,
    dialect,
    voiceRole,
    wakeLang,
    backgroundPresetId,
    backgroundFocus,
    backgroundVisible:
      typeof obj.backgroundVisible === 'boolean'
        ? obj.backgroundVisible
        : DEFAULT_BASYU_SETTINGS.backgroundVisible,
    backgroundDim:
      typeof obj.backgroundDim === 'number'
        ? Math.min(85, Math.max(25, Math.round(obj.backgroundDim)))
        : DEFAULT_BASYU_SETTINGS.backgroundDim,
    wakePhrase:
      typeof obj.wakePhrase === 'string' && obj.wakePhrase.trim()
        ? obj.wakePhrase.trim().slice(0, 48)
        : DEFAULT_BASYU_SETTINGS.wakePhrase,
    selectedVoiceName:
      typeof obj.selectedVoiceName === 'string' && obj.selectedVoiceName.trim()
        ? obj.selectedVoiceName.trim()
        : DEFAULT_BASYU_SETTINGS.selectedVoiceName,
    warmth:
      typeof obj.warmth === 'number'
        ? Math.min(5, Math.max(1, obj.warmth))
        : DEFAULT_BASYU_SETTINGS.warmth,
    pace:
      typeof obj.pace === 'number'
        ? Math.min(5, Math.max(1, obj.pace))
        : DEFAULT_BASYU_SETTINGS.pace,
    laughFrequency:
      typeof obj.laughFrequency === 'number'
        ? Math.min(5, Math.max(1, obj.laughFrequency))
        : DEFAULT_BASYU_SETTINGS.laughFrequency,
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '4mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      version: APP_VERSION,
      liveReady: hasApiKey(),
    });
  });

  app.get('/api/voices', async (req, res) => {
    if (!hasApiKey()) {
      res.json({
        source: 'curated',
        voices: FALLBACK_VOICES,
        note: 'Using curated Basyu voices. Configure GEMINI_API_KEY in Settings > Secrets to browse all live preset voices.',
      });
      return;
    }

    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const gender = typeof req.query.gender === 'string' ? req.query.gender.trim().toLowerCase() : '';
    const lang = typeof req.query.lang === 'string' ? req.query.lang.trim() : '';

    try {
      const result = await liveAi.voices.list({
        type: ['prebuilt'],
        page_size: 80,
        ...(search ? { search } : {}),
        ...(gender === 'male' || gender === 'female' ? { gender: [gender] } : {}),
        ...(lang && lang !== 'all' ? { language_code: [lang] } : {}),
      });

      const voices: VoiceCatalogItem[] = (result.voices ?? [])
        .map((v) => ({
          id: v.id ?? '',
          display_name: v.display_name ?? v.id ?? 'Voice',
          description: v.description ?? '',
          gender: v.gender ?? '',
          language_code: v.language_code ?? '',
          accent: v.accent ?? '',
          pitch: v.pitch ?? '',
        }))
        .filter((v) => Boolean(v.id));

      res.json({
        source: 'live',
        voices: voices.length > 0 ? voices : FALLBACK_VOICES,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to fetch live voices.';
      res.json({
        source: 'curated',
        voices: FALLBACK_VOICES,
        note: `Showing curated voices (${message.slice(0, 120)}).`,
      });
    }
  });

  app.post('/api/tts', async (req, res) => {
    if (!hasApiKey()) {
      res.status(503).json({
        error: 'Voice synthesis needs a Gemini API key in Settings > Secrets.',
      });
      return;
    }

    const body = req.body ?? {};
    const text =
      typeof body.text === 'string' && body.text.trim()
        ? body.text.trim().slice(0, 420)
        : 'Haan bolo na, |accha| batao kya chal raha hai aaj? Main yahin hoon.';
    const voice =
      typeof body.voice === 'string' && body.voice.trim()
        ? body.voice.trim()
        : DEFAULT_BASYU_SETTINGS.selectedVoiceName;
    const style =
      typeof body.style === 'string' && body.style.trim()
        ? body.style.trim().slice(0, 260)
        : 'Warm, relaxed young Indian friend speaking casual Hinglish with gentle pauses';

    try {
      const interaction = await audioAi.interactions.create({
        model: 'gemini-3.8-flash-tts',
        input: [
          {
            type: 'text',
            text,
            annotations: [
              {
                type: 'speech_metadata',
                style,
              },
            ],
          },
        ],
        response_format: { type: 'audio' },
        generation_config: {
          speech_config: {
            speakers: [
              {
                speaker: 'Basyu',
                voice,
              },
            ],
          },
        },
        store: false,
      });

      const audioData = interaction.output_audio?.data;
      if (!audioData) {
        const liteInteraction = await audioAi.interactions.create({
          model: 'gemini-3.8-flash-lite-tts',
          input: [
            {
              type: 'text',
              text: text.replace(/\|/g, '').replace(/<[^>]+>/g, ''),
              annotations: [{ type: 'speech_metadata', style }],
            },
          ],
          response_format: { type: 'audio' },
          generation_config: {
            speech_config: [{ language: 'en-IN', voice }],
          },
          store: false,
        });

        const liteAudio = liteInteraction.output_audio?.data;
        if (!liteAudio) {
          res.status(502).json({ error: 'No audio returned for this voice preview.' });
          return;
        }
        res.json({ ok: true, audioBase64: liteAudio, mimeType: 'audio/wav', voice });
        return;
      }

      res.json({ ok: true, audioBase64: audioData, mimeType: 'audio/wav', voice });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'TTS preview failed.';
      try {
        const liteInteraction = await audioAi.interactions.create({
          model: 'gemini-3.8-flash-lite-tts',
          input: [
            {
              type: 'text',
              text: text.replace(/\|/g, '').replace(/<[^>]+>/g, ''),
              annotations: [{ type: 'speech_metadata', style }],
            },
          ],
          response_format: { type: 'audio' },
          generation_config: {
            speech_config: [{ language: 'en-IN', voice }],
          },
          store: false,
        });
        const liteAudio = liteInteraction.output_audio?.data;
        if (liteAudio) {
          res.json({ ok: true, audioBase64: liteAudio, mimeType: 'audio/wav', voice });
          return;
        }
      } catch {
        // Ignore fallback failure and return original error cleanly
      }
      res.status(500).json({ error: `Could not generate voice preview: ${msg.slice(0, 180)}` });
    }
  });

  app.post('/api/chat', async (req, res) => {
    if (!hasApiKey()) {
      res.status(503).json({
        error: 'Live reply needs a Gemini API key in Settings > Secrets.',
      });
      return;
    }

    const body = req.body ?? {};
    const message = typeof body.message === 'string' ? body.message.trim() : '';
    if (!message) {
      res.status(400).json({ error: 'Message cannot be empty.' });
      return;
    }

    const settings = mergeSettings(body.settings);
    const systemInstruction = buildBasyuSystemInstruction(settings);
    const recentHistory = sanitizeHistory(body.history);
    const prompt = buildMultiTurnChatPrompt(recentHistory, message, 8);

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: prompt,
        system_instruction: systemInstruction,
        generation_config: { thinking_level: 'low' },
        store: false,
      });

      const fallbackReply =
        settings.voiceRole === 'male'
          ? 'Haan bhai bolo na, main sun raha hoon.'
          : 'Haan bolo na, main sun rahi hoon.';
      res.json({
        ok: true,
        reply: interaction.output_text?.trim() || fallbackReply,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Chat request failed.';
      res.status(500).json({ error: `Could not reply right now: ${msg.slice(0, 180)}` });
    }
  });

  // Serve public assets including uploaded voice notes with HTTP byte ranges for seeking
  app.use(
    '/assets',
    express.static(path.resolve(__dirname, 'public/assets'), {
      acceptRanges: true,
      maxAge: '1h',
    })
  );

  const server = http.createServer(app);

  // WebSocket bridge for Gemini Live API (/live)
  const wss = new WebSocketServer({ server, path: '/live' });

  wss.on('connection', (clientWs: WebSocket) => {
    let liveSession: Awaited<ReturnType<typeof liveAi.live.connect>> | null = null;
    let isClosing = false;
    let setupStarted = false;

    const safeSend = (payload: Record<string, unknown>) => {
      if (clientWs.readyState === WebSocket.OPEN) {
        clientWs.send(JSON.stringify(payload));
      }
    };

    const pingInterval = setInterval(() => {
      if (clientWs.readyState === WebSocket.OPEN) {
        clientWs.ping();
      }
    }, 20000);

    const closeLive = () => {
      if (isClosing) return;
      isClosing = true;
      clearInterval(pingInterval);
      try {
        liveSession?.close();
      } catch {
        // Ignore already-closed session errors
      }
      liveSession = null;
    };

    const connectGeminiLive = async (rawSettings: unknown, greetingHint?: string) => {
      if (setupStarted) return;
      setupStarted = true;

      if (!hasApiKey()) {
        safeSend({
          type: 'error',
          fatal: true,
          code: 4001,
          error: 'Gemini API key is not configured. Check Settings > Secrets.',
        });
        clientWs.close(4001, 'Missing API key');
        return;
      }

      const settings = mergeSettings(rawSettings);
      const baseInstruction = buildBasyuSystemInstruction(settings);
      const systemInstruction = greetingHint
        ? `${baseInstruction} Recent context before reconnecting: ${greetingHint.slice(0, 600)}`
        : baseInstruction;

      try {
        const session = await liveAi.live.connect({
          model: 'gemini-4-live',
          config: {
            responseModalities: [Modality.AUDIO],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: {
                  voiceName: settings.selectedVoiceName,
                },
              },
            },
            inputAudioTranscription: {},
            outputAudioTranscription: {},
            systemInstruction,
          },
          callbacks: {
            onmessage: (message: LiveServerMessage) => {
              const content = message.serverContent;
              if (content?.inputTranscription?.text) {
                safeSend({
                  type: 'inputTranscript',
                  text: content.inputTranscription.text,
                });
              }
              if (content?.outputTranscription?.text) {
                safeSend({
                  type: 'outputTranscript',
                  text: content.outputTranscription.text,
                });
              }
              for (const part of content?.modelTurn?.parts ?? []) {
                if (part.inlineData?.data) {
                  safeSend({
                    type: 'audio',
                    audio: part.inlineData.data,
                  });
                }
              }
              if (content?.interrupted) {
                safeSend({ type: 'interrupted' });
              }
              if (content?.turnComplete) {
                safeSend({ type: 'turnComplete' });
              }
            },
            onerror: (event) => {
              const errMsg =
                event instanceof Error
                  ? event.message
                  : typeof (event as { message?: string })?.message === 'string'
                    ? (event as { message: string }).message
                    : 'Live voice connection encountered an error.';
              safeSend({ type: 'error', fatal: false, error: errMsg });
            },
            onclose: (event) => {
              const closeCode = typeof event?.code === 'number' ? event.code : 1000;
              safeSend({
                type: 'sessionClosed',
                code: closeCode,
                reason: event?.reason || 'Session ended',
              });
              if (!isClosing && clientWs.readyState === WebSocket.OPEN) {
                clientWs.close(closeCode >= 1000 && closeCode <= 4999 ? closeCode : 1000);
              }
            },
          },
        });

        if (isClosing) {
          session.close();
          return;
        }

        liveSession = session;
        safeSend({
          type: 'ready',
          voiceName: settings.selectedVoiceName,
          version: APP_VERSION,
        });
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unable to start Gemini Live session.';
        safeSend({
          type: 'error',
          fatal: false,
          error: msg.slice(0, 220),
        });
        if (clientWs.readyState === WebSocket.OPEN) {
          clientWs.close(1011, 'Upstream live error');
        }
      }
    };

    clientWs.on('message', (raw) => {
      try {
        const msg = JSON.parse(raw.toString()) as {
          type?: string;
          settings?: unknown;
          contextHint?: string;
          audio?: string;
          text?: string;
        };

        if (msg.type === 'setup') {
          void connectGeminiLive(msg.settings, msg.contextHint);
          return;
        }

        if (msg.type === 'ping') {
          safeSend({ type: 'pong', ts: Date.now() });
          return;
        }

        if (!liveSession) return;

        if (msg.type === 'audio' && typeof msg.audio === 'string' && msg.audio.length > 0) {
          liveSession.sendRealtimeInput({
            audio: {
              data: msg.audio,
              mimeType: 'audio/pcm;rate=16000',
            },
          });
          return;
        }

        if (msg.type === 'text' && typeof msg.text === 'string' && msg.text.trim()) {
          liveSession.sendRealtimeInput({
            text: msg.text.trim(),
          });
        }
      } catch {
        // Ignore malformed packets to keep live audio resilient
      }
    });

    clientWs.on('close', closeLive);
    clientWs.on('error', closeLive);
  });

  if (IS_PROD) {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);

    app.get('*', async (req, res, next) => {
      if (req.url.startsWith('/api/')) return next();
      try {
        const indexPath = path.resolve(__dirname, 'index.html');
        const template = fs.readFileSync(indexPath, 'utf-8');
        const html = await vite.transformIndexHtml(req.originalUrl, template);
        res.status(200).set({ 'Content-Type': 'text/html' }).end(html);
      } catch (e) {
        vite.ssrFixStacktrace(e as Error);
        next(e);
      }
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Basyu 0.0.2 server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Basyu server:', err);
  process.exit(1);
});
