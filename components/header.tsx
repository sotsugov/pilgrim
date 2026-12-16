'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTheme } from 'next-themes';
import { flushSync } from 'react-dom';
import { Moon, PilgrimIcon, ResetIcon, Sun } from './icons';
import { ResetButton } from './reset-button';
import { Separator } from './ui/separator';

export function Header() {
  const playing = usePathname() === '/game';
  const { resolvedTheme, setTheme } = useTheme();

  function toggleTheme() {
    const next = resolvedTheme === 'dark' ? 'light' : 'dark';
    if (
      document.documentElement.hasAttribute('data-keyboard') ||
      !document.startViewTransition ||
      !CSS.supports('selector(:active-view-transition-type(theme))')
    ) {
      setTheme(next);
      return;
    }

    const transition = document.startViewTransition(() => {
      // Capture the old colours and keep the new page interactive.
      transition.types.add('theme');
      flushSync(() => setTheme(next));
    });
  }

  return (
    <header className="toolbar justify-between">
      {playing ? (
        <Link
          href="/"
          className="brand flex min-h-11 items-center gap-2.5 text-2xl font-[570] tracking-[-0.045em]"
        >
          <PilgrimIcon />
          Pilgrim
        </Link>
      ) : (
        <PilgrimIcon />
      )}
      <div className="controls flex items-center">
        {playing && (
          <>
            <ResetButton className="reset gap-2 font-medium">
              <ResetIcon />
              Reset
            </ResetButton>
            <Separator orientation="vertical" className="h-5" />
          </>
        )}
        <button className="theme-toggle w-[44px]" onClick={toggleTheme}>
          <span className="hidden dark:block">
            <span className="sr-only">Light theme</span>
            <Sun />
          </span>
          <span className="dark:hidden">
            <span className="sr-only">Dark theme</span>
            <Moon />
          </span>
        </button>
      </div>
    </header>
  );
}
