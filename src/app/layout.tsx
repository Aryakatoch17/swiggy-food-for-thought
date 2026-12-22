import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Swiggy CampusLoop · Hostel Drop Waves',
  description:
    'Scheduled hostel Drop Waves powered by LoopBot AI and Swiggy Food MCP with Wave Captain Pickup Codes.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="font-sans antialiased bg-[#ECEAE4] text-[#141110] overflow-x-hidden">
        {children}
      </body>
    </html>
  );
}
