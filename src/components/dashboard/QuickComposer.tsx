import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowUp, Camera, Mic } from 'lucide-react';
import { useApp } from '../../context/AppContext';

interface QuickComposerProps {
  onSubmitText: (text: string) => void;
  onVoiceClick: () => void;
  onPhotoClick: () => void;
  isProcessing: boolean;
  externalText: { value: string } | null;
}

const actionClass = 'flex min-h-11 items-center justify-center gap-2 rounded-xl bg-teal-50 px-3 text-sm font-semibold text-teal-900 hover:bg-teal-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 disabled:opacity-40';

export function QuickComposer({ onSubmitText, onVoiceClick, onPhotoClick, isProcessing, externalText }: QuickComposerProps) {
  const { foodMemories } = useApp();
  const [text, setText] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (externalText) setText(externalText.value);
  }, [externalText]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!text.trim() || isProcessing) return;
    onSubmitText(text.trim());
    setText('');
  };

  return (
    <section id="quick-food-composer" aria-label="דיווח אוכל">
      <form onSubmit={submit} className="space-y-2 rounded-2xl border border-slate-200 bg-white p-2.5 shadow-xs">
        <div className="flex items-center gap-1 rounded-xl bg-slate-50 px-2 ring-1 ring-slate-200 focus-within:ring-2 focus-within:ring-teal-600">
          <label htmlFor="food-input-field" className="sr-only">מה אכלת עכשיו?</label>
          <input
            ref={inputRef}
            id="food-input-field"
            className="h-12 min-w-0 flex-1 bg-transparent px-1 text-base text-slate-900 outline-none placeholder:text-slate-600"
            type="text"
            enterKeyHint="send"
            placeholder="מה אכלת עכשיו?"
            value={text}
            onChange={(event) => setText(event.target.value)}
            disabled={isProcessing}
          />
          {text.trim() && (
            <button id="btn-composer-send" type="submit" disabled={isProcessing} aria-label="שלח דיווח" className="grid size-9 shrink-0 place-items-center rounded-full bg-teal-700 text-white hover:bg-teal-800 disabled:opacity-40">
              <ArrowUp className="size-5" aria-hidden="true" />
            </button>
          )}
        </div>
        <div className="grid grid-cols-2 gap-2">
          <button id="btn-composer-mic" type="button" onClick={() => {
            inputRef.current?.blur();
            onVoiceClick();
          }} disabled={isProcessing} className={actionClass}>
            <Mic className="size-5" aria-hidden="true" /> הקלטה
          </button>
          <button id="btn-composer-camera" type="button" onClick={() => {
            inputRef.current?.blur();
            onPhotoClick();
          }} disabled={isProcessing} className={actionClass}>
            <Camera className="size-5" aria-hidden="true" /> צילום
          </button>
        </div>
      </form>
      {foodMemories.length > 0 && (
        <div className="mt-1 flex gap-2 overflow-x-auto" aria-label="מאכלים שמורים">
          {foodMemories.map((memory) => (
            <button
              key={memory.id}
              type="button"
              onClick={() => onSubmitText(memory.triggerName)}
              disabled={isProcessing}
              title={memory.resolvedDescription}
              className="shrink-0 rounded-lg px-2 py-1.5 text-xs text-teal-800 hover:bg-teal-50 disabled:opacity-40"
            >
              {memory.triggerName}
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
