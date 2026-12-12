import express from 'express';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import {
  analyzeFoodTextWithGemini,
  refineFoodReportWithGemini,
  analyzeFoodAudioWithGemini,
  analyzeFoodImageWithGemini,
} from './geminiAi.js';
import { executeNeonOperation } from './neonData.js';
import { MAX_REPORT_MEDIA_BYTES, type ReportMedia } from '../src/utils/reportMedia.js';

const app = express();
let authVerifier: SupabaseClient | null = null;

function getAuthVerifier() {
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const key = process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  if (!authVerifier) authVerifier = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  return authVerifier;
}

function parseReportMedia(kind: ReportMedia['kind'], payload: unknown, suppliedMime: unknown): ReportMedia | null {
  if (typeof payload !== 'string' || !payload || payload.length > Math.ceil(MAX_REPORT_MEDIA_BYTES / 3) * 4 + 200) return null;

  // Older clients include the full data URL with a container and optional codec metadata.
  const header = /^data:([\w.+/-]+)(?:;[^,]*)?;base64,/i.exec(payload);
  const data = header ? payload.slice(header[0].length) : payload;
  const defaultMime = kind === 'audio' ? 'audio/webm' : 'image/jpeg';
  const mimeType = (header?.[1] || (typeof suppliedMime === 'string' && suppliedMime) || defaultMime)
    .split(';')[0].trim().toLowerCase();

  if (!mimeType.startsWith(kind + '/') || !/^[a-z0-9.+/-]+$/.test(mimeType) ||
      !/^[A-Za-z0-9+/]+={0,2}$/.test(data) || data.length % 4 !== 0 ||
      (data.length / 4) * 3 - (data.endsWith('==') ? 2 : data.endsWith('=') ? 1 : 0) > MAX_REPORT_MEDIA_BYTES) return null;

  return { kind, mimeType, data };
}

// Allow larger payload for audio & image base64
app.use(express.json({ limit: '20mb' }));

// API Routes
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    environment: process.env.NODE_ENV || 'development',
    time: new Date().toISOString(),
  });
});

// Cloud data is always accessed on the server: the database URL stays private and
// the owner is taken from a verified Supabase Auth token, never from request JSON.
app.post('/api/data', async (req, res) => {
  const authorization = req.header('authorization') || '';
  const token = authorization.startsWith('Bearer ') ? authorization.slice(7) : '';
  const verifier = getAuthVerifier();
  if (!token || !verifier) {
    return res.status(401).json({ error: 'נדרשת התחברות לחשבון כדי לגשת לנתונים בענן.' });
  }

  try {
    const { data, error } = await verifier.auth.getUser(token);
    if (error || !data.user) return res.status(401).json({ error: 'פג תוקף ההתחברות. יש להתחבר מחדש.' });
    const result = await executeNeonOperation(String(req.body?.action || ''), req.body?.args || {}, data.user.id);
    return res.json({ data: result });
  } catch (error: any) {
    const message = String(error?.message || '');
    const status = message.includes('DATABASE_URL') ? 503 : 500;
    if (status === 500) console.error('[Neon API] Data operation failed:', error);
    return res.status(status).json({ error: status === 503 ? 'שמירה בענן אינה מוגדרת בשרת (DATABASE_URL).' : 'שגיאה בעבודה מול מסד הנתונים.' });
  }
});

