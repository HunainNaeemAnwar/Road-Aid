import type { Metadata } from 'next';
import { Chivo_Mono } from 'next/font/google';
import type { ReactNode } from 'react';
import './globals.css';

const chivoMono = Chivo_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '800'],
  display: 'swap',
  variable: '--font-chivo-mono',
});

export const metadata: Metadata = {
  title: 'Road-Aid KHI | Karachi Roadside Rescue Dispatch',
  description:
    'Zero-app AI-coordinated roadside rescue dispatch, fixed PKR pricing, and safety guidance for Karachi.',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={chivoMono.variable}>
      <body className="min-h-dvh bg-paper text-ink font-body antialiased">
        {children}
      </body>
    </html>
  );
}
