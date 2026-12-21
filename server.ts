import 'dotenv/config';
import crypto from 'crypto';
import http from 'http';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import { retrieveDisasterKnowledge } from './src/data/disasterKnowledgeBase.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

const SUPPORTED_LANGUAGES: Record<string, string> = {
  en: 'English',
  hi: 'Hindi (हिंदी)',
  mr: 'Marathi (मराठी)',
  gu: 'Gujarati (ગુજરાતી)',
  bn: 'Bengali (বাংলা)',
  ta: 'Tamil (தமிழ்)',
  te: 'Telugu (తెలుగు)',
  kn: 'Kannada (ಕನ್ನಡ)',
  ml: 'Malayalam (മലയാളം)',
  pa: 'Punjabi (ਪੰਜਾਬੀ)',
};

let cachedAudioAiKey: string | null = null;
let cachedAudioAi: GoogleGenAI | null = null;

function getAudioGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  if (!cachedAudioAi || cachedAudioAiKey !== apiKey) {
    cachedAudioAiKey = apiKey;
    cachedAudioAi = new GoogleGenAI({
      apiKey,
      apiVersion: 'v1beta',
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
  }
  return cachedAudioAi;
}

type SmsProviderType = 'twilio' | 'msg91' | 'exotel' | 'webhook' | 'none';

interface SmsDeliveryRecord {
  id: string;
  timestamp: string;
  kind: 'sos' | 'alert';
  provider: SmsProviderType;
  mode: 'live' | 'demo';
  recipientCount: number;
  status: 'submitted' | 'demo-preview' | 'failed';
  locationLabel: string;
  summary: string;
}

const smsDeliveryHistory: SmsDeliveryRecord[] = [];

function recordSmsDelivery(entry: Omit<SmsDeliveryRecord, 'id' | 'timestamp'>) {
  smsDeliveryHistory.unshift({
    id: `sms-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    ...entry,
  });
  if (smsDeliveryHistory.length > 30) smsDeliveryHistory.length = 30;
}

function getSmsProvider(): SmsProviderType {
  if (
    process.env.TWILIO_ACCOUNT_SID?.trim() &&
    process.env.TWILIO_AUTH_TOKEN?.trim() &&
    process.env.TWILIO_FROM_NUMBER?.trim()
  ) {
    return 'twilio';
  }
  if (process.env.MSG91_AUTH_KEY?.trim()) {
    return 'msg91';
  }
  if (
    process.env.EXOTEL_API_KEY?.trim() &&
    process.env.EXOTEL_API_TOKEN?.trim() &&
    process.env.EXOTEL_SID?.trim()
  ) {
    return 'exotel';
  }
  if (process.env.SMS_PROVIDER_WEBHOOK_URL?.trim()) {
    return 'webhook';
  }
  return 'none';
}

function isBlockedHostname(hostname: string): boolean {
  const h = hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (h === 'localhost' || h === '::1' || h === '0.0.0.0' || h.endsWith('.local')) {
    return true;
  }
  const ipv4Match = h.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4Match) {
    const [, aStr, bStr] = ipv4Match;
    const a = Number(aStr);
    const b = Number(bStr);
    if (a === 10 || a === 127 || a === 0) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
  }
  return false;
}

function normalizeE164Phone(raw: string): string {
  const cleaned = raw.replace(/[^\d+]/g, '');
  if (!cleaned) return '';
  if (cleaned.startsWith('+')) return cleaned;
  // Default 10-digit Indian mobile numbers to +91 for SMS gateways
  if (cleaned.length === 10) return `+91${cleaned}`;
  return `+${cleaned}`;
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function safeString(value: unknown, maxLen = 1200): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

// Simple in-memory rate limiter for repeated SOS / relay requests
const rateBuckets = new Map<string, number[]>();
function createRateLimiter(maxRequests: number, windowMs: number) {
  return (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const key = `${req.path}:${req.ip || req.socket.remoteAddress || 'unknown'}`;
    const now = Date.now();
    const history = (rateBuckets.get(key) || []).filter((ts) => now - ts < windowMs);
    if (history.length >= maxRequests) {
      res.status(429).json({
        error: 'Too many requests in a short time. Please wait a minute before retrying, or call 112 directly for emergencies.',
      });
      return;
    }
    history.push(now);
    rateBuckets.set(key, history);
    next();
  };
}

const sosRateLimit = createRateLimiter(6, 60_000);
const transcribeRateLimit = createRateLimiter(20, 60_000);

// Admin authentication state (scrypt-hashed passcode + opaque in-memory Bearer sessions)
let claimedAdminHash: { salt: string; hash: string } | null = null;
const adminSessions = new Map<string, { actor: string; expiresAt: number }>();

function hashPasscode(passcode: string, salt?: string): { salt: string; hash: string } {
  const useSalt = salt || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(passcode, useSalt, 64).toString('hex');
  return { salt: useSalt, hash: derived };
}

function verifyPasscode(passcode: string): boolean {
  const envPass = process.env.ADMIN_PASSCODE?.trim();
  if (envPass) {
    const a = Buffer.from(passcode);
    const b = Buffer.from(envPass);
    if (a.length !== b.length) return false;
    return crypto.timingSafeEqual(a, b);
  }
  if (!claimedAdminHash) return false;
  const candidate = hashPasscode(passcode, claimedAdminHash.salt);
  return crypto.timingSafeEqual(
    Buffer.from(candidate.hash, 'hex'),
    Buffer.from(claimedAdminHash.hash, 'hex')
  );
}

function requireAdminAuth(req: express.Request, res: express.Response, next: express.NextFunction) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!token) {
    res.status(401).json({ error: 'Authorised administrator sign-in required.' });
    return;
  }
  const session = adminSessions.get(token);
  if (!session || session.expiresAt < Date.now()) {
    adminSessions.delete(token);
    res.status(401).json({ error: 'Session expired. Please sign in again.' });
    return;
  }
  (req as express.Request & { adminActor?: string }).adminActor = session.actor;
  next();
}

const app = express();
app.set('trust proxy', 1);

// Allow Capacitor Android WebView and configured origins to share this backend
const ALLOWED_CORS_ORIGINS = new Set([
  'https://localhost',
  'http://localhost',
  'capacitor://localhost',
  'http://localhost:3000',
  ...(process.env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
]);

app.use((req, res, next) => {
  const origin = req.headers.origin;
  if (origin && ALLOWED_CORS_ORIGINS.has(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PATCH,DELETE,OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization,X-Requested-With');
    if (req.method === 'OPTIONS') {
      res.sendStatus(204);
      return;
    }
  }
  next();
});
const ALLOWED_AUDIO_MIME_TYPES = new Set([
  'audio/webm',
  'audio/mp4',
  'audio/ogg',
  'audio/wav',
  'audio/x-wav',
  'audio/mpeg',
  'audio/mp3',
  'audio/aac',
]);

// Dedicated larger JSON parser strictly for recorded audio transcription payloads
app.post(
  '/api/assistant/transcribe',
  transcribeRateLimit,
  express.json({ limit: '6mb' }),
  async (req, res) => {
    try {
      const audioAi = getAudioGeminiClient();
      if (!audioAi) {
        res.status(503).json({
          error: 'Voice transcription requires GEMINI_API_KEY in Settings > Secrets.',
        });
        return;
      }

      const rawBase64 = typeof req.body?.audioBase64 === 'string' ? req.body.audioBase64.trim() : '';
      const rawMime = typeof req.body?.mimeType === 'string' ? req.body.mimeType.trim().toLowerCase() : 'audio/webm';
      const baseMime = rawMime.split(';')[0].trim();
      const langCode = safeString(req.body?.spokenLanguage, 8) || 'en';
      const langName = SUPPORTED_LANGUAGES[langCode] || 'English';

      if (!rawBase64 || rawBase64.length < 100) {
        res.status(400).json({ error: 'No audio was captured. Please hold or speak clearly and try again.' });
        return;
      }
      if (rawBase64.length > 5_500_000) {
        res.status(413).json({ error: 'Voice clip is too long. Please keep recordings under 45 seconds.' });
        return;
      }
      if (!ALLOWED_AUDIO_MIME_TYPES.has(baseMime)) {
        res.status(400).json({ error: `Unsupported audio format (${baseMime}).` });
        return;
      }

      const normalizedMime = baseMime === 'audio/x-wav' ? 'audio/wav' : baseMime;

      const interaction = await audioAi.interactions.create({
        model: 'gemini-3.5-transcribe',
        input: [
          {
            type: 'audio',
            data: rawBase64,
            mime_type: normalizedMime,
          },
          {
            type: 'text',
            text: `Transcribe the spoken audio accurately in its spoken script/language (hint: likely ${langName} or another Indian language/English). Return only the plain transcript text with no commentary or quotes.`,
          },
        ],
        store: false,
      });

      const transcript = (interaction.output_text || '').trim();
      if (!transcript) {
        res.status(200).json({ transcript: '' });
        return;
      }

      res.json({ transcript });
    } catch (err) {
      console.error('[SurakshaSetu /api/assistant/transcribe error]', err instanceof Error ? err.message : err);
      res.status(502).json({
        error: 'Could not transcribe the recording right now. Please try again or type your message.',
      });
    }
  }
);

app.use(express.json({ limit: '1mb' }));

// Health and capability status (never exposes secrets)
app.get('/api/health', (_req, res) => {
  const geminiConfigured = Boolean(
    process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'
  );
  const mapsConfigured = Boolean(getMapsApiKey());
  const smsProvider = getSmsProvider();
  res.json({
    ok: true,
    aiConfigured: geminiConfigured,
    ttsConfigured: geminiConfigured,
    mapsConfigured,
    smsConfigured: smsProvider !== 'none',
    smsProvider,
  });
});

const LANGUAGE_BCP47: Record<string, string> = {
  en: 'en-IN',
  hi: 'hi-IN',
  mr: 'mr-IN',
  gu: 'gu-IN',
  bn: 'bn-IN',
  ta: 'ta-IN',
  te: 'te-IN',
  kn: 'kn-IN',
  ml: 'ml-IN',
  pa: 'pa-IN',
};

const ttsRateLimit = createRateLimiter(25, 60_000);

// Server-side Google Gemini Text-to-Speech (gemini-3.8-flash-lite-tts via v1beta)
app.post('/api/assistant/tts', ttsRateLimit, async (req, res) => {
  try {
    const audioAi = getAudioGeminiClient();
    if (!audioAi) {
      res.status(503).json({ error: 'Gemini TTS requires GEMINI_API_KEY in Settings > Secrets.' });
      return;
    }

    const rawText = safeString(req.body?.text, 1000);
    const cleanText = rawText.replace(/[*#_`]/g, '').trim();
    if (!cleanText) {
      res.status(400).json({ error: 'Text is required for speech playback.' });
      return;
    }

    const langCode = safeString(req.body?.language, 8) || 'en';
    const bcp47 = LANGUAGE_BCP47[langCode] || 'en-IN';

    const interaction = await audioAi.interactions.create({
      model: 'gemini-3.8-flash-lite-tts',
      input: [
        {
          type: 'text',
          text: cleanText,
          annotations: [
            {
              type: 'speech_metadata',
              style: 'Calm, warm, reassuring, clear everyday tone suitable for community safety guidance',
            },
          ],
        },
      ],
      response_format: { type: 'audio' },
      generation_config: {
        speech_config: [
          {
            language: bcp47,
            voice: 'Kore',
          },
        ],
      },
      store: false,
    });

    const audio = interaction.output_audio;
    if (!audio?.data) {
      res.status(502).json({ error: 'No audio was returned by Gemini TTS.' });
      return;
    }

    res.json({
      audioBase64: audio.data,
      mimeType: 'audio/wav',
    });
  } catch (err) {
    console.error('[SurakshaSetu /api/assistant/tts error]', err instanceof Error ? err.message : err);
    res.status(502).json({ error: 'Unable to synthesize speech right now.' });
  }
});

