'use client';

import { useState, ViewTransition } from 'react';
import { useAction } from 'convex/react';
import { Arrow } from '@/components/icons';
import { ResetButton } from '@/components/reset-button';
import { api } from '@/convex/_generated/api';
import { Progress } from './progress';
import { Scene } from './scene';
import { type GameState, useGameSession } from './use-game-session';

export default function GamePage() {
  const { state, failed, retry } = useGameSession();

  return (
    <div className="game">
      {failed ? (
        <div className="scene">
          <h1>Session error</h1>
          <p role="alert">The session could not start. Try again.</p>
          <button className="action" onClick={retry}>
            Try again <Arrow />
          </button>
        </div>
      ) : !state ? (
        <p className="loading" role="status">
          Loading session
        </p>
      ) : state.act2Paused ? (
        <div className="scene">
          <h1>Act II</h1>
          <p role="status">Act II is closed. Your place is saved.</p>
          <ResetButton className="action">
            New session <Arrow />
          </ResetButton>
        </div>
      ) : (
        <Turn state={state} />
      )}
    </div>
  );
}

// The progress bar stays mounted between scenes. Only the scene fades.
function Turn({ state }: { state: GameState }) {
  const { scene, session } = state;
  const { sessionId } = session;
  const turn = `${sessionId}:${session.steps}`;
  const chooseOption = useAction(api.engine.chooseOption);
  const [choice, setChoice] = useState<{
    turn: string;
    index: number;
    failed: boolean;
  } | null>(null);

  // A choice belongs to one turn, so the next scene starts with none.
  const current = choice?.turn === turn ? choice : null;
  const pending = current && !current.failed ? current.index : null;

  async function choose(index: number) {
    if (pending !== null) return;

    setChoice({ turn, index, failed: false });
    try {
      // Keep the choice selected until the subscription supplies the next step.
      await chooseOption({ sessionId, optionIndex: index });
    } catch {
      setChoice({ turn, index, failed: true });
    }
  }

  return (
    <>
      <Progress
        act={scene.act}
        steps={session.steps}
        effects={session.effectCount}
        waiting={pending !== null}
      />
      <ViewTransition key={turn} default="none" exit="depart">
        <Scene
          scene={scene}
          pending={pending}
          failed={current?.failed ?? false}
          onChoose={choose}
        />
      </ViewTransition>
    </>
  );
}
