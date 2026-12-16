'use client';

import {
  useCallback,
  useDeferredValue,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  ViewTransition,
} from 'react';
import { useAction, useMutation, useQuery } from 'convex/react';
import type { FunctionReturnType } from 'convex/server';
import { Arrow } from '@/components/icons';
import { ResetButton } from '@/components/reset-button';
import { api } from '@/convex/_generated/api';
import { useSessionStore } from '@/store/session-store';

type SceneState = NonNullable<
  FunctionReturnType<typeof api.engine.getCurrentScene>
>;

export default function GamePage() {
  const sessionId = useSessionStore((state) => state.sessionId);
  const setSessionId = useSessionStore((state) => state.setSessionId);
  const clearSession = useSessionStore((state) => state.clearSession);
  const startSession = useMutation(api.engine.startSession);
  const starting = useRef(false);
  const [failed, setFailed] = useState(false);

  const current = useQuery(
    api.engine.getCurrentScene,
    sessionId ? { sessionId } : 'skip',
  );
  const state = useDeferredValue(current);

  useEffect(() => {
    // The browser can have a saved session before React hydrates the store.
    if (
      sessionId ||
      useSessionStore.getState().sessionId ||
      starting.current ||
      failed
    ) {
      return;
    }

    starting.current = true;
    startSession({})
      .then(setSessionId)
      .catch(() => setFailed(true))
      .finally(() => {
        starting.current = false;
      });
  }, [failed, sessionId, setSessionId, startSession]);

  useEffect(() => {
    if (sessionId && current === null) {
      clearSession();
    }
  }, [clearSession, current, sessionId]);

  if (!sessionId && failed) {
    return (
      <div className="scene">
        <h1>Session error</h1>
        <p role="alert">The session could not start. Try again.</p>
        <button className="action" onClick={() => setFailed(false)}>
          Try again <Arrow />
        </button>
      </div>
    );
  }

  if (!state || state.session.sessionId !== sessionId) {
    return (
      <p className="loading" role="status">
        Loading session
      </p>
    );
  }

  if (state.act2Paused) {
    return (
      <div className="scene">
        <h1>Act II</h1>
        <p role="status">Act II is closed. Your place is saved.</p>
        <ResetButton className="action">
          New session <Arrow />
        </ResetButton>
      </div>
    );
  }

  return (
    <ViewTransition
      key={`${sessionId}:${state.session.steps}`}
      default="none"
      exit="depart"
    >
      <Scene state={state} />
    </ViewTransition>
  );
}

function Scene({ state }: { state: SceneState }) {
  const { scene, session, act2Disabled } = state;
  const ActLabel = scene.title ? 'span' : 'h1';
  const { sessionId, steps, effects } = session;
  const chooseOption = useAction(api.engine.chooseOption);
  const warmCurrentScene = useAction(api.engine.warmCurrentScene);
  const warmed = useRef(false);
  const article = useRef<HTMLElement>(null);
  const [pending, setPending] = useState<number | null>(null);
  const [waitSeconds, setWaitSeconds] = useState(0);
  const [failed, setFailed] = useState(false);

  useLayoutEffect(() => {
    window.scrollTo(0, 0);
    article.current?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    if (act2Disabled || warmed.current) return;

    warmed.current = true;
    void warmCurrentScene({ sessionId, maxOptions: 2 }).catch(() => {
      // The next choice can still request its scene.
    });
  }, [act2Disabled, sessionId, warmCurrentScene]);

  useEffect(() => {
    if (pending === null) return;

    const startedAt = Date.now();
    const timer = window.setInterval(() => {
      setWaitSeconds(Math.floor((Date.now() - startedAt) / 1000));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [pending]);

  const choose = useCallback(
    async (optionIndex: number) => {
      if (pending !== null) return;

      setPending(optionIndex);
      setFailed(false);
      try {
        // Keep the choice selected until the subscription supplies the next step.
        await chooseOption({ sessionId, optionIndex });
      } catch {
        setPending(null);
        setWaitSeconds(0);
        setFailed(true);
      }
    },
    [chooseOption, pending, sessionId],
  );

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (
        event.repeat ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        document.querySelector('dialog[open]')
      ) {
        return;
      }

      const index = Number(event.key) - 1;
      if (scene.options[index]) void choose(index);
    }

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [choose, scene.options]);

  return (
    <article className="scene" ref={article} tabIndex={-1}>
      <div className="progress">
        <ActLabel>
          {scene.act === 'act1'
            ? 'Act I'
            : scene.act === 'act2'
              ? 'Act II'
              : 'Session ended'}
        </ActLabel>
        <span role="status" className="empty:hidden">
          {waitSeconds > 0 && (
            <>
              Loading scene <span aria-hidden="true">({waitSeconds} s)</span>
            </>
          )}
        </span>
        {waitSeconds === 0 && (
          <>
            <span>Steps {steps}</span>
            <span>Effects {effects.length}</span>
          </>
        )}
      </div>
      {scene.title && <h1>{scene.title}</h1>}
      <p>{scene.description}</p>
      <div className="choices" aria-busy={pending !== null}>
        {scene.options.map((option, index) => (
          <button
            className="choice"
            key={index}
            onClick={() => void choose(index)}
            aria-keyshortcuts={String(index + 1)}
            disabled={pending !== null}
            data-selected={pending === index}
          >
            <kbd>{index + 1}</kbd>
            <span>
              {option.requirements.length > 0 && (
                <span className="requirement">
                  {option.requirements.join(', ')}
                </span>
              )}
              {option.text}
            </span>
            <Arrow />
          </button>
        ))}
      </div>
      {failed && (
        <p role="alert">The choice could not be saved. Choose again.</p>
      )}
    </article>
  );
}
