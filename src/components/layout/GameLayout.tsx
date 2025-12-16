"use client";

import { ReactNode, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { RetroButton } from "@/components/ui/retro-button";
import { useSettings } from "@/context/SettingsContext";
import { useGame } from "@/context/GameContext";
import { useSFX } from "@/context/SFXContext";
import { Volume2, VolumeX, HelpCircle } from "lucide-react";
import { RulesModal } from "@/components/game/RulesModal";

interface GameLayoutProps {
  children: ReactNode;
  showHeader?: boolean;
}

export function GameLayout({ children, showHeader = true }: GameLayoutProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [showRules, setShowRules] = useState(false);
  
  const { state: settingsState } = useSettings();
  const { state: gameState, dispatch: gameDispatch } = useGame();
  const { state: sfxState, setEnabled: setSfxEnabled } = useSFX();
  
  const { apiKey } = settingsState;

  const handleResetGame = () => {
    gameDispatch({ type: "RESET_GAME" });
    router.push("/setup");
  };

  return (
    <main className="relative h-screen flex flex-col overflow-hidden bg-slate-950">
      {/* Background Elements */}
      <div className="absolute inset-0 bg-gradient-to-b from-slate-900 via-slate-950 to-black" />
      
      {/* Animated gradient orbs */}
      <div className="absolute top-1/4 left-1/4 w-[500px] h-[500px] bg-blue-500/10 rounded-full blur-[120px] animate-pulse" />
      <div className="absolute bottom-1/4 right-1/4 w-[400px] h-[400px] bg-red-500/10 rounded-full blur-[120px] animate-pulse [animation-delay:1s]" />
      
      {/* Subtle grid */}
      <div
        className="absolute inset-0 opacity-[0.03]"
        style={{
          backgroundImage: `linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px),
                           linear-gradient(90deg, rgba(255,255,255,0.1) 1px, transparent 1px)`,
          backgroundSize: "100px 100px",
        }}
      />

      {/* Vignette */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_0%,rgba(0,0,0,0.6)_100%)] pointer-events-none" />

      {/* Header */}
      {showHeader && (
        <header className="border-b border-slate-800 bg-slate-950/80 backdrop-blur-md shrink-0 z-50">
          <div className="container mx-auto px-4 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3 cursor-pointer" onClick={() => router.push("/")}>
                <Image
                  src="/logo-transparent.png"
                  alt="Secret AI Congress"
                  width={40}
                  height={40}
                  className="rounded-lg"
                />
                <div>
                  <h1 className="text-xl font-bold text-white tracking-tight">
                    SECRET <span className="text-liberal">AI</span> CONGRESS
                  </h1>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <RetroButton
                  variant="ghost"
                  size="icon"
                  onClick={() => setSfxEnabled(!sfxState.enabled)}
                  title={sfxState.enabled ? "Mute Sound Effects" : "Enable Sound Effects"}
                >
                  {sfxState.enabled ? (
                    <Volume2 className="w-5 h-5 text-slate-400 hover:text-white transition-colors" />
                  ) : (
                    <VolumeX className="w-5 h-5 text-slate-400 hover:text-white transition-colors" />
                  )}
                </RetroButton>
                <RetroButton variant="ghost" size="icon" onClick={() => setShowRules(true)} title="Classified Protocols">
                  <HelpCircle className="w-5 h-5 text-slate-400 hover:text-white transition-colors" />
                </RetroButton>
                {pathname === "/game" && gameState.discussionTimer > 0 && (
                  <Badge variant="outline" className="text-lg px-3 py-1 border-yellow-500 text-yellow-500 animate-pulse bg-yellow-500/10">
                    ⏱️ {gameState.discussionTimer}s
                  </Badge>
                )}
                <Badge variant={apiKey ? "outline" : "destructive"} className={apiKey ? "border-liberal text-liberal bg-liberal/10" : ""}>
                  {apiKey ? "UPLINK SECURE" : "NO UPLINK"}
                </Badge>
                {pathname === "/game" && gameState.phase === "game_over" && (
                  <Button variant="outline" size="sm" onClick={handleResetGame}>
                    New Game
                  </Button>
                )}
                {pathname === "/setup" && gameState.phase !== "setup" && (
                  <Button variant="outline" size="sm" onClick={() => router.push("/game")}>
                    View Game
                  </Button>
                )}
              </div>
            </div>
          </div>
        </header>
      )}

      {/* Main Content */}
      <div className={`relative z-10 container mx-auto px-4 py-4 ${pathname === "/game" ? "flex-1 flex flex-col min-h-0 overflow-hidden" : "overflow-auto flex-1"}`}>
        {children}
      </div>
      
      {/* Rules Modal */}
      <RulesModal isOpen={showRules} onClose={() => setShowRules(false)} />
    </main>
  );
}
