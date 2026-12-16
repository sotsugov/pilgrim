'use client';

import { useEffect, useCallback, useMemo, useState } from 'react';
import Link from 'next/link';
import { useAction, useMutation, useQuery } from 'convex/react';
import { api } from '@/convex/_generated/api';
import { useSessionStore } from '@/store/session-store';
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { AudioPlayerButton } from '@/components/audio-player';
import { Button } from '@/components/ui/button';

export default function GamePage() {
  const sessionId = useSessionStore((state) => state.sessionId);
  const setSessionId = useSessionStore((state) => state.setSessionId);
  const clearSession = useSessionStore((state) => state.clearSession);
  const startSession = useMutation(api.engine.startSession);
  const chooseOption = useAction(api.engine.chooseOption);
  const warmCurrentScene = useAction(api.engine.warmCurrentScene);
  const [isBootstrapping, setIsBootstrapping] = useState(false);
  const [isChoosing, setIsChoosing] = useState(false);
  const [choiceWaitSeconds, setChoiceWaitSeconds] = useState(0);
  const [error, setError] = useState<'start' | 'choice' | null>(null);
  const [lastWarmKey, setLastWarmKey] = useState<string | null>(null);

  const sceneState = useQuery(
    api.engine.getCurrentScene,
    sessionId ? { sessionId } : 'skip',
  );

  useEffect(() => {
    if (!sessionId && !isBootstrapping && error !== 'start') {
      setIsBootstrapping(true);
      startSession({})
        .then((newSessionId) => {
          setSessionId(newSessionId);
          setError(null);
        })
        .catch(() => {
          setError('start');
        })
        .finally(() => setIsBootstrapping(false));
    }
  }, [error, isBootstrapping, sessionId, setSessionId, startSession]);

  useEffect(() => {
    if (sessionId && sceneState === null) {
      clearSession();
    }
  }, [clearSession, sceneState, sessionId]);

  const availableOptions = useMemo(() => {
    return sceneState?.scene.options ?? [];
  }, [sceneState]);

  const handleOptionClick = useCallback(
    async (optionIndex: number) => {
      if (!sessionId || isChoosing) {
        return;
      }

      setIsChoosing(true);
      setError(null);
      try {
        await chooseOption({
          sessionId,
          optionIndex,
        });
      } catch {
        setError('choice');
      } finally {
        setIsChoosing(false);
      }
    },
    [chooseOption, isChoosing, sessionId],
  );

  const handleKeyPress = useCallback(
    (event: KeyboardEvent) => {
      const key = parseInt(event.key);
      if (!isNaN(key) && key > 0 && key <= availableOptions.length) {
        handleOptionClick(key - 1);
      }
    },
    [availableOptions, handleOptionClick],
  );

  useEffect(() => {
    window.addEventListener('keydown', handleKeyPress);
    return () => {
      window.removeEventListener('keydown', handleKeyPress);
    };
  }, [handleKeyPress]);

  useEffect(() => {
    if (!isChoosing) {
      setChoiceWaitSeconds(0);
      return;
    }

    const startedAt = Date.now();
    const timer = window.setInterval(() => {
      setChoiceWaitSeconds(
        Math.max(0, Math.floor((Date.now() - startedAt) / 1000)),
      );
    }, 500);

    return () => {
      window.clearInterval(timer);
    };
  }, [isChoosing]);
  const legacyId =
    sceneState?.scene.kind === 'act1' ? sceneState.scene.legacyId : undefined;
  const sceneWarmKey =
    sessionId && sceneState
      ? `${sessionId}:${sceneState.session.steps}:${sceneState.scene.kind}:${
          sceneState.scene.kind === 'act1'
            ? sceneState.scene.legacyId
            : sceneState.scene.kind === 'act2'
              ? sceneState.scene.generatedNodeId
              : sceneState.scene.code
        }`
      : null;

  useEffect(() => {
    if (
      !sessionId ||
      !sceneState ||
      sceneState.act2Disabled ||
      !sceneWarmKey ||
      sceneWarmKey === lastWarmKey
    ) {
      return;
    }

    void warmCurrentScene({ sessionId, maxOptions: 2 }).catch(() => {
      // The next choice can still request its scene.
    });
    setLastWarmKey(sceneWarmKey);
  }, [lastWarmKey, sceneState, sceneWarmKey, sessionId, warmCurrentScene]);

  if (!sessionId && error === 'start') {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Session error</CardTitle>
          <div role="alert" className="text-destructive">
            The session could not start. Try again.
          </div>
        </CardHeader>
        <CardFooter>
          <Button variant="outline" onClick={() => setError(null)}>
            Try again
          </Button>
        </CardFooter>
      </Card>
    );
  }

  if (!sessionId || isBootstrapping || !sceneState) {
    return <div role="status">Loading session</div>;
  }

  if (sceneState.act2Paused) {
    return (
      <Card role="status">
        <CardHeader>
          <CardTitle className="text-xl">Act II</CardTitle>
          <p>Act II is currently disabled. Your place is saved.</p>
        </CardHeader>
        <CardFooter>
          <Button variant="outline" onClick={clearSession}>
            New session
          </Button>
        </CardFooter>
      </Card>
    );
  }

  return (
    <div className="w-full mx-auto">
      <Card className="w-full">
        <CardHeader>
          {sceneState.scene.title && (
            <CardTitle className="text-xl p-2">
              {sceneState.scene.title}
            </CardTitle>
          )}
          <div className="p-2 wrap-break-word">
            {sceneState.scene.description}
          </div>
          <div className="px-2 text-xs text-muted-foreground tracking-wide">
            {sceneState.scene.act === 'act1'
              ? 'Act I'
              : sceneState.scene.act === 'act2'
                ? 'Act II'
                : 'Session ended'}
          </div>
          {isChoosing && (
            <div className="px-2 pt-2 text-xs text-muted-foreground animate-pulse">
              Loading scene
              {choiceWaitSeconds > 0 && ` (${choiceWaitSeconds} s)`}
            </div>
          )}
          {error === 'choice' && (
            <div role="alert" className="px-2 pt-2 text-destructive">
              The choice could not be saved. Choose again.
            </div>
          )}
        </CardHeader>
        <Separator />
        <CardContent className="space-y-4 mt-6">
          <div className="space-y-2">
            {availableOptions.map((option, index) => (
              <Link
                key={index}
                href="#"
                onClick={(e) => {
                  e.preventDefault();
                  void handleOptionClick(index);
                }}
                className={`block w-full p-2 rounded-md text-muted-foreground hover:text-foreground hover:bg-accent/80 transition-colors duration-200 no-underline ${
                  isChoosing ? 'pointer-events-none opacity-60' : ''
                }`}
                scroll={false}
              >
                <div className="flex gap-1">
                  <span className="font-semibold shrink-0 inline-flex items-center justify-center size-6 text-foreground">
                    {index + 1}.
                  </span>
                  <div className="grow overflow-hidden">
                    {option.requirements.length > 0 && (
                      <span className="text-muted-foreground mr-1">
                        [{option.requirements.join(', ')}]
                      </span>
                    )}
                    <span className="wrap-break-word">{option.text}</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </CardContent>
        <Separator />
        <CardFooter className="flex justify-between items-center py-4">
          <div className="text-muted items-start">
            <div>Steps: {sceneState.session.steps}</div>
            <div>Effects: {sceneState.session.effects.length}</div>
          </div>
          <AudioPlayerButton destinationId={legacyId} />
        </CardFooter>
      </Card>
    </div>
  );
}
