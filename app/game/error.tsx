'use client';

import { useEffect, useRef } from 'react';
import { Arrow } from '@/components/icons';
import { useSessionStore } from '@/store/session-store';

export default function GameError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  const sessionId = useSessionStore((state) => state.sessionId);
  const failedSession = useRef(sessionId);

  useEffect(() => {
    console.error(error);
  }, [error]);

  // Reset in the header clears the session. Leave this page when it does.
  useEffect(() => {
    if (sessionId !== failedSession.current) retry();
  }, [retry, sessionId]);

  return (
    <div className="game">
      <div className="scene">
        <h1>Scene error</h1>
        <p role="alert">
          The scene could not load. Try again or reset the session.
        </p>
        <button className="action" onClick={retry}>
          Try again <Arrow />
        </button>
      </div>
    </div>
  );
}