// Server-side multilingual SurakshaSetu AI Assistant via Gemini Interactions API
app.post('/api/assistant', async (req, res) => {
  try {
    const message = safeString(req.body?.message, 1500);
    if (!message) {
      res.status(400).json({ error: 'Please enter or speak a message first.' });
      return;
    }

    const responseLangCode = safeString(req.body?.responseLanguage, 8) || 'en';
    const spokenLangCode = safeString(req.body?.spokenLanguage, 8) || responseLangCode;
    const responseLanguageName = SUPPORTED_LANGUAGES[responseLangCode] || 'English';
    const spokenLanguageName = SUPPORTED_LANGUAGES[spokenLangCode] || responseLanguageName;

    const locationContext = safeString(req.body?.locationContext, 300);
    const weatherContext = safeString(req.body?.weatherContext, 400);
    const hazardsContext = safeString(req.body?.hazardsContext, 1200);
    const emergencyContactsCount = Number(req.body?.emergencyContactsCount) || 0;
    const answerLength = req.body?.answerLength === 'detailed' ? 'detailed' : 'short';
    const accessibilityMode = Boolean(req.body?.accessibilityMode);

    // RAG Step: retrieve ranked official Indian disaster preparedness passages
    const ragResult = retrieveDisasterKnowledge(message, 3);
    const ragContextBlock =
      ragResult.passages.length > 0
        ? ragResult.passages
            .map(
              (p, i) =>
                `[SOURCE ${i + 1}] ${p.title} (${p.publisher}, ${p.section}): ${p.content}`
            )
            .join('\n\n')
        : 'No exact reference passage matched this query — provide careful general preparedness guidance and distinguish clearly that no official document was retrieved.';

    const rawHistory = Array.isArray(req.body?.history) ? req.body.history.slice(-6) : [];
    const historyLines = rawHistory
      .map((item: { role?: unknown; text?: unknown }) => {
        const role = item?.role === 'assistant' ? 'Assistant' : 'User';
        const text = safeString(item?.text, 500);
        return text ? `${role}: ${text}` : '';
      })
      .filter(Boolean)
      .join('\n');

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'The AI Assistant key is not configured yet in Settings > Secrets. Please add GEMINI_API_KEY to enable live AI guidance.',
      });
      return;
    }

    const styleGuidance = accessibilityMode
      ? 'ACCESSIBILITY / ELDERLY-FRIENDLY MODE: Use very short, clear sentences, everyday simple words, calm reassuring tone, and max 4 numbered action steps.'
      : answerLength === 'detailed'
      ? 'Provide thorough, well-structured guidance covering immediate steps, preparation, and follow-up precautions.'
      : 'Keep the reply concise, direct, and easy to scan in 3–5 short lines.';

    const systemInstruction = `You are SURAKSHA AI ("Your Intelligent Disaster Preparedness Companion"), part of SurakshaSetu ("Action to Precaution."), a specialised disaster preparedness and public safety assistant for India.

ACTIVE RESPONSE MODE: ${ragResult.mode}

CRITICAL LANGUAGE RULE:
- The user's input may be in ${spokenLanguageName} or any other Indian language.
- Always write your final response fields ("reply", "spokenText", "emergencyActionTip") in clear, simple, everyday ${responseLanguageName}.
- If the user wrote/spoke in a different language from ${responseLanguageName}, provide a concise accurate translation inside "translatedUserText". Otherwise set "translatedUserText" to "".

STYLE & ACCESSIBILITY:
- ${styleGuidance}

SAFETY, RAG & HONESTY RULES:
- Ground safety advice in the RETRIEVED OFFICIAL REFERENCE PASSAGES below wherever applicable. Do not invent official government notices or claim live warnings were retrieved unless shown in context.
- Clearly distinguish between official reference guidance, community/demo reports, and AI-generated general recommendations.
- Stay calm, supportive, and reassuring. Never use panic-inducing wording.
- When life-safety danger is possible, set "isUrgentEmergency" to true and mention India emergency helplines (112 All-in-One, 108 Ambulance, 101 Fire, 1078 NDMA Disaster).
- Never claim to dispatch emergency responders, diagnose medical conditions, or guarantee safety.
- Keep "spokenText" natural, concise (2–4 easy-to-listen sentences), without markdown symbols.

RETRIEVED OFFICIAL REFERENCE PASSAGES:
${ragContextBlock}

CURRENT VERIFIED APP CONTEXT:
- User Location: ${locationContext || 'Not yet provided'}
- Current Weather & AQI: ${weatherContext || 'Not available'}
- Nearby Risk Map Context: ${hazardsContext || 'No hazard context attached'}
- Saved Emergency Contacts on device: ${emergencyContactsCount}`;

    const promptInput = [
      historyLines ? `Recent conversation:\n${historyLines}` : '',
      `User message (${spokenLanguageName}): ${message}`,
    ]
      .filter(Boolean)
      .join('\n\n');

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: promptInput,
      system_instruction: systemInstruction,
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            reply: {
              type: 'string',
              description: 'Clear, calm, step-by-step response in the requested response language.',
            },
            spokenText: {
              type: 'string',
              description: 'Short, natural plain-text version suitable for text-to-speech playback.',
            },
            translatedUserText: {
              type: 'string',
              description: 'Translation of user message into response language if languages differed, else empty string.',
            },
            isUrgentEmergency: {
              type: 'boolean',
              description: 'True only if the user describes an active or immediate safety emergency.',
            },
            emergencyActionTip: {
              type: 'string',
              description: 'One concise immediate safety reminder or empty string.',
            },
          },
          required: ['reply', 'spokenText', 'translatedUserText', 'isUrgentEmergency', 'emergencyActionTip'],
        },
      },
    });

    const rawOutput = interaction.output_text?.trim() || '';
    let parsed: {
      reply?: string;
      spokenText?: string;
      translatedUserText?: string;
      isUrgentEmergency?: boolean;
      emergencyActionTip?: string;
    };

    try {
      parsed = JSON.parse(rawOutput);
    } catch {
      parsed = {
        reply: rawOutput || 'I am here to help. Please tell me your concern again or share your area.',
        spokenText: rawOutput.replace(/[*#_`]/g, '').slice(0, 320),
        translatedUserText: '',
        isUrgentEmergency: false,
        emergencyActionTip: '',
      };
    }

    res.json({
      reply: parsed.reply || 'Please stay calm and share a bit more detail so I can help you safely.',
      spokenText: parsed.spokenText || parsed.reply || '',
      translatedUserText: parsed.translatedUserText || '',
      isUrgentEmergency: Boolean(parsed.isUrgentEmergency),
      emergencyActionTip: parsed.emergencyActionTip || '',
      responseLanguage: responseLangCode,
      answerMode: ragResult.mode,
      sourceCitations: ragResult.citations,
      knowledgeConfidence: ragResult.citations.length > 0 ? 'grounded-official' : 'general-ai',
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Unable to reach AI Assistant right now.';
    console.error('[SurakshaSetu /api/assistant error]', message);
    res.status(502).json({
      error:
        'I could not connect to the AI service right now. If this is an emergency, please call 112 immediately.',
    });
  }
});

// Public SMS delivery history (masked counts only — no personal phone numbers exposed)
app.get('/api/alerts/history', (_req, res) => {
  res.json({ records: smsDeliveryHistory });
});

// Honest SMS / SOS dispatch endpoint (rate-limited; DEMO when no SMS provider configured)
app.post('/api/alerts/send', sosRateLimit, async (req, res) => {
  const message = safeString(req.body?.message, 600);
  const locationLabel = safeString(req.body?.locationLabel, 200);
  const mapUrl = safeString(req.body?.mapUrl, 300);
  const kind = req.body?.kind === 'sos' ? 'sos' : 'alert';
  const rawRecipients = Array.isArray(req.body?.recipients) ? req.body.recipients.slice(0, 10) : [];

  const recipients = rawRecipients
    .map((r: { name?: unknown; phone?: unknown; relationship?: unknown }) => ({
      name: safeString(r?.name, 80),
      phone: safeString(r?.phone, 24).replace(/[^\d+\s()-]/g, ''),
      relationship: safeString(r?.relationship, 40),
    }))
    .filter((r: { name: string; phone: string }) => r.name && r.phone);

  if (!message || recipients.length === 0) {
    res.status(400).json({
      error: 'Please provide a message and at least one valid emergency contact.',
    });
    return;
  }

  // Validate mapUrl scheme if provided
  const safeMapUrl =
    mapUrl && (mapUrl.startsWith('https://') || mapUrl.startsWith('http://')) ? mapUrl : '';

  const smsProvider = getSmsProvider();

  if (smsProvider === 'none') {
    const demoSummary =
      'Server SMS gateway is not configured yet. Use the one-tap "Open SMS" button beside any contact to send straight from your phone, or add Twilio / MSG91 / Exotel / Webhook credentials in Settings > Secrets.';
    recordSmsDelivery({
      kind,
      provider: 'none',
      mode: 'demo',
      recipientCount: recipients.length,
      status: 'demo-preview',
      locationLabel,
      summary: 'Prepared locally for direct Phone SMS (no server gateway configured).',
    });
    res.json({
      mode: 'demo',
      providerConfigured: false,
      delivered: false,
      kind,
      locationLabel,
      mapUrl: safeMapUrl,
      summary: demoSummary,
      results: recipients.map((r: { name: string; phone: string; relationship: string }) => ({
        name: r.name,
        phone: r.phone,
        relationship: r.relationship,
        status: 'demo-not-sent',
        detail: 'Ready for direct Phone SMS (no server SMS gateway connected)',
      })),
      processedAt: new Date().toISOString(),
    });
    return;
  }

  // Option 1: Twilio REST API
  if (smsProvider === 'twilio') {
    const sid = process.env.TWILIO_ACCOUNT_SID!.trim();
    const token = process.env.TWILIO_AUTH_TOKEN!.trim();
    const fromNumber = process.env.TWILIO_FROM_NUMBER!.trim();
    const authHeader = `Basic ${Buffer.from(`${sid}:${token}`).toString('base64')}`;
    const endpoint = `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(sid)}/Messages.json`;

    const results = await Promise.all(
      recipients.map(async (r: { name: string; phone: string; relationship: string }) => {
        const to = normalizeE164Phone(r.phone);
        if (!to) {
          return {
            name: r.name,
            phone: r.phone,
            relationship: r.relationship,
            status: 'failed',
            detail: 'Invalid phone number format',
          };
        }
        try {
          const body = new URLSearchParams({
            To: to,
            From: fromNumber,
            Body: message,
          });
          const upstream = await fetch(endpoint, {
            method: 'POST',
            headers: {
              Authorization: authHeader,
              'Content-Type': 'application/x-www-form-urlencoded',
            },
            body: body.toString(),
          });
          if (!upstream.ok) {
            return {
              name: r.name,
              phone: r.phone,
              relationship: r.relationship,
              status: 'failed',
              detail: 'Twilio rejected this recipient — check number format & account balance',
            };
          }
          return {
            name: r.name,
            phone: r.phone,
            relationship: r.relationship,
            status: 'sent',
            detail: 'SMS queued via Twilio',
          };
        } catch {
          return {
            name: r.name,
            phone: r.phone,
            relationship: r.relationship,
            status: 'failed',
            detail: 'Network error contacting Twilio',
          };
        }
      })
    );

    const anySent = results.some((item) => item.status === 'sent');
    const twilioSummary = anySent
      ? `Submitted via Twilio to ${results.filter((x) => x.status === 'sent').length} of ${results.length} contact(s).`
      : 'Twilio could not deliver to the selected contacts. Please use direct Call or Phone SMS.';
    recordSmsDelivery({
      kind,
      provider: 'twilio',
      mode: 'live',
      recipientCount: recipients.length,
      status: anySent ? 'submitted' : 'failed',
      locationLabel,
      summary: twilioSummary,
    });
    res.status(anySent ? 200 : 502).json({
      mode: 'live',
      providerConfigured: true,
      delivered: anySent,
      kind,
      locationLabel,
      mapUrl: safeMapUrl,
      summary: twilioSummary,
      results,
      processedAt: new Date().toISOString(),
    });
    return;
  }

  // Option 2: MSG91 (India)
  if (smsProvider === 'msg91') {
    const authKey = process.env.MSG91_AUTH_KEY!.trim();
    const senderId = process.env.MSG91_SENDER_ID?.trim() || 'SRKSET';
    const templateId = process.env.MSG91_TEMPLATE_ID?.trim() || '';
    try {
      const mobileList = recipients
        .map((r: { phone: string }) => normalizeE164Phone(r.phone).replace(/^\+/, ''))
        .filter(Boolean);

      const payload = templateId
        ? {
            template_id: templateId,
            short_url: '0',
            recipients: mobileList.map((mobiles: string) => ({ mobiles, message })),
          }
        : {
            sender: senderId,
            route: '4',
            country: '91',
            sms: [{ message, to: mobileList }],
          };

      const endpoint = templateId
        ? 'https://control.msg91.com/api/v5/flow/'
        : 'https://api.msg91.com/api/v2/sendsms';

      const upstream = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          authkey: authKey,
        },
        body: JSON.stringify(payload),
      });

      if (!upstream.ok) {
        res.status(502).json({
          mode: 'live',
          providerConfigured: true,
          delivered: false,
          error: 'MSG91 did not accept the message. Please verify your template/sender ID or use Phone SMS.',
        });
        return;
      }

      recordSmsDelivery({
        kind,
        provider: 'msg91',
        mode: 'live',
        recipientCount: recipients.length,
        status: 'submitted',
        locationLabel,
        summary: `Message submitted via MSG91 for ${recipients.length} contact(s).`,
      });
      res.json({
        mode: 'live',
        providerConfigured: true,
        delivered: true,
        kind,
        locationLabel,
        mapUrl: safeMapUrl,
        summary: `Message submitted via MSG91 for ${recipients.length} contact(s).`,
        results: recipients.map((r: { name: string; phone: string; relationship: string }) => ({
          name: r.name,
          phone: r.phone,
          relationship: r.relationship,
          status: 'sent',
          detail: 'Submitted via MSG91',
        })),
        processedAt: new Date().toISOString(),
      });
    } catch (err) {
      console.error('[SurakshaSetu MSG91 error]', err instanceof Error ? err.message : err);
      res.status(502).json({
        mode: 'live',
        providerConfigured: true,
        delivered: false,
        error: 'MSG91 dispatch failed. Please use the direct Call or Phone SMS buttons.',
      });
    }
    return;
  }

  // Option 3: Exotel (India)
  if (smsProvider === 'exotel') {
    const apiKey = process.env.EXOTEL_API_KEY!.trim();
    const apiToken = process.env.EXOTEL_API_TOKEN!.trim();
    const sid = process.env.EXOTEL_SID!.trim();
    const rawSubdomain = process.env.EXOTEL_SUBDOMAIN?.trim() || 'api.exotel.com';
    const subdomain = /^[a-z0-9.-]+\.exotel\.com$/i.test(rawSubdomain)
      ? rawSubdomain
      : 'api.exotel.com';
    const senderId = process.env.EXOTEL_SENDER_ID?.trim() || 'SRKSET';
    const authHeader = `Basic ${Buffer.from(`${apiKey}:${apiToken}`).toString('base64')}`;
    const endpoint = `https://${subdomain}/v1/Accounts/${encodeURIComponent(sid)}/Sms/send.json`;

    const results = await Promise.all(
      recipients.map(async (r: { name: string; phone: string; relationship: string }) => {
        const to = normalizeE164Phone(r.phone);
        if (!to) {
          return {
            name: r.name,
            phone: r.phone,
            relationship: r.relationship,
            status: 'failed',
            detail: 'Invalid phone number format',
          };
        }
        try {
          const body = new URLSearchParams({
            From: senderId,
            To: to,
            Body: message,
          });
          const upstream = await fetch(endpoint, {
            method: 'POST',
            headers: {
              Authorization: authHeader,
              'Content-Type': 'application/x-www-form-urlencoded',
            },
            body: body.toString(),
          });
          if (!upstream.ok) {
            return {
              name: r.name,
              phone: r.phone,
              relationship: r.relationship,
              status: 'failed',
              detail: 'Exotel rejected this recipient — verify sender ID / DLT template',
            };
          }
          return {
            name: r.name,
            phone: r.phone,
            relationship: r.relationship,
            status: 'sent',
            detail: 'Submitted via Exotel',
          };
        } catch {
          return {
            name: r.name,
            phone: r.phone,
            relationship: r.relationship,
            status: 'failed',
            detail: 'Network error contacting Exotel',
          };
        }
      })
    );

    const anySent = results.some((item) => item.status === 'sent');
    const summary = anySent
      ? `Submitted via Exotel to ${results.filter((x) => x.status === 'sent').length} of ${results.length} contact(s).`
      : 'Exotel could not deliver to the selected contacts. Please use direct Call or Phone SMS.';
    recordSmsDelivery({
      kind,
      provider: 'exotel',
      mode: 'live',
      recipientCount: recipients.length,
      status: anySent ? 'submitted' : 'failed',
      locationLabel,
      summary,
    });
    res.status(anySent ? 200 : 502).json({
      mode: 'live',
      providerConfigured: true,
      delivered: anySent,
      kind,
      locationLabel,
      mapUrl: safeMapUrl,
      summary,
      results,
      processedAt: new Date().toISOString(),
    });
    return;
  }

  // Option 4: Custom HTTPS/HTTP webhook with SSRF guard
  const webhookUrl = process.env.SMS_PROVIDER_WEBHOOK_URL!.trim();
  const providerKey = process.env.SMS_PROVIDER_API_KEY?.trim();

  try {
    const parsedUrl = new URL(webhookUrl);
    if (
      (parsedUrl.protocol !== 'https:' && parsedUrl.protocol !== 'http:') ||
      isBlockedHostname(parsedUrl.hostname)
    ) {
      res.status(400).json({
        mode: 'live',
        providerConfigured: true,
        delivered: false,
        error: 'SMS webhook URL must point to a valid public HTTP(S) endpoint.',
      });
      return;
    }

    const upstream = await fetch(parsedUrl.toString(), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(providerKey ? { Authorization: `Bearer ${providerKey}` } : {}),
      },
      body: JSON.stringify({ kind, message, locationLabel, mapUrl: safeMapUrl, recipients }),
    });

    if (!upstream.ok) {
      res.status(502).json({
        mode: 'live',
        providerConfigured: true,
        delivered: false,
        error: 'The configured SMS provider did not accept the message. Please call your contacts directly.',
      });
      return;
    }

    recordSmsDelivery({
      kind,
      provider: 'webhook',
      mode: 'live',
      recipientCount: recipients.length,
      status: 'submitted',
      locationLabel,
      summary: `Message submitted to custom SMS webhook for ${recipients.length} contact(s).`,
    });
    res.json({
      mode: 'live',
      providerConfigured: true,
      delivered: true,
      kind,
      locationLabel,
      mapUrl: safeMapUrl,
      summary: 'Message submitted to your configured SMS provider.',
      results: recipients.map((r: { name: string; phone: string; relationship: string }) => ({
        name: r.name,
        phone: r.phone,
        relationship: r.relationship,
        status: 'sent',
        detail: 'Submitted to SMS provider',
      })),
      processedAt: new Date().toISOString(),
    });
  } catch (err) {
    console.error('[SurakshaSetu /api/alerts/send error]', err instanceof Error ? err.message : err);
    res.status(502).json({
      mode: 'live',
      providerConfigured: true,
      delivered: false,
      error: 'SMS dispatch failed. Please use the direct Call or device SMS buttons.',
    });
  }
});

