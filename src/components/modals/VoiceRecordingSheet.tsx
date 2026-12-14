import { useEffect, useRef, useState } from 'react';
import { AlertCircle, ArrowUp, Mic, RotateCcw, Square } from 'lucide-react';
import { MAX_REPORT_MEDIA_BYTES, mediaBytesToBase64 } from '../../utils/reportMedia';

interface VoiceRecordingSheetProps {
  onClose: () => void;
  onSubmitAudio: (data: string, mimeType: string) => Promise<boolean>;
  isProcessing: boolean;
  isUpdate: boolean;
  analysisError?: string;
}

type RecordingPhase = 'opening' | 'recording' | 'finishing' | 'idle';

export function VoiceRecordingSheet({ onClose, onSubmitAudio, isProcessing, isUpdate, analysisError }: VoiceRecordingSheetProps) {
  const [phase, setPhase] = useState<RecordingPhase>('opening');
  const [clip, setClip] = useState<Blob | null>(null);
  const [error, setError] = useState<string>();
  const [analysisFailed, setAnalysisFailed] = useState(false);
  const [isSending, setIsSending] = useState(false);

  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const requestId = useRef(0);
  const sendOnStop = useRef(false);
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
  }

  useEffect(() => {
    let mounted = true;
    queueMicrotask(() => {
      if (mounted) void startRecording();
    });
    return () => {
      mounted = false;
      cleanup();
    };
  }, []);

  async function startRecording() {
    cleanup();
    const id = requestId.current;
    sendOnStop.current = false;
    setError(undefined);
    setAnalysisFailed(false);
    setClip(null);
    setPhase('opening');

    try {
      if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
        setError('הדפדפן הזה אינו תומך בהקלטה. אפשר לדווח בטקסט.');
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
          setError('לא נקלטה הקלטה תקינה. נסה שוב.');
          return;
        }
        if (blob.size > MAX_REPORT_MEDIA_BYTES) {
          setError('ההקלטה גדולה מדי. נסה לשלוח הקלטה קצרה יותר.');
          return;
        }
        setClip(blob);
        if (sendOnStop.current) void send(blob);
      };
      recorder.onerror = () => {
        if (id !== requestId.current) return;
        cleanup();
        setPhase('idle');
        setError('ההקלטה נקטעה. נסה שוב.');
      };
      recorder.start();
      setPhase('recording');
      stopTimer.current = setTimeout(() => finishRecording(false), 60_000);
    } catch (failure) {
      if (id !== requestId.current) return;
      cleanup();
      setPhase('idle');
      setError(failure instanceof DOMException && failure.name === 'NotAllowedError'
        ? 'אין הרשאה למיקרופון. אפשר לאשר אותה בהגדרות הדפדפן ולנסות שוב.'
        : 'לא הצלחנו להפעיל את המיקרופון. בדוק שהוא זמין ונסה שוב.');
    }
  }

  function finishRecording(submit: boolean) {
    const recorder = recorderRef.current;
    if (recorder?.state !== 'recording') return;
    sendOnStop.current = submit;
    setPhase('finishing');
    recorder.stop();
  }

  async function send(blob: Blob) {
    setIsSending(true);
    setError(undefined);
    setAnalysisFailed(false);
    try {
      const data = await mediaBytesToBase64(blob);
      if (await onSubmitAudio(data, blob.type)) onClose();
      else setAnalysisFailed(true);
    } catch {
      setError('לא הצלחנו לשלוח את ההקלטה. נסה שוב.');
    } finally {
      setIsSending(false);
    }
  }

  const working = isProcessing || isSending || phase === 'finishing';
  const active = phase === 'recording';
  const message = error || (analysisFailed ? analysisError || 'לא הצלחנו לפענח את ההקלטה.' : undefined);
  const status = working ? 'מעבד את ההקלטה…' : active ? 'מקליט…' : phase === 'opening'
    ? 'פותח את המיקרופון…' : clip ? 'ההקלטה מוכנה לשליחה' : 'אפשר לנסות להקליט שוב';

  function cancel() {
    if (working) return;
    cleanup();
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 sm:items-center sm:p-4"
      onClick={(event) => { if (event.target === event.currentTarget) cancel(); }}
    >
      <section id="voice-recording-sheet" role="dialog" aria-modal="true" aria-labelledby="voice-modal-title"
        className="w-full max-w-md space-y-3 rounded-t-3xl bg-white p-4 pb-safe shadow-xl sm:rounded-3xl"
        onKeyDown={(event) => { if (event.key === 'Escape') cancel(); }}
      >
        <h2 id="voice-modal-title" className="sr-only">{isUpdate ? 'עדכון דיווח בהקלטה' : 'דיווח בהקלטה'}</h2>
        <div className="flex items-center gap-3">
          <button autoFocus id="btn-voice-cancel" type="button" onClick={cancel} disabled={working} aria-label="בטל הקלטה"
            className="grid size-12 shrink-0 place-items-center rounded-full bg-slate-100 text-slate-800 hover:bg-slate-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 disabled:opacity-40"
          >
            <Square className="size-4 fill-current" aria-hidden="true" />
          </button>
          <div role="status" className="flex min-w-0 flex-1 items-center justify-center gap-2 text-center text-sm font-semibold text-slate-800">
            <Mic className={`size-4 shrink-0 ${active ? 'animate-pulse text-rose-600' : 'text-slate-500'}`} aria-hidden="true" />
            {status}
          </div>
          <button id="btn-voice-submit" type="button" aria-label="שלח הקלטה"
            disabled={working || (!active && !clip)}
            onClick={() => { if (active) finishRecording(true); else if (clip) void send(clip); }}
            className="grid size-12 shrink-0 place-items-center rounded-full bg-teal-700 text-white hover:bg-teal-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 disabled:opacity-40"
          >
            <ArrowUp className="size-6" aria-hidden="true" />
          </button>
        </div>
        {message && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-rose-50 p-2.5 text-xs text-rose-800">
            <p role="alert" className="flex min-w-0 items-center gap-1.5"><AlertCircle className="size-4 shrink-0" aria-hidden="true" />{message}</p>
            <button type="button" onClick={startRecording} disabled={working} className="flex min-h-9 items-center gap-1.5 px-1 font-semibold">
              <RotateCcw className="size-4" aria-hidden="true" /> הקלט מחדש
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
