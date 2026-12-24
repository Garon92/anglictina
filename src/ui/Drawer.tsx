import { useEffect, useRef, type ReactNode } from 'react';
import { Icon } from './icons';

/** Panel that slides up from the bottom edge (phones, tablets). Closes with Esc or a tap beside it. */
export function Drawer({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog ref={ref} className="drawer" aria-label={title} onClose={onClose} onClick={(e) => e.target === ref.current && onClose()}>
      <div className="drawer__in">
        <div className="drawer__head">
          <h2>{title}</h2>
          <button type="button" className="btn btn--plain btn--icon" onClick={onClose} aria-label="Zavřít"><Icon name="close" /></button>
        </div>
        {open && children}
      </div>
    </dialog>
  );
}