// In-memory server store for Community Connect emergency message relay prototype
// Clearly marks sample seed record as DEMO DATA; newly created SOS relays persist during server runtime.
interface ServerRelayHop {
  step: number;
  actor: string;
  status: string;
  time: string;
  note: string;
}

interface ServerRelayRequest {
  id: string;
  requesterName: string;
  message: string;
  category: string;
  locationLabel: string;
  lat?: number;
  lng?: number;
  createdAt: string;
  updatedAt: string;
  relayStatus: string;
  hopCount: number;
  acknowledged: boolean;
  coordinatorNote?: string;
  assignedUnit?: string;
  responseState: string;
  timeline: ServerRelayHop[];
  isDemoData?: boolean;
}

const relayRequests: ServerRelayRequest[] = [
  {
    id: 'SS-REL-1042',
    requesterName: 'Suresh P. (Demo)',
    message: 'Ground floor lane waterlogged near metro exit; elderly family member needs elevated transport.',
    category: 'Flood Rescue',
    locationLabel: 'Low-Lying Underpass & Transit Corridor (Demo)',
    lat: 19.092,
    lng: 72.866,
    createdAt: '14 min ago',
    updatedAt: '4 min ago',
    relayStatus: 'Delivered to coordinator',
    hopCount: 2,
    acknowledged: false,
    responseState: 'Awaiting Review',
    isDemoData: true,
    timeline: [
      { step: 1, actor: 'User A (Requester)', status: 'SOS created', time: '14 min ago', note: 'Recorded locally with approximate coordinates.' },
      { step: 2, actor: 'User B (Nearby Participant)', status: 'Received by a nearby participant', time: '10 min ago', note: 'Relay prototype hop #1.' },
      { step: 3, actor: 'User C (Relay Volunteer)', status: 'Relayed', time: '6 min ago', note: 'Forwarded once connectivity became available.' },
      { step: 4, actor: 'Local Coordinator Hub', status: 'Delivered to coordinator', time: '4 min ago', note: 'Awaiting coordinator acknowledgement.' },
    ],
  },
];

