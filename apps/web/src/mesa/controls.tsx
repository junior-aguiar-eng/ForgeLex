import { useId, useLayoutEffect, useRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { X } from 'lucide-react';

export function ForgeMark() {
  return (
    <svg className="forge-mark" viewBox="0 0 40 40" aria-hidden="true" fill="currentColor">
      <path d="M4 36C9 27 7 14 16 7C21 3 29 4 38 3C34 11 29 13 21 13C16 13 13 16 11 20C16 16 22 16 30 16C27 22 23 24 17 24C12 24 12 33 4 36Z" />
      <path className="nib" d="M13 36C16 33 16 28 20 27C22 26 24 26 27 25C23 31 20 34 13 36Z" />
    </svg>
  );
}

export function IconButton({ label, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return <button type="button" aria-label={label} title={label} {...props} />;
}

export function MesaDialog({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const id = useId();
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const dialog = ref.current!;
    const trigger = document.activeElement;
    dialog.showModal();
    dialog.querySelector<HTMLElement>('[data-initial]')?.focus();
    return () => {
      dialog.close();
      if (trigger instanceof HTMLElement && trigger.isConnected) trigger.focus();
    };
  }, []);
  return (
    <dialog
      ref={ref}
      aria-labelledby={id}
      onClick={(event) => {
        if (event.target === ref.current) onClose();
      }}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      <div className="dialogin">
        <div className="row">
          <h2 id={id}>{title}</h2>
          <IconButton label="Fechar" onClick={onClose}>
            <X />
          </IconButton>
        </div>
        {children}
      </div>
    </dialog>
  );
}
