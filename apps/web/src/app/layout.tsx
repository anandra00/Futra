import type { Metadata } from "next";
import { Space_Grotesk, Syne } from "next/font/google";
import "./globals.css";

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-space-grotesk",
  weight: ["300", "400", "500", "600", "700"],
});

const syne = Syne({
  subsets: ["latin"],
  variable: "--font-syne",
  weight: ["400", "500", "600", "700", "800"],
});

export const metadata: Metadata = {
  title: "FUTRA AI // Institutional ML Stock Terminal",
  description: "XGBoost neural forecasting and predictive technical analytics for the Indonesian Stock Exchange (IDX). Redefined with premium Neobrutalist design.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body
        className={`${spaceGrotesk.variable} ${syne.variable} font-sans antialiased bg-[#0D0D0C] text-[#F3F3ED]`}
      >
        {children}
      </body>
    </html>
  );
}
