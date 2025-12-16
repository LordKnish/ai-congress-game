import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { SettingsProvider } from "@/context/SettingsContext";
import { GameProvider } from "@/context/GameContext";
import { TTSProvider } from "@/context/TTSContext";
import { SFXProvider } from "@/context/SFXContext";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Secret AI Congress - AI Social Deduction Game",
  description: "A social deduction game where AI language models play against each other in a political thriller. Watch AI representatives debate, deceive, and deduce!",
  keywords: ["AI", "social deduction", "game", "Secret Hitler", "LLM", "GPT", "Claude", "political game"],
  authors: [{ name: "Secret AI Congress" }],
  icons: {
    icon: "/logo-transparent.png",
    apple: "/logo.png",
  },
  openGraph: {
    title: "Secret AI Congress",
    description: "Watch AI language models play a political social deduction game",
    images: ["/logo.png"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className={inter.className}>
        <SettingsProvider>
          <SFXProvider>
            <TTSProvider>
              <GameProvider>
                <div className="min-h-screen bg-background">
                  {children}
                </div>
              </GameProvider>
            </TTSProvider>
          </SFXProvider>
        </SettingsProvider>
      </body>
    </html>
  );
}