app.get('/api/relay/requests', (_req, res) => {
  res.json({ requests: relayRequests });
});

app.post('/api/relay/requests', sosRateLimit, (req, res) => {
  const requesterName = safeString(req.body?.requesterName, 80) || 'Citizen';
  const message = safeString(req.body?.message, 600);
  const category = safeString(req.body?.category, 60) || 'General SOS';
  const locationLabel = safeString(req.body?.locationLabel, 180) || 'Location not shared';
  const lat = typeof req.body?.lat === 'number' && Number.isFinite(req.body.lat) ? req.body.lat : undefined;
  const lng = typeof req.body?.lng === 'number' && Number.isFinite(req.body.lng) ? req.body.lng : undefined;

  if (!message) {
    res.status(400).json({ error: 'Please include an emergency message.' });
    return;
  }

  const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const id = `SS-REL-${Math.floor(1000 + Math.random() * 9000)}`;
  const entry: ServerRelayRequest = {
    id,
    requesterName,
    message,
    category,
    locationLabel,
    lat,
    lng,
    createdAt: now,
    updatedAt: now,
    relayStatus: 'Waiting for connection',
    hopCount: 0,
    acknowledged: false,
    responseState: 'Awaiting Review',
    isDemoData: false,
    timeline: [
      {
        step: 1,
        actor: `${requesterName} (User A)`,
        status: 'SOS created',
        time: now,
        note: 'Emergency packet recorded with unique request ID.',
      },
      {
        step: 2,
        actor: 'Device Queue',
        status: 'Waiting for connection',
        time: now,
        note: 'Ready to be relayed via nearby participant or backend when online.',
      },
    ],
  };

  relayRequests.unshift(entry);
  res.status(201).json({ request: entry });
});

