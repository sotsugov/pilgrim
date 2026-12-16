'use client';

import Link from 'next/link';
import { ViewTransition } from 'react';
import { Arrow } from '@/components/icons';
import { useSessionStore } from '@/store/session-store';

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
          {sessionId ? 'Continue' : 'Begin'}
          <Arrow />
        </Link>
      </div>
    </ViewTransition>
  );
}
