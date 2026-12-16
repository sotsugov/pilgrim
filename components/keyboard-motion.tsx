'use client';

import { useEffect } from 'react';

// Keep keyboard input instant even when a scene arrives after the key is released.
export function KeyboardMotion() {
  useEffect(() => {
    const root = document.documentElement;
    const pointer = () => root.removeAttribute('data-keyboard');
    const keyboard = () => {
      root.setAttribute('data-keyboard', '');
      window.addEventListener('pointermove', pointer, { once: true });
    };

    window.addEventListener('keydown', keyboard, true);
    window.addEventListener('pointerdown', pointer, true);
    return () => {
      window.removeEventListener('keydown', keyboard, true);
      window.removeEventListener('pointerdown', pointer, true);
      window.removeEventListener('pointermove', pointer);
      pointer();
    };
  }, []);

  return null;
}