app.post('/api/relay/requests/:id/relay', (req, res) => {
  const item = relayRequests.find((r) => r.id === req.params.id);
  if (!item) {
    res.status(404).json({ error: 'Relay request not found.' });
    return;
  }
  const actor = safeString(req.body?.actorName, 80) || `Participant ${item.hopCount + 1}`;
  const deliverToCoordinator = Boolean(req.body?.deliverToCoordinator);
  const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  item.hopCount += 1;
  item.updatedAt = now;

  if (deliverToCoordinator) {
    item.relayStatus = 'Delivered to coordinator';
    item.timeline.push({
      step: item.timeline.length + 1,
      actor,
      status: 'Delivered to coordinator',
      time: now,
      note: 'Packet reached coordinator dashboard via online backend relay prototype.',
    });
  } else {
    const nextStatus = item.hopCount === 1 ? 'Received by a nearby participant' : 'Relayed';
    item.relayStatus = nextStatus;
    item.timeline.push({
      step: item.timeline.length + 1,
      actor,
      status: nextStatus,
      time: now,
      note: `Simulated relay hop #${item.hopCount} (browser prototype — not an offline Bluetooth mesh).`,
    });
  }

  res.json({ request: item });
});

app.post('/api/relay/requests/:id/acknowledge', (req, res) => {
  const item = relayRequests.find((r) => r.id === req.params.id);
  if (!item) {
    res.status(404).json({ error: 'Relay request not found.' });
    return;
  }
  const coordinatorNote = safeString(req.body?.coordinatorNote, 300);
  const assignedUnit = safeString(req.body?.assignedUnit, 100);
  const responseState = safeString(req.body?.responseState, 40) || 'Team Assigned';
  const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  item.acknowledged = true;
  item.relayStatus = 'Acknowledged';
  item.responseState = responseState;
  item.updatedAt = now;
  if (coordinatorNote) item.coordinatorNote = coordinatorNote;
  if (assignedUnit) item.assignedUnit = assignedUnit;

  item.timeline.push({
    step: item.timeline.length + 1,
    actor: assignedUnit ? `Coordinator (${assignedUnit})` : 'Local Rescue Coordinator',
    status: 'Acknowledged',
    time: now,
    note: coordinatorNote || 'Request reviewed and response status updated by coordinator.',
  });

  res.json({ request: item });
});

