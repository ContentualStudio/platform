import type { Metadata } from "next";
import { Inter, Pacifico } from "next/font/google";
import { Providers } from "@/app/providers";
import { THEME_PRE_PAINT_SCRIPT } from "@/lib/theme";
import "./globals.css";

const inter = Inter({
  display: "swap",
  subsets: ["latin"],
  variable: "--font-inter",
  weight: ["400", "500", "600", "700", "800"]
});

const pacifico = Pacifico({
  display: "swap",
  subsets: ["latin"],
  variable: "--font-pacifico",
  weight: "400"
});

export const metadata: Metadata = {
  title: "Contentual",
  description: "Contentual web app"
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{ __html: THEME_PRE_PAINT_SCRIPT }}
        />
      </head>
      <body
        className={`${inter.variable} ${pacifico.variable}`}
        suppressHydrationWarning
      >
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
