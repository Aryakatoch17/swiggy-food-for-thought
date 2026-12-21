import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Swiggy CampusLoop Waves · Food for Thought 2.0',
  description:
    'Scheduled Anchor-Kitchen campus delivery waves powered by LoopBot AI and Swiggy Food MCP.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Caesar+Dressing&family=Space+Grotesk:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="font-sans antialiased bg-[#F4F1EC] text-[#141110] overflow-x-hidden">
        {children}
      </body>
    </html>
  );
}
