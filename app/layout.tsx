import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Grant Assistant',
  description:
    'A first-draft grant narrative, eligibility-mismatch flags, and an attachments checklist for small nonprofits.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
