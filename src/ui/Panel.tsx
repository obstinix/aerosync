import { useEffect, useRef, type ReactNode } from 'react';

/** A sheet that slides over the picture. The browser keeps the focus inside, and Escape closes it. */
export function Panel({ title, wide = false, onClose, children }: { title: string; wide?: boolean; onClose: () => void; children: ReactNode }) {
  const el = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = el.current!; if (!d.open) d.showModal(); (d.querySelector<HTMLElement>('input') ?? d.querySelector<HTMLElement>('header button'))?.focus(); }, []);
  return <dialog ref={el} aria-label={title} onClose={onClose} onPointerDown={e => { if (e.target === el.current) el.current!.close(); }}>
    <div className={`sheet${wide ? " broad" : ""}`}><header><h2>{title}</h2><button type="button" className="plain" onClick={() => el.current!.close()}>Back</button></header>{children}</div>
  </dialog>;
}
