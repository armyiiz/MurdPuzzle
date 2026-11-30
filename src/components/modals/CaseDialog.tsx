import { useId, useLayoutEffect, useRef } from 'react';
import type { ReactNode } from 'react';

type CaseDialogProps = {
  title: string;
  closeLabel?: string;
  wide?: boolean;
  onClose: () => void;
  children: ReactNode;
};

export function CaseDialog({ title, closeLabel = 'ปิดหน้าต่าง', wide, onClose, children }: CaseDialogProps) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    const trigger = document.activeElement;
    dialog?.showModal();
    return () => {
      dialog?.close();
      if (trigger instanceof HTMLElement && trigger.isConnected) trigger.focus({ preventScroll: true });
    };
  }, []);

  return (
    <dialog
      ref={dialogRef}
      className={wide ? 'mp-dialog mp-dialog-wide' : 'mp-dialog'}
      aria-labelledby={titleId}
      onCancel={event => { event.preventDefault(); onClose(); }}
      onClick={event => { if (event.target === event.currentTarget) onClose(); }}
    >
      <div className="mp-dialog-wrap">
        <header className="mp-dialog-header">
          <h2 id={titleId}>{title}</h2>
          <button className="mp-icon-button" type="button" aria-label={closeLabel} onClick={onClose}>
            <i className="fa-solid fa-xmark" aria-hidden="true" />
          </button>
        </header>
        <div className="mp-dialog-content">{children}</div>
      </div>
    </dialog>
  );
}
