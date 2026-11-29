import "~/styles/globals.css";

import { type Metadata } from "next";
import { Instrument_Sans } from "next/font/google";

export const metadata: Metadata = {
  title: "Captain on T3",
  description: "create-t3-app with the Captain composer, transcript and loaders, each from its shadcn registry",
  icons: [{ rel: "icon", url: "/favicon.ico" }],
};

const THEME = `try{var q=new URLSearchParams(location.search).get("theme");document.documentElement.dataset.theme=q==="dark"||q==="light"?q:matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"}catch(e){}`;

const font = Instrument_Sans({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-instrument",
});

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={font.variable} suppressHydrationWarning>
      <head>
        {/* the theme before first paint: ?theme=dark|light, else the system setting */}
        <script dangerouslySetInnerHTML={{ __html: THEME }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