// Analyze Text endpoint (PR-04)
app.post('/api/reports/analyze-text', async (req, res) => {
  try {
    const { text, clientRequestId, userId, foodMemories } = req.body;

    if (!text || typeof text !== 'string') {
      return res.status(400).json({
        success: false,
        error: 'Missing or invalid "text" in request body',
      });
    }

    const trimmed = text.trim();
    if (trimmed.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Text cannot be empty',
      });
    }

    if (trimmed.length > 1000) {
      return res.status(400).json({
        success: false,
        error: 'Text exceeds maximum permitted length of 1000 characters',
      });
    }

    const analysis = await analyzeFoodTextWithGemini(trimmed, foodMemories);

    if (analysis.status === 'needs_clarification') {
      return res.json({
        success: true,
        data: {
          id: `clarify-${Date.now()}`,
          clientRequestId: clientRequestId || `req-${Date.now()}`,
          status: 'needs_clarification',
          clarificationQuestion: analysis.clarificationQuestion,
          originalText: trimmed,
          recordedAt: new Date().toISOString(),
        },
      });
    }

    const reportId = `report-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
    const fullReport = {
      id: reportId,
      userId: userId || 'local-user-1',
      clientRequestId: clientRequestId || `req-${Date.now()}`,
      inputType: 'text',
      originalText: trimmed,
      status: 'saved',
      confidence: analysis.confidence,
      calories: analysis.calories,
      proteinG: analysis.proteinG,
      carbsG: analysis.carbsG,
      fatG: analysis.fatG,
      fiberG: analysis.fiberG,
      recordedAt: new Date().toISOString(),
      components: analysis.components.map((c, i) => ({
        id: `comp-${reportId}-${i + 1}`,
        reportId,
        ...c,
      })),
    };

    return res.json({
      success: true,
      data: fullReport,
    });
  } catch (error: any) {
    console.error('Error analyzing food report:', error);
    return res.status(500).json({
      success: false,
      error: 'שגיאה בעיבוד הדיווח בשרת',
    });
  }
});

// Analyze Direct Audio endpoint (PR-08)
app.post('/api/reports/analyze-audio', async (req, res) => {
  try {
    const { audioBase64, mimeType, clientRequestId, userId, foodMemories } = req.body;

    const media = parseReportMedia('audio', audioBase64, mimeType);
    if (!media) return res.status(400).json({ success: false, error: 'ההקלטה לא תקינה או גדולה מדי.' });

    const analysis = await analyzeFoodAudioWithGemini(media.data, media.mimeType, foodMemories);

    if (analysis.status === 'needs_clarification') {
      return res.json({
        success: true,
        data: {
          id: `clarify-${Date.now()}`,
          clientRequestId: clientRequestId || `req-${Date.now()}`,
          status: 'needs_clarification',
          clarificationQuestion: analysis.clarificationQuestion,
          originalText: 'הקלטה קולית',
          recordedAt: new Date().toISOString(),
        },
      });
    }

    const reportId = `report-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
    const fullReport = {
      id: reportId,
      userId: userId || 'local-user-1',
      clientRequestId: clientRequestId || `req-${Date.now()}`,
      inputType: 'voice',
      originalText: analysis.transcribedText || 'דיווח קולי',
      status: 'saved',
      confidence: analysis.confidence,
      calories: analysis.calories,
      proteinG: analysis.proteinG,
      carbsG: analysis.carbsG,
      fatG: analysis.fatG,
      fiberG: analysis.fiberG,
      recordedAt: new Date().toISOString(),
      components: analysis.components.map((c, i) => ({
        id: `comp-${reportId}-${i + 1}`,
        reportId,
        ...c,
      })),
    };

    return res.json({
      success: true,
      data: fullReport,
    });
  } catch (error: any) {
    console.error('Error analyzing audio report:', error);
    return res.status(500).json({
      success: false,
      error: 'שגיאה בפענוח ההקלטה הקולית בשרת',
    });
  }
});

