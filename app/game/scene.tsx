import { useEffect, useEffectEvent, useLayoutEffect, useRef } from 'react';
import { Arrow } from '@/components/icons';
import type { GameState } from './use-game-session';

export function Scene({
  scene,
  pending,
  failed,
  onChoose,
}: {
  scene: GameState['scene'];
  pending: number | null;
  failed: boolean;
  onChoose: (index: number) => void;
}) {
  const article = useRef<HTMLElement>(null);
  const { options } = scene;

  useLayoutEffect(() => {
    window.scrollTo(0, 0);
    article.current?.focus({ preventScroll: true });
  }, []);

  const onKeyDown = useEffectEvent((event: KeyboardEvent) => {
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
    if (options[index]) onChoose(index);
  });

  useEffect(() => {
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <article className="scene" ref={article} tabIndex={-1}>
      {scene.title && <h2>{scene.title}</h2>}
      <p>{scene.description}</p>
      <div className="choices" aria-busy={pending !== null}>
        {options.map((option, index) => (
          <button
            className="choice"
            key={index}
            onClick={(event) => {
              // The second click of a double click lands on the next scene.
              if (event.detail < 2) onChoose(index);
            }}
            aria-keyshortcuts={String(index + 1)}
            // Unlike disabled, this keeps keyboard focus on the choice.
            aria-disabled={pending !== null}
            data-selected={pending === index}
          >
            <kbd>{index + 1}</kbd>
            <span>{option.text}</span>
            <Arrow />
          </button>
        ))}
      </div>
      {failed && <SaveError />}
    </article>
  );
}

function SaveError() {
  const alert = useRef<HTMLParagraphElement>(null);

  // The message sits below the choices, which can run past the screen.
  useEffect(() => {
    alert.current?.scrollIntoView({ block: 'nearest' });
  }, []);

  return (
    <p ref={alert} role="alert">
      The choice could not be saved. Choose again.
    </p>
  );
}
