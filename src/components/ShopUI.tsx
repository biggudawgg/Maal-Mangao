import { useEffect, useId, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';

export const tote = new URL('../assets/images/shop-tote.webp', import.meta.url).href;

export function Wordmark() {
  return (
    <span className="mm-word">
      <svg aria-hidden="true" viewBox="0 0 36 36" fill="none">
        <path d="M5 13Q5 9 9 9H27Q31 9 31 13L33 28Q33 34 27 34H9Q3 34 3 28Z" fill="#126140" />
        <path d="M12 12V9a6 6 0 0 1 12 0v3" stroke="#126140" strokeWidth="3" />
        <path d="M12 17q0 7 6 7t6-7" stroke="#cefa85" strokeWidth="3.3" strokeLinecap="round" />
      </svg>
      Maal Mangao
    </span>
  );
}

export function Sheet({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => {
    const dialog = ref.current!;
    const old = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    dialog.showModal();
    return () => {
      dialog.close();
      document.body.style.overflow = old;
    };
  }, []);
  return (
    <dialog
      ref={ref}
      className="mm-sheet"
      aria-labelledby={id}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) close();
      }}
    >
      <section>
        <header>
          <h2 id={id}>{title}</h2>
          <button className="mm-icon" onClick={close} type="button" aria-label="Close dialog">
            <X />
          </button>
        </header>
        {children}
      </section>
    </dialog>
  );
}

export function Completion({ count, total }: { count: number; total: number }) {
  return (
    <span className="mm-completion" aria-label={`${count} of ${total} quantities set`}>
      <b>{count}</b>/{total}
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="10" stroke="#dfe7df" fill="none" strokeWidth="3" />
        <circle
          cx="12"
          cy="12"
          r="10"
          stroke="#009456"
          strokeLinecap="round"
          fill="none"
          strokeWidth="3"
          pathLength="100"
          strokeDasharray={`${total ? (count / total) * 100 : 0} 100`}
          transform="rotate(-90 12 12)"
        />
      </svg>
    </span>
  );
}
