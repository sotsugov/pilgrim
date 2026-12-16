'use client';

import { useId, useRef, type ReactNode } from 'react';
import { useSessionStore } from '@/store/session-store';

export function ResetButton({
  className,
  children,
}: {
  className: string;
  children: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useId();
  const description = useId();
  const hasSession = useSessionStore((state) => Boolean(state.sessionId));
  const clearSession = useSessionStore((state) => state.clearSession);

  return (
    <>
      <button
        className={className}
        aria-haspopup="dialog"
        disabled={!hasSession}
        onClick={() => dialog.current?.showModal()}
      >
        {children}
      </button>
      <dialog
        ref={dialog}
        className="reset-dialog"
        aria-labelledby={title}
        aria-describedby={description}
      >
        <h2 id={title}>Reset session</h2>
        <p id={description}>You will lose your saved place.</p>
        <form method="dialog">
          <button>Cancel</button>
          <button
            type="button"
            onClick={() => {
              dialog.current?.close();
              clearSession();
            }}
          >
            Reset session
          </button>
        </form>
      </dialog>
    </>
  );
}