// Phase 4: Human Approval Queue, Incident Verification, Coordinator Directory & Audit History
interface ServerAlertProposal {
  id: string;
  title: string;
  sourceType: 'AI-identified draft' | 'Community report' | 'Building update';
  hazardType: string;
  locationLabel: string;
  riskLevel: 'high' | 'moderate' | 'low';
  message: string;
  status: 'Pending Approval' | 'Approved & Published' | 'Rejected';
  createdAt: string;
  reviewedBy?: string;
  reviewedAt?: string;
  reviewNote?: string;
}

interface ServerIncident {
  id: string;
  title: string;
  category: string;
  locationLabel: string;
  source: string;
  status: 'Unverified' | 'Verified' | 'Rejected' | 'Resolved';
  reportedAt: string;
  updatedBy?: string;
}

interface ServerCoordinator {
  id: string;
  name: string;
  role: string;
  area: string;
  status: 'Active' | 'Revoked';
  addedAt: string;
}

interface ServerAuditEntry {
  id: string;
  actor: string;
  action: string;
  target: string;
  timestamp: string;
  detail: string;
}

const alertProposals: ServerAlertProposal[] = [
  {
    id: 'ALT-201',
    title: 'Low-Lying Underpass Waterlogging Advisory (Demo Draft)',
    sourceType: 'AI-identified draft',
    hazardType: 'flood',
    locationLabel: 'East Transit Approach Corridor',
    riskLevel: 'high',
    message:
      'Safety Update: Elevated rainfall runoff indicators suggest waterlogging risk near low-lying approaches. Please use parallel elevated routes while coordinators confirm ground status.',
    status: 'Pending Approval',
    createdAt: '18 min ago',
  },
  {
    id: 'ALT-202',
    title: 'Afternoon Heat Exposure Guidance (Demo Draft)',
    sourceType: 'AI-identified draft',
    hazardType: 'heatwave',
    locationLabel: 'Exposed Commercial & Market Wards',
    riskLevel: 'moderate',
    message:
      'Safety Update: Warm daytime conditions between 12:30 and 16:00. Hydrate steadily and avoid prolonged outdoor exertion during peak afternoon hours.',
    status: 'Pending Approval',
    createdAt: '36 min ago',
  },
];

const incidentReports: ServerIncident[] = [
  {
    id: 'INC-801',
    title: 'Standing water reported near metro pedestrian exit',
    category: 'Flooding',
    locationLabel: 'Sector 4 Underpass (Demo)',
    source: 'Community submitted',
    status: 'Unverified',
    reportedAt: '22 min ago',
  },
  {
    id: 'INC-802',
    title: 'Loose overhead hoarding reported after wind gusts',
    category: 'Severe Weather',
    locationLabel: 'West Flyover Turn (Demo)',
    source: 'Community submitted',
    status: 'Unverified',
    reportedAt: '41 min ago',
  },
];

const coordinators: ServerCoordinator[] = [
  {
    id: 'CRD-01',
    name: 'Meenakshi Kulkarni',
    role: 'Ward Emergency Coordinator (Demo)',
    area: 'Zone A — North & Transit',
    status: 'Active',
    addedAt: 'Initial setup',
  },
  {
    id: 'CRD-02',
    name: 'Arvind Nair',
    role: 'Volunteer Logistics Lead (Demo)',
    area: 'Zone B — Central & Shelters',
    status: 'Active',
    addedAt: 'Initial setup',
  },
];

const auditLogs: ServerAuditEntry[] = [
  {
    id: 'AUD-1',
    actor: 'System',
    action: 'Human approval queue initialised',
    target: 'ALT-201, ALT-202',
    timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    detail: 'AI-identified drafts remain unpublished until approved by an authorised human reviewer.',
  },
];

function appendAudit(actor: string, action: string, target: string, detail: string) {
  auditLogs.unshift({
    id: `AUD-${Date.now()}`,
    actor,
    action,
    target,
    timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    detail,
  });
}

// Public read: ONLY human-approved alerts
app.get('/api/alerts/approved', (_req, res) => {
  res.json({
    alerts: alertProposals.filter((a) => a.status === 'Approved & Published'),
  });
});

// Admin auth status (booleans only)
app.get('/api/admin/auth/status', (_req, res) => {
  const envConfigured = Boolean(process.env.ADMIN_PASSCODE?.trim());
  res.json({
    envConfigured,
    claimed: Boolean(claimedAdminHash),
    needsSetup: !envConfigured && !claimedAdminHash,
  });
});

// One-time first-run claim when ADMIN_PASSCODE env var is not configured
app.post('/api/admin/auth/claim', (req, res) => {
  if (process.env.ADMIN_PASSCODE?.trim() || claimedAdminHash) {
    res.status(409).json({ error: 'Administrator passcode is already configured. Please sign in.' });
    return;
  }
  const passcode = safeString(req.body?.passcode, 100);
  const name = safeString(req.body?.name, 80) || 'Primary Administrator';
  if (passcode.length < 6) {
    res.status(400).json({ error: 'Please choose a passcode of at least 6 characters.' });
    return;
  }
  claimedAdminHash = hashPasscode(passcode);
  const token = crypto.randomBytes(32).toString('hex');
  adminSessions.set(token, { actor: name, expiresAt: Date.now() + 8 * 60 * 60 * 1000 });
  appendAudit(name, 'Admin console claimed', 'Access Control', 'First-run passcode securely hashed with scrypt.');
  res.status(201).json({ token, actor: name });
});

