'use client';

import Link from 'next/link';
import { ViewTransition } from 'react';
import { Arrow } from '@/components/icons';
import { InlineScript } from '@/components/inline-script';
import { SESSION_STORAGE_KEY, useSessionStore } from '@/store/session-store';

// The server cannot see a saved session. Correct the label before it paints.
const showSavedLabel = `try {
  if (JSON.parse(localStorage.getItem('${SESSION_STORAGE_KEY}')).state.sessionId)
    document.getElementById('begin').textContent = 'Continue';
} catch {}`;

export default function Home() {
  const sessionId = useSessionStore((state) => state.sessionId);

  return (
    <ViewTransition default="none" exit="depart">
      <div className="intro">
        <h1>Pilgrim</h1>
        <p>
          You wake in a cell with the water rising.
          <br />
          Somebody is watching.
        </p>
        <Link className="action" href="/game">
          <span id="begin" suppressHydrationWarning>
            {sessionId ? 'Continue' : 'Begin'}
          </span>
          <Arrow />
        </Link>
        <InlineScript html={showSavedLabel} />
      </div>
    </ViewTransition>
  );
}
