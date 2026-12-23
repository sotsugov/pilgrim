import { useCallback, useDeferredValue, useEffect, useRef, useState } from 'react';
import { useAction, useMutation, useQuery } from 'convex/react';
import type { FunctionReturnType } from 'convex/server';
import { api } from '@/convex/_generated/api';
import { useSessionStore } from '@/store/session-store';

export type GameState = NonNullable<
  FunctionReturnType<typeof api.engine.getCurrentScene>
>;

// Starts a session when the browser has none and follows the saved one.
export function useGameSession() {
  const sessionId = useSessionStore((state) => state.sessionId);
  const setSessionId = useSessionStore((state) => state.setSessionId);
  const clearSession = useSessionStore((state) => state.clearSession);
  const startSession = useMutation(api.engine.startSession);
  const warmCurrentScene = useAction(api.engine.warmCurrentScene);
  const starting = useRef(false);
  const warmed = useRef<string | null>(null);
  const [failed, setFailed] = useState(false);

  const current = useQuery(
    api.engine.getCurrentScene,
    sessionId ? { sessionId } : 'skip',
  );
  // Deferring the scene lets React run it through a view transition.
  const deferred = useDeferredValue(current);
  const state =
    deferred && deferred.session.sessionId === sessionId ? deferred : null;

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
    if (sessionId && current === null) clearSession();
  }, [clearSession, current, sessionId]);

  // The engine prepares the next scenes after each choice. Ask for them here
  // only when the player opens a session, because prepared scenes expire.
  useEffect(() => {
    if (!state || state.act2Disabled) return;
    const { sessionId } = state.session;
    if (warmed.current === sessionId) return;

    warmed.current = sessionId;
    void warmCurrentScene({ sessionId, maxOptions: 2 }).catch(() => {
      // The next choice can still request its scene.
    });
  }, [state, warmCurrentScene]);

  const retry = useCallback(() => setFailed(false), []);

  return { state, failed: failed && !sessionId, retry };
}