app.post('/api/admin/auth/login', (req, res) => {
  const passcode = safeString(req.body?.passcode, 100);
  const name = safeString(req.body?.name, 80) || 'Authorised Administrator';
  if (!passcode || !verifyPasscode(passcode)) {
    res.status(401).json({ error: 'Incorrect administrator passcode.' });
    return;
  }
  const token = crypto.randomBytes(32).toString('hex');
  adminSessions.set(token, { actor: name, expiresAt: Date.now() + 8 * 60 * 60 * 1000 });
  appendAudit(name, 'Signed in', 'Admin Console', 'Bearer session issued.');
  res.json({ token, actor: name });
});

app.post('/api/admin/auth/logout', (req, res) => {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (token) adminSessions.delete(token);
  res.json({ ok: true });
});

// Protected admin overview
app.get('/api/admin/overview', requireAdminAuth, (_req, res) => {
  res.json({
    summary: {
      activeRiskReports: incidentReports.filter((i) => i.status === 'Verified' || i.status === 'Unverified').length,
      incomingSosCount: relayRequests.length,
      pendingRelayCount: relayRequests.filter((r) => !r.acknowledged).length,
      pendingIncidentsCount: incidentReports.filter((i) => i.status === 'Unverified').length,
      alertsAwaitingApproval: alertProposals.filter((a) => a.status === 'Pending Approval').length,
      approvedAlertsCount: alertProposals.filter((a) => a.status === 'Approved & Published').length,
      activeCoordinatorsCount: coordinators.filter((c) => c.status === 'Active').length,
    },
    alertProposals,
    incidentReports,
    relayRequests,
    coordinators,
    auditLogs,
  });
});

app.post('/api/admin/alerts/:id/review', requireAdminAuth, (req, res) => {
  const actor = (req as express.Request & { adminActor?: string }).adminActor || 'Admin';
  const item = alertProposals.find((a) => a.id === req.params.id);
  if (!item) {
    res.status(404).json({ error: 'Alert proposal not found.' });
    return;
  }
  const decision = req.body?.decision === 'approve' ? 'approve' : req.body?.decision === 'reject' ? 'reject' : '';
  if (!decision) {
    res.status(400).json({ error: 'Decision must be approve or reject.' });
    return;
  }
  const reviewNote = safeString(req.body?.reviewNote, 240);
  const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  item.status = decision === 'approve' ? 'Approved & Published' : 'Rejected';
  item.reviewedBy = actor;
  item.reviewedAt = now;
  item.reviewNote = reviewNote || (decision === 'approve' ? 'Approved for citizen awareness.' : 'Held back pending further verification.');

  appendAudit(
    actor,
    decision === 'approve' ? 'Approved public alert' : 'Rejected alert draft',
    item.id,
    item.reviewNote
  );
  res.json({ alert: item });
});

app.patch('/api/admin/incidents/:id', requireAdminAuth, (req, res) => {
  const actor = (req as express.Request & { adminActor?: string }).adminActor || 'Admin';
  const inc = incidentReports.find((i) => i.id === req.params.id);
  if (!inc) {
    res.status(404).json({ error: 'Incident report not found.' });
    return;
  }
  const nextStatus = safeString(req.body?.status, 30);
  if (!['Unverified', 'Verified', 'Rejected', 'Resolved'].includes(nextStatus)) {
    res.status(400).json({ error: 'Invalid incident status.' });
    return;
  }
  inc.status = nextStatus as ServerIncident['status'];
  inc.updatedBy = actor;
  appendAudit(actor, `Updated incident to ${nextStatus}`, inc.id, inc.title);
  res.json({ incident: inc });
});

app.post('/api/admin/coordinators', requireAdminAuth, (req, res) => {
  const actor = (req as express.Request & { adminActor?: string }).adminActor || 'Admin';
  const name = safeString(req.body?.name, 80);
  const role = safeString(req.body?.role, 80) || 'Emergency Coordinator';
  const area = safeString(req.body?.area, 80) || 'Assigned Ward';
  if (!name) {
    res.status(400).json({ error: 'Coordinator name is required.' });
    return;
  }
  const created: ServerCoordinator = {
    id: `CRD-${Math.floor(10 + Math.random() * 89)}`,
    name,
    role,
    area,
    status: 'Active',
    addedAt: new Date().toLocaleDateString(),
  };
  coordinators.unshift(created);
  appendAudit(actor, 'Added authorised coordinator', created.id, `${name} (${area})`);
  res.status(201).json({ coordinator: created });
});

app.patch('/api/admin/coordinators/:id', requireAdminAuth, (req, res) => {
  const actor = (req as express.Request & { adminActor?: string }).adminActor || 'Admin';
  const coord = coordinators.find((c) => c.id === req.params.id);
  if (!coord) {
    res.status(404).json({ error: 'Coordinator not found.' });
    return;
  }
  coord.status = coord.status === 'Active' ? 'Revoked' : 'Active';
  appendAudit(actor, `Coordinator ${coord.status.toLowerCase()}`, coord.id, coord.name);
  res.json({ coordinator: coord });
});

// Google Maps Platform server-side proxy routes (avoids browser CORS traps)
const GMP_SOLUTION_ID = 'gmp_mcp_codeassist_v1_aistudio';

function getMapsApiKey(): string | null {
  const key = process.env.VITE_GOOGLE_MAPS_API_KEY || process.env.GOOGLE_MAPS_API_KEY;
  if (!key || !key.trim()) return null;
  return key.trim();
}

function isQuotaError(status: number, body: unknown): boolean {
  if (status === 429) return true;
  if (body && typeof body === 'object') {
    const err = (body as { error?: { status?: string; code?: number } }).error;
    if (err?.status === 'RESOURCE_EXHAUSTED' || err?.code === 429) return true;
  }
  return false;
}

app.get('/api/maps/weather', async (req, res) => {
  const apiKey = getMapsApiKey();
  if (!apiKey) {
    res.status(503).json({ error: 'Google Maps API key not configured.' });
    return;
  }
  const lat = Number(req.query.lat);
  const lng = Number(req.query.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    res.status(400).json({ error: 'Valid lat and lng query parameters are required.' });
    return;
  }

  try {
    const headers = { 'X-Goog-Maps-Solution-ID': GMP_SOLUTION_ID };
    const currentUrl = `https://weather.googleapis.com/v1/currentConditions:lookup?key=${encodeURIComponent(
      apiKey
    )}&location.latitude=${lat}&location.longitude=${lng}&unitsSystem=METRIC`;
    const forecastUrl = `https://weather.googleapis.com/v1/forecast/days:lookup?key=${encodeURIComponent(
      apiKey
    )}&location.latitude=${lat}&location.longitude=${lng}&days=5&pageSize=5&unitsSystem=METRIC`;

    const [curRes, fcRes] = await Promise.all([
      fetch(currentUrl, { headers }),
      fetch(forecastUrl, { headers }),
    ]);

    const curJson = await curRes.json().catch(() => ({}));
    if (!curRes.ok) {
      if (isQuotaError(curRes.status, curJson)) {
        res.status(429).json({ error: { status: 'RESOURCE_EXHAUSTED', message: 'Google Weather API quota reached.' } });
        return;
      }
      res.status(curRes.status).json({ error: 'Google Weather API request failed.' });
      return;
    }

    const fcJson = fcRes.ok ? await fcRes.json().catch(() => ({})) : {};
    res.json({ current: curJson, forecast: fcJson });
  } catch (err) {
    console.error('[SurakshaSetu /api/maps/weather error]', err instanceof Error ? err.message : err);
    res.status(502).json({ error: 'Unable to reach Google Weather API.' });
  }
});

