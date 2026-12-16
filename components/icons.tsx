import type { ReactNode } from 'react';

function Icon({ size, children }: { size: number; children: ReactNode }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

export function ResetIcon() {
  return (
    <Icon size={18}>
      <path d="M3 4v6h6M3 10a9 9 0 1 1 1 7" />
    </Icon>
  );
}

export function Sun() {
  return (
    <Icon size={24}>
      <circle cx="12" cy="12" r="5" />
      <path d="M12 1v3m0 16v3M1 12h3m16 0h3M4.2 4.2l2.1 2.1m11.4 11.4 2.1 2.1m0-15.6-2.1 2.1M6.3 17.7l-2.1 2.1" />
    </Icon>
  );
}

export function Moon() {
  return (
    <Icon size={23}>
      <path d="M21 14.2A9.3 9.3 0 0 1 9.8 3 9.3 9.3 0 1 0 21 14.2Z" />
    </Icon>
  );
}

export function PilgrimIcon() {
  return (
    <svg
      width="44"
      height="32"
      viewBox="0 0 44 32"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      aria-hidden="true"
    >
      <path d="M2 16Q22-8 42 16Q22 40 2 16Z" />
      <circle cx="22" cy="16" r="8" />
      <path d="M22 12v8" strokeWidth="3" />
    </svg>
  );
}

export function Arrow() {
  return (
    <svg
      className="arrow"
      width="26"
      height="20"
      viewBox="0 0 26 20"
      stroke="currentColor"
      strokeWidth="1.6"
      fill="none"
      aria-hidden="true"
    >
      <path d="M1 10h23m-8-8 8 8-8 8" />
    </svg>
  );
}
