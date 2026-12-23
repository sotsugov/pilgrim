import { ThemeProvider } from '@/components/theme-provider';
import { ConvexClientProvider } from '@/components/convex-client-provider';
import { Header } from '@/components/header';
import { KeyboardMotion } from '@/components/keyboard-motion';
import type { Metadata } from 'next';
import './globals.css';
import localFont from 'next/font/local';

// Latin subset of Inter 4.001. The README has the command that made it.
const sans = localFont({
  src: './fonts/inter-latin.woff2',
  weight: '100 900',
  display: 'swap',
  variable: '--font-inter',
});

export const metadata: Metadata = {
  title: 'Pilgrim',
  icons: { icon: '/favicon.ico' },
  description:
    'You wake in a cell with the water rising. Somebody is watching.',
  creator: 'Igor Sotsugov',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en-GB" className={sans.variable} suppressHydrationWarning>
      <body className="font-sans antialiased">
        <ConvexClientProvider>
          <ThemeProvider
            attribute="class"
            defaultTheme="dark"
            enableSystem
            disableTransitionOnChange
          >
            <KeyboardMotion />
            <div className="room" aria-hidden="true" />
            <Header />
            <main>{children}</main>
            <footer>
              <a
                href="https://isv.ee"
                target="_blank"
                rel="noopener noreferrer"
              >
                A project by ISV
              </a>
            </footer>
          </ThemeProvider>
        </ConvexClientProvider>
      </body>
    </html>
  );
}
