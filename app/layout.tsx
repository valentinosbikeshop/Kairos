import type { Metadata, Viewport } from 'next';
import { Cinzel, JetBrains_Mono, Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';

const cinzel = Cinzel({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  display: 'swap',
  variable: '--font-gothic',
});

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  display: 'swap',
  variable: '--font-sans',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['500', '600'],
  display: 'swap',
  variable: '--font-mono',
});

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: 'cover',
  interactiveWidget: 'resizes-content',
  themeColor: '#0B0A0E',
};

export const metadata: Metadata = {
  title: 'KAIROS — Disciplina y Entrenamiento Inteligente',
  description:
    'Santuario personal de entrenamiento físico, rutinas inteligentes y temporización precisa.',
  applicationName: 'KAIROS',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'KAIROS',
  },
  formatDetection: {
    telephone: false,
  },
  other: {
    'apple-mobile-web-app-capable': 'yes',
    'apple-mobile-web-app-status-bar-style': 'black-translucent',
    'mobile-web-app-capable': 'yes',
  },
};

const THEME_INIT_SCRIPT = `(function(){try{var m=document.querySelector('meta[name="theme-color"]');var apply=function(t){document.documentElement.dataset.userTheme=t;if(m)m.setAttribute('content',t==='gabi'?'#FCF8FA':'#0B0A0E');};var p=new URLSearchParams(window.location.search).get('previewTheme');if(p==='gabi'||p==='default'){apply(p);return;}var o=localStorage.getItem('kairos_theme_override');if(o==='gabi'||o==='default'){apply(o);return;}var raw=localStorage.getItem('kairos_cached_user_v2');if(raw){var u=JSON.parse(raw);var parts=[(u&&u.username)||'',(u&&u.displayName)||'',(u&&u.name)||'',((u&&u.email)||'').split('@')[0]];var s=parts.join(' ').normalize('NFD').replace(/[\\u0300-\\u036f]/g,'').toLowerCase();var rx=/^(?:gabi+\\d*|gaby+\\d*|gabriell?a[a-z0-9]*|gabi{2,}[a-z0-9]*|gaby{2,}[a-z0-9]*|(?:gabi+|gaby+)(?:celeste|villamil)[a-z0-9]*)$/;var toks=s.split(/[^a-z0-9]+/).filter(Boolean);if(toks.some(function(t){return rx.test(t);})){apply('gabi');}}}catch(e){}})();`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="es"
      className={`dark ${cinzel.variable} ${plusJakartaSans.variable} ${jetbrainsMono.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-[100dvh] overflow-x-clip font-sans antialiased bg-background text-brand selection:bg-gothic/30 selection:text-brand">
        {children}
      </body>
    </html>
  );
}
