import type { Metadata } from 'next';
import { Geist } from 'next/font/google';
import './globals.css';
const geist = Geist({ subsets: ['latin'], variable: '--font-geist' });
export const metadata: Metadata = { title: 'Scratchr | A little scratch. A big possibility.', description: 'NFT scratch cards on Robinhood Chain and Solana. Buy a card, reveal your numbers, and claim your rewards.' };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en" data-theme="dark"><body className={geist.variable}>{children}</body></html>;
}
