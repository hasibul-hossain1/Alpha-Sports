import type { Metadata, Viewport } from "next";
import { Archivo, Big_Shoulders_Stencil } from "next/font/google";
import { Providers } from "@/store/Providers";
import "./globals.css";

const archivo = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--font-archivo" });
const bigShoulders = Big_Shoulders_Stencil({
  subsets: ["latin"],
  variable: "--font-big-shoulders",
  adjustFontFallback: false,
});

export const metadata: Metadata = {
  title: { default: "Alpha Sports", template: "%s | Alpha Sports" },
  description: "Book the Alpha Sports indoor turf online. See free times, pay the advance, and play.",
};

export const viewport: Viewport = { themeColor: "#2A2322" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${archivo.variable} ${bigShoulders.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
