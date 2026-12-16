import "./globals.css";
import type { Metadata, Viewport } from "next";

export const metadata: Metadata = {
  title: "Qarız dápteri — dúkanlar ushın nasiya dápteri",
  description: "Dúkanlar ushın elektron qarız dápteri: nasiya jazıw, tólem qabıllaw, Telegram arqalı eske salıwlar. Qaraqalpaqsha, o'zbekcha, русский, English.",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "Qarız dápteri", statusBarStyle: "default" },
  icons: { apple: "/apple-touch-icon.png" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover",
  themeColor: "#1d5fd6",
};

const themeScript = `try{var p=localStorage.getItem('qd_theme')||'auto';var d=p==='dark'||(p==='auto'&&matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.dataset.theme=d?'dark':'light';var l=localStorage.getItem('qd_lang');if(l)document.documentElement.lang=l==='kaa'?'kaa':l}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="kaa" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <script src="https://telegram.org/js/telegram-web-app.js?59" async />
      </head>
      <body>{children}</body>
    </html>
  );
}
