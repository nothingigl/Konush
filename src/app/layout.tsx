import type { Metadata, Viewport } from 'next';
import { Nunito, Onest } from 'next/font/google';
import { AppShell } from '@/components/app-shell';
import { AppProvider } from '@/components/providers/app-provider';
import { PwaRegister } from '@/components/pwa-register';
import { getSiteUrl, SITE_NAME, SITE_TAGLINE_RU } from '@/lib/seo/site';
import messages from '../../messages/ru.json';
import './globals.css';

const onest = Onest({
  subsets: ['latin', 'latin-ext', 'cyrillic', 'cyrillic-ext'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-sans',
  display: 'swap',
});

const nunito = Nunito({
  subsets: ['latin', 'latin-ext', 'cyrillic', 'cyrillic-ext'],
  weight: ['600', '700', '800', '900'],
  variable: '--font-display',
  display: 'swap',
});

export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  title: {
    default: `${messages.app.title} — ${SITE_TAGLINE_RU}`,
    template: `%s | ${SITE_NAME}`,
  },
  description: messages.app.subtitle,
  manifest: '/manifest.webmanifest',
  applicationName: SITE_NAME,
  appleWebApp: {
    capable: true,
    title: SITE_NAME,
    statusBarStyle: 'default',
  },
  icons: {
    icon: [
      { url: '/icons/icon-192.png?v=3', sizes: '192x192', type: 'image/png' },
      { url: '/icons/icon-192.svg?v=3', type: 'image/svg+xml' },
    ],
    apple: [{ url: '/icons/apple-touch-icon.png?v=3', sizes: '180x180', type: 'image/png' }],
  },
  alternates: {
    canonical: '/',
  },
  openGraph: {
    type: 'website',
    locale: 'ru_RU',
    siteName: SITE_NAME,
    title: `${SITE_NAME} — ${SITE_TAGLINE_RU}`,
    description: messages.app.subtitle,
    url: '/',
  },
  twitter: {
    card: 'summary_large_image',
    title: `${SITE_NAME} — ${SITE_TAGLINE_RU}`,
    description: messages.app.subtitle,
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#FAF6F0' },
    { media: '(prefers-color-scheme: dark)', color: '#14191F' },
  ],
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

const PREHYDRATION_UI_SCRIPT = `(function(){try{var raw=localStorage.getItem('konush_ui_prefs_v1');var p=raw?JSON.parse(raw):{};var t=p.theme||'system';var fs=p.fontScale||'normal';var lang=p.uiLang==='kk'?'kk':'ru';var r=document.documentElement;r.lang=lang;r.setAttribute('data-font-scale',fs);var dark=t==='dark'||(t==='system'&&window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches);if(dark){r.classList.add('dark');}else{r.classList.remove('dark');}}catch(e){}})();`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ru" suppressHydrationWarning className={`${onest.variable} ${nunito.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: PREHYDRATION_UI_SCRIPT }} />
      </head>
      <body className="min-h-dvh bg-[var(--bg-primary)] font-sans text-[var(--text-primary)] antialiased">
        <AppProvider>
          <AppShell>{children}</AppShell>
          <PwaRegister />
        </AppProvider>
      </body>
    </html>
  );
}
