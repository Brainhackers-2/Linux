import type { Metadata } from 'next';
import { Bricolage_Grotesque, Plus_Jakarta_Sans, JetBrains_Mono } from 'next/font/google';
import './globals.css';

const bricolage = Bricolage_Grotesque({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-bricolage',
  display: 'swap',
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-jakarta',
  display: 'swap',
});

const jetbrains = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-jetbrains',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'LinuxLab — Maîtrise & Pratique GNU/Linux',
  description:
    'Plateforme interactive de maîtrise GNU/Linux : terminal bash simulé, cours complets, travaux pratiques corrigés, calculateurs de permissions et examen blanc.',
  openGraph: {
    title: 'LinuxLab — Maîtrise & Pratique GNU/Linux',
    description:
      'Plateforme interactive de maîtrise GNU/Linux : terminal bash simulé, cours complets, travaux pratiques corrigés et simulateurs visuels.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'LinuxLab — Maîtrise & Pratique GNU/Linux',
    description:
      'Plateforme interactive de maîtrise GNU/Linux : terminal bash simulé, cours complets et travaux pratiques corrigés.',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="fr"
      className={`${bricolage.variable} ${jakarta.variable} ${jetbrains.variable}`}
      suppressHydrationWarning
    >
      <body
        className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 antialiased"
        suppressHydrationWarning
      >
        {children}
      </body>
    </html>
  );
}
