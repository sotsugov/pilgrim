'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTheme } from 'next-themes';
import { Moon, PilgrimIcon, ResetIcon, Sun } from './icons';
import { ResetButton } from './reset-button';
import { Separator } from './ui/separator';

export function Header() {
  const playing = usePathname() === '/game';
  const { resolvedTheme, setTheme } = useTheme();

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
        <button
          className="theme-toggle w-[44px]"
          onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
        >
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
