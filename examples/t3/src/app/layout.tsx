import "~/styles/globals.css";

import { type Metadata } from "next";
import { Instrument_Sans } from "next/font/google";

export const metadata: Metadata = {
  title: "Captain composer on T3",
  description: "create-t3-app with the Captain composer from the shadcn registry",
  icons: [{ rel: "icon", url: "/favicon.ico" }],
};

const font = Instrument_Sans({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-instrument",
});

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={font.variable}>
      <body>{children}</body>
    </html>
  );
}
