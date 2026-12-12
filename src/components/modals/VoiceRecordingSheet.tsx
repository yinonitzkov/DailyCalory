import { useEffect, useRef, useState } from 'react';
import { AlertCircle, Mic, RotateCcw, Send, Square, X } from 'lucide-react';
import { MAX_REPORT_MEDIA_BYTES, mediaBytesToBase64 } from '../../utils/reportMedia';

interface VoiceRecordingSheetProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmitAudio: (data: string, mimeType: string) => Promise<boolean>;
  isProcessing: boolean;
  isUpdate: boolean;
  analysisError?: string;
}

export function VoiceRecordingSheet({ isOpen, onClose, onSubmitAudio, isProcessing, isUpdate, analysisError }: VoiceRecordingSheetProps) {
  const [phase, setPhase] = useState<'idle' | 'starting' | 'recording' | 'finishing'>('idle');
  const [clip, setClip] = useState<{ blob: Blob; url: string } | null>(null);
  const [error, setError] = useState<string>();
  const [showAnalysisError, setShowAnalysisError] = useState(false);
  const [isSending, setIsSending] = useState(false);

  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const requestId = useRef(0);
  const clipUrl = useRef<string | null>(null);
  const stopTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  function releaseStream() {
    if (stopTimer.current) clearTimeout(stopTimer.current);
    stopTimer.current = null;
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
  }

  function cleanup() {
    requestId.current++;
    const recorder = recorderRef.current;
    recorderRef.current = null;
    if (recorder && recorder.state !== 'inactive') recorder.stop();
    releaseStream();
    if (clipUrl.current) URL.revokeObjectURL(clipUrl.current);
    clipUrl.current = null;
  }

  useEffect(() => {
    if (isOpen) {
      setPhase('idle');
      setClip(null);
      setError(undefined);
      setShowAnalysisError(false);
      setIsSending(false);
    }
    return cleanup;
  }, [isOpen]);

  async function startRecording() {
    cleanup();
    const id = requestId.current;
    setError(undefined);
    setShowAnalysisError(false);
    setClip(null);
    setPhase('starting');

    try {
      if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
        setError('הדפדפן הזה אינו תומך בהקלטה. אפשר לתקן בטקסט.');
        setPhase('idle');
        return;
      }
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (id !== requestId.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      streamRef.current = stream;
      const mimeType = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/webm']
        .find((format) => MediaRecorder.isTypeSupported(format));
      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      recorderRef.current = recorder;
      const chunks: Blob[] = [];
      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunks.push(event.data);
      };
      recorder.onstop = () => {
        if (id !== requestId.current) return;
        recorderRef.current = null;
        releaseStream();
        setPhase('idle');
        const type = recorder.mimeType || chunks[0]?.type;
        const blob = new Blob(chunks, { type });
        if (!blob.size || !type?.startsWith('audio/')) {
          setError('לא נקלטה הקלטה תקינה. נסה להקליט שוב.');
          return;
        }
        if (blob.size > MAX_REPORT_MEDIA_BYTES) {
          setError('ההקלטה גדולה מדי. נסה להקליט הודעה קצרה יותר.');
          return;
        }
        const url = URL.createObjectURL(blob);
        clipUrl.current = url;
        setClip({ blob, url });
      };
      recorder.onerror = () => {
        if (id !== requestId.current) return;
        cleanup();
        setPhase('idle');
        setError('ההקלטה נקטעה. נסה להקליט שוב.');
      };
      recorder.start();
      setPhase('recording');
      stopTimer.current = setTimeout(stopRecording, 60_000);
    } catch (failure) {
      if (id !== requestId.current) return;
      cleanup();
      setPhase('idle');
      setError(failure instanceof DOMException && failure.name === 'NotAllowedError'
        ? 'אין הרשאה למיקרופון. אפשר לאשר אותה בהגדרות הדפדפן ולנסות שוב.'
        : 'לא הצלחנו להפעיל את המיקרופון. בדוק שהוא זמין ונסה שוב.');
    }
  }

  function stopRecording() {
    const recorder = recorderRef.current;
    if (recorder?.state !== 'recording') return;
    setPhase('finishing');
    recorder.stop();
  }

  async function send() {
    if (!clip || isProcessing || isSending) return;
    setIsSending(true);
    setError(undefined);
    setShowAnalysisError(false);
    try {
      const data = await mediaBytesToBase64(clip.blob);
      if (await onSubmitAudio(data, clip.blob.type)) onClose();
      else setShowAnalysisError(true);
    } catch {
      setError('לא הצלחנו לקרוא את ההקלטה. נסה להקליט שוב.');
    } finally {
      setIsSending(false);
    }
  }

  if (!isOpen) return null;
  const working = isProcessing || isSending;
  const active = phase === 'recording';
  const message = error || (showAnalysisError ? analysisError : undefined);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/70 sm:items-center sm:p-4" onClick={(event) => {
      if (event.target === event.currentTarget && !working) onClose();
    }}>
      <section id="voice-recording-sheet" role="dialog" aria-modal="true" aria-labelledby="voice-modal-title" className="w-full max-w-md space-y-4 rounded-t-3xl bg-white p-5 shadow-xl sm:rounded-3xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="voice-modal-title" className="font-bold text-slate-900">{isUpdate ? 'עדכון דיווח בהקלטה' : 'דיווח בהקלטה'}</h2>
            <p className="mt-0.5 text-xs text-slate-600">{isUpdate ? 'אמור מה להוסיף או מה לשנות בדיווח.' : 'ספר מה אכלת, עד דקה להקלטה.'}</p>
          </div>
          <button type="button" onClick={onClose} disabled={working} aria-label="סגור" className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 disabled:opacity-40"><X className="size-5" /></button>
        </div>

        {message && <p role="alert" className="flex gap-2 rounded-xl bg-rose-50 p-3 text-xs text-rose-800"><AlertCircle className="size-4 shrink-0" />{message}</p>}

        <div className="flex justify-center">
          <button
            id="btn-toggle-voice-record"
            type="button"
            onClick={active ? stopRecording : startRecording}
            disabled={working || phase === 'starting' || phase === 'finishing'}
            className={`flex min-h-12 items-center gap-2 rounded-xl px-4 text-sm font-semibold text-white disabled:opacity-50 ${active ? 'bg-rose-600' : 'bg-teal-700'}`}
          >
            {active ? <Square className="size-4 fill-current" /> : clip ? <RotateCcw className="size-4" /> : <Mic className="size-5" />}
            {active ? 'עצור הקלטה' : phase === 'starting' ? 'פותח מיקרופון…' : phase === 'finishing' ? 'מסיים הקלטה…' : clip ? 'הקלט מחדש' : 'התחל הקלטה'}
          </button>
        </div>

        {clip && <audio aria-label="השמעת ההקלטה" controls src={clip.url} className="w-full" />}

        <button id="btn-voice-submit" type="button" onClick={send} disabled={!clip || working} className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-teal-700 text-sm font-semibold text-white disabled:opacity-40">
          <Send className="size-4 rotate-180" />{working ? 'מפענח את ההקלטה…' : isUpdate ? 'עדכן דיווח' : 'שלח דיווח'}
        </button>
      </section>
    </div>
  );
}
