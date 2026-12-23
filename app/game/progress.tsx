import { useEffect, useState } from 'react';
import type { GameState } from './use-game-session';

const ACT_LABELS: Record<GameState['scene']['act'], string> = {
  act1: 'Act I',
  act2: 'Act II',
  terminal: 'Session ended',
};

export function Progress({
  act,
  steps,
  effects,
  waiting,
}: {
  act: GameState['scene']['act'];
  steps: number;
  effects: number;
  waiting: boolean;
}) {
  return (
    <div className="progress">
      <h1>{ACT_LABELS[act]}</h1>
      <span className="rule" data-waiting={waiting} aria-hidden="true" />
      <WaitStatus key={String(waiting)} waiting={waiting}>
        <span>Steps {steps}</span>
        <span>Effects {effects}</span>
      </WaitStatus>
    </div>
  );
}

// Short waits pass without a word. After a second the wait takes the place of
// the counts.
function WaitStatus({
  waiting,
  children,
}: {
  waiting: boolean;
  children: React.ReactNode;
}) {
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    if (!waiting) return;

    const startedAt = Date.now();
    const timer = window.setInterval(() => {
      setSeconds(Math.floor((Date.now() - startedAt) / 1000));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [waiting]);

  return (
    <>
      <span role="status" className="empty:hidden">
        {seconds > 0 && (
          <>
            Loading scene <span aria-hidden="true">({seconds} s)</span>
          </>
        )}
      </span>
      {seconds === 0 && children}
    </>
  );
}