// Analyze Direct Image / Camera endpoint (PR-09) - Zero Storage!
app.post(['/api/reports/analyze-image', '/api/reports/analyze-media'], async (req, res) => {
  try {
    const { imageBase64, mimeType, clientRequestId, userId, foodMemories } = req.body;

    const media = parseReportMedia('image', imageBase64, mimeType);
    if (!media) return res.status(400).json({ success: false, error: 'התמונה לא תקינה או גדולה מדי.' });

    const analysis = await analyzeFoodImageWithGemini(media.data, media.mimeType, foodMemories);

    if (analysis.status === 'needs_clarification') {
      return res.json({
        success: true,
        data: {
          id: `clarify-${Date.now()}`,
          clientRequestId: clientRequestId || `req-${Date.now()}`,
          status: 'needs_clarification',
          clarificationQuestion: analysis.clarificationQuestion,
          originalText: 'צילום ארוחה',
          recordedAt: new Date().toISOString(),
        },
      });
    }

    const reportId = `report-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
    const fullReport = {
      id: reportId,
      userId: userId || 'local-user-1',
      clientRequestId: clientRequestId || `req-${Date.now()}`,
      inputType: 'photo',
      originalText: analysis.transcribedText || 'צילום ארוחה',
      status: 'saved',
      confidence: analysis.confidence,
      calories: analysis.calories,
      proteinG: analysis.proteinG,
      carbsG: analysis.carbsG,
      fatG: analysis.fatG,
      fiberG: analysis.fiberG,
      recordedAt: new Date().toISOString(),
      components: analysis.components.map((c, i) => ({
        id: `comp-${reportId}-${i + 1}`,
        reportId,
        ...c,
      })),
    };

    return res.json({
      success: true,
      data: fullReport,
    });
  } catch (error: any) {
    console.error('Error analyzing image report:', error);
    return res.status(500).json({
      success: false,
      error: 'שגיאה בפענוח תמונת הארוחה בשרת',
    });
  }
});

// Refine Existing Report endpoint (PR-07)
app.post('/api/reports/refine', async (req, res) => {
  try {
    const { refinementText, currentReport, foodMemories, media: submittedMedia } = req.body;
    const trimmed = typeof refinementText === 'string' ? refinementText.trim() : '';
    const media = submittedMedia?.kind === 'audio' || submittedMedia?.kind === 'image'
      ? parseReportMedia(submittedMedia.kind, submittedMedia.data, submittedMedia.mimeType)
      : null;

    if (submittedMedia != null ? !media || !!trimmed : !trimmed || trimmed.length > 1000) {
      return res.status(400).json({ success: false, error: 'יש לשלוח תיקון בטקסט או קובץ תקין אחד.' });
    }

    if (!currentReport || typeof currentReport.id !== 'string' || !Array.isArray(currentReport.components)) {
      return res.status(400).json({ success: false, error: 'הדיווח המיועד לעדכון אינו תקין.' });
    }

    const refinedResult = await refineFoodReportWithGemini(trimmed, currentReport, foodMemories, media ?? undefined);
    if (!refinedResult) {
      const error = media?.kind === 'audio'
        ? 'לא הצלחנו להבין איזה שינוי לבצע מההקלטה. נסה להקליט שוב או לתקן בטקסט.'
        : 'לא הצלחנו להבין מה לעדכן מהתמונה. נסה לצלם שוב או לתקן בטקסט.';
      return res.status(422).json({ success: false, error });
    }

    const reportId = currentReport.id;
    const updatedReport = {
      ...currentReport,
      originalText: media ? currentReport.originalText : `${currentReport.originalText} (תיקון: ${trimmed})`,
      confidence: refinedResult.confidence,
      calories: refinedResult.calories,
      proteinG: refinedResult.proteinG,
      carbsG: refinedResult.carbsG,
      fatG: refinedResult.fatG,
      fiberG: refinedResult.fiberG,
      components: refinedResult.components.map((c, i) => ({
        id: (c as any).id || `comp-${reportId}-${Date.now()}-${i + 1}`,
        reportId,
        ...c,
      })),
    };

    return res.json({
      success: true,
      data: {
        updatedReport,
        changeSummary: refinedResult.changeSummary,
      },
    });
  } catch (error: any) {
    console.error('Error refining food report:', error);
    return res.status(500).json({
      success: false,
      error: 'שגיאה בתיקון הדיווח בשרת',
    });
  }
});

export default app;
