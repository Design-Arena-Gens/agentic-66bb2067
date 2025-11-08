import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'AI Forex Trading Bot',
  description: 'AI-driven forex signals with MT5 bridge',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <div className="container">
          <header className="py-6">
            <h1 className="text-2xl font-semibold">AI Forex Trading Bot</h1>
            <p className="text-sm text-gray-300 mt-1">Signals, orders, and MT5 bridge</p>
          </header>
          {children}
        </div>
      </body>
    </html>
  );
}
