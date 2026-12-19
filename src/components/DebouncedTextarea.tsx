import { useEffect, useRef, useState, type TextareaHTMLAttributes } from 'react';

type Props = Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'value' | 'onChange'> & {
  value: string;
  onSave: (v: string) => void;
  delay?: number;
};

/**
 * Keeps typing local and saves after a pause, on blur, when the app is hidden, and on unmount,
 * so long notes don't rewrite localStorage on every keystroke.
 */
export default function DebouncedTextarea({ value, onSave, delay = 600, ...rest }: Props) {
  const [text, setText] = useState(value);
  const latest = useRef(value);
  const saved = useRef(value);
  const timer = useRef(0);
  const save = useRef(onSave);
  useEffect(() => {
    save.current = onSave;
  });
  // Take outside changes (another tab, an import) when we have nothing unsaved.
  useEffect(() => {
    if (latest.current === saved.current && value !== saved.current) {
      latest.current = value;
      saved.current = value;
      setText(value);
    }
  }, [value]);
  useEffect(() => {
    const flush = () => {
      window.clearTimeout(timer.current);
      if (latest.current !== saved.current) {
        saved.current = latest.current;
        save.current(latest.current);
      }
    };
    const onHide = () => {
      if (document.visibilityState === 'hidden') flush();
    };
    window.addEventListener('pagehide', flush);
    document.addEventListener('visibilitychange', onHide);
    return () => {
      window.removeEventListener('pagehide', flush);
      document.removeEventListener('visibilitychange', onHide);
      flush();
    };
  }, []);
  return (
    <textarea
      {...rest}
      value={text}
      onChange={(e) => {
        const v = e.target.value;
        setText(v);
        latest.current = v;
        window.clearTimeout(timer.current);
        timer.current = window.setTimeout(() => {
          saved.current = latest.current;
          save.current(latest.current);
        }, delay);
      }}
      onBlur={(e) => {
        window.clearTimeout(timer.current);
        if (latest.current !== saved.current) {
          saved.current = latest.current;
          save.current(latest.current);
        }
        rest.onBlur?.(e);
      }}
    />
  );
}
