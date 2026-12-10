import { useEffect, useState, type FormEvent } from 'react';
import { Camera, Mic, Send } from 'lucide-react';
import { useApp } from '../../context/AppContext';

interface QuickComposerProps {
  onSubmitText: (text: string) => void;
  onVoiceClick: () => void;
  onPhotoClick: () => void;
  isProcessing: boolean;
  externalText: { value: string } | null;
}

const actionClass = 'grid size-11 shrink-0 place-items-center rounded-lg text-slate-600 hover:bg-teal-50 hover:text-teal-800 focus-visible:outline-2 focus-visible:outline-teal-600 disabled:opacity-40';

export function QuickComposer({ onSubmitText, onVoiceClick, onPhotoClick, isProcessing, externalText }: QuickComposerProps) {
  const { foodMemories } = useApp();
  const [text, setText] = useState('');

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
      <form onSubmit={submit} className="flex items-center gap-0.5 rounded-xl border border-slate-200 bg-white px-1 shadow-xs focus-within:border-teal-600">
        <label htmlFor="food-input-field" className="sr-only">מה אכלת עכשיו?</label>
        <input
          id="food-input-field"
          className="h-11 min-w-0 flex-1 bg-transparent px-2 text-sm text-slate-900 outline-none placeholder:text-slate-500"
          type="text"
          placeholder="מה אכלת עכשיו?"
          value={text}
          onChange={(event) => setText(event.target.value)}
          disabled={isProcessing}
        />
        <button id="btn-composer-camera" type="button" onClick={onPhotoClick} disabled={isProcessing} aria-label="צלם או העלה תמונת מנה" className={actionClass}>
          <Camera className="size-5" />
        </button>
        <button id="btn-composer-mic" type="button" onClick={onVoiceClick} disabled={isProcessing} aria-label="הקלט דיווח קולי" className={actionClass}>
          <Mic className="size-5" />
        </button>
        {text.trim() && (
          <button id="btn-composer-send" type="submit" disabled={isProcessing} aria-label="שלח דיווח" className={actionClass}>
            <Send className="size-5 rotate-180 text-teal-700" />
          </button>
        )}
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