app.post('/api/maps/air-quality', async (req, res) => {
  const apiKey = getMapsApiKey();
  if (!apiKey) {
    res.status(503).json({ error: 'Google Maps API key not configured.' });
    return;
  }
  const lat = Number(req.body?.lat);
  const lng = Number(req.body?.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    res.status(400).json({ error: 'Valid lat and lng are required.' });
    return;
  }

  try {
    const upstream = await fetch(
      `https://airquality.googleapis.com/v1/currentConditions:lookup?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Goog-Maps-Solution-ID': GMP_SOLUTION_ID,
        },
        body: JSON.stringify({
          universalAqi: true,
          location: { latitude: lat, longitude: lng },
          extraComputations: ['HEALTH_RECOMMENDATIONS', 'POLLUTANT_CONCENTRATION', 'LOCAL_AQI'],
          languageCode: 'en',
        }),
      }
    );
    const payload = await upstream.json().catch(() => ({}));
    if (!upstream.ok) {
      if (isQuotaError(upstream.status, payload)) {
        res.status(429).json({ error: { status: 'RESOURCE_EXHAUSTED', message: 'Google Air Quality API quota reached.' } });
        return;
      }
      res.status(upstream.status).json({ error: 'Google Air Quality API request failed.' });
      return;
    }
    res.json(payload);
  } catch (err) {
    console.error('[SurakshaSetu /api/maps/air-quality error]', err instanceof Error ? err.message : err);
    res.status(502).json({ error: 'Unable to reach Google Air Quality API.' });
  }
});

app.get('/api/maps/reverse-geocode', async (req, res) => {
  const apiKey = getMapsApiKey();
  if (!apiKey) {
    res.status(503).json({ error: 'Google Maps API key not configured.' });
    return;
  }
  const lat = Number(req.query.lat);
  const lng = Number(req.query.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    res.status(400).json({ error: 'Valid lat and lng query parameters are required.' });
    return;
  }

  try {
    const upstream = await fetch(
      `https://maps.googleapis.com/maps/api/geocode/json?latlng=${lat},${lng}&language=en&key=${encodeURIComponent(
        apiKey
      )}`,
      { headers: { 'X-Goog-Maps-Solution-ID': GMP_SOLUTION_ID } }
    );
    const payload = await upstream.json().catch(() => ({}));
    if (upstream.status === 429 || payload?.status === 'OVER_QUERY_LIMIT') {
      res.status(429).json({ error: { status: 'RESOURCE_EXHAUSTED', message: 'Google Geocoding API quota reached.' } });
      return;
    }
    res.json(payload);
  } catch (err) {
    console.error('[SurakshaSetu /api/maps/reverse-geocode error]', err instanceof Error ? err.message : err);
    res.status(502).json({ error: 'Unable to reach Google Geocoding API.' });
  }
});

app.post('/api/maps/places/text', async (req, res) => {
  const apiKey = getMapsApiKey();
  if (!apiKey) {
    res.status(503).json({ error: 'Google Maps API key not configured.' });
    return;
  }
  const textQuery = safeString(req.body?.textQuery, 200);
  if (!textQuery) {
    res.status(400).json({ error: 'textQuery is required.' });
    return;
  }

  try {
    const upstream = await fetch('https://places.googleapis.com/v1/places:searchText', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': apiKey,
        'X-Goog-FieldMask':
          'places.id,places.displayName,places.formattedAddress,places.shortFormattedAddress,places.location,places.addressComponents',
        'X-Goog-Maps-Solution-ID': GMP_SOLUTION_ID,
      },
      body: JSON.stringify({
        textQuery,
        maxResultCount: 6,
        languageCode: 'en',
        regionCode: 'IN',
      }),
    });
    const payload = await upstream.json().catch(() => ({}));
    if (!upstream.ok) {
      if (isQuotaError(upstream.status, payload)) {
        res.status(429).json({ error: { status: 'RESOURCE_EXHAUSTED', message: 'Google Places API quota reached.' } });
        return;
      }
      res.status(upstream.status).json({ error: 'Google Places Text Search failed.' });
      return;
    }
    res.json(payload);
  } catch (err) {
    console.error('[SurakshaSetu /api/maps/places/text error]', err instanceof Error ? err.message : err);
    res.status(502).json({ error: 'Unable to reach Google Places API.' });
  }
});

app.post('/api/maps/places/nearby', async (req, res) => {
  const apiKey = getMapsApiKey();
  if (!apiKey) {
    res.status(503).json({ error: 'Google Maps API key not configured.' });
    return;
  }
  const lat = Number(req.body?.lat);
  const lng = Number(req.body?.lng);
  const radiusMeters = Math.min(20000, Math.max(500, Number(req.body?.radiusMeters) || 5000));
  const allowedTypes = new Set(['hospital', 'police', 'fire_station', 'pharmacy', 'doctor']);
  const requestedTypes: string[] = Array.isArray(req.body?.includedTypes)
    ? req.body.includedTypes.filter((t: unknown): t is string => typeof t === 'string' && allowedTypes.has(t))
    : ['hospital', 'police', 'fire_station'];

  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    res.status(400).json({ error: 'Valid lat and lng are required.' });
    return;
  }

  try {
    const upstream = await fetch('https://places.googleapis.com/v1/places:searchNearby', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': apiKey,
        'X-Goog-FieldMask':
          'places.id,places.displayName,places.formattedAddress,places.shortFormattedAddress,places.location,places.types,places.primaryType,places.googleMapsUri,places.nationalPhoneNumber,places.businessStatus',
        'X-Goog-Maps-Solution-ID': GMP_SOLUTION_ID,
      },
      body: JSON.stringify({
        includedTypes: requestedTypes.length > 0 ? requestedTypes : ['hospital', 'police', 'fire_station'],
        maxResultCount: 12,
        rankPreference: 'DISTANCE',
        languageCode: 'en',
        regionCode: 'IN',
        locationRestriction: {
          circle: {
            center: { latitude: lat, longitude: lng },
            radius: radiusMeters,
          },
        },
      }),
    });
    const payload = await upstream.json().catch(() => ({}));
    if (!upstream.ok) {
      if (isQuotaError(upstream.status, payload)) {
        res.status(429).json({ error: { status: 'RESOURCE_EXHAUSTED', message: 'Google Places API quota reached.' } });
        return;
      }
      res.status(upstream.status).json({ error: 'Google Places Nearby Search failed.' });
      return;
    }
    res.json(payload);
  } catch (err) {
    console.error('[SurakshaSetu /api/maps/places/nearby error]', err instanceof Error ? err.message : err);
    res.status(502).json({ error: 'Unable to reach Google Places API.' });
  }
});

async function startServer() {
  const httpServer = http.createServer(app);

  if (!isProduction) {
    app.use((req, res, next) => {
      const accept = req.headers.accept || '';
      if (req.method === 'GET' && (req.path === '/' || req.path.endsWith('.html') || accept.includes('text/html'))) {
        res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
      }
      next();
    });
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: { server: httpServer },
        watch: null,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`SurakshaSetu server listening on http://localhost:${PORT}`);
  });
}

startServer();
