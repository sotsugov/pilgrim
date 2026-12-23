'use client';

// Runs while the browser parses the page, before the first paint. React warns
// about scripts it renders later, so the client copy carries an inert type.
export function InlineScript({ html }: { html: string }) {
  return (
    <script
      type={typeof window === 'undefined' ? 'text/javascript' : 'text/plain'}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
