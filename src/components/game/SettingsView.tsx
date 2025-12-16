"use client";

import { useState } from "react";
import { Check, Share2 } from "lucide-react";
import { GlassCard, GlassCardHeader, GlassCardTitle, GlassCardDescription, GlassCardContent } from "@/components/ui/glass-card";
import { RetroButton } from "@/components/ui/retro-button";
import { TTSSettings } from "@/components/tts/TTSSettings";
import { ModelSelector } from "@/components/ui/model-selector";
import { useSettings, SettingsAction } from "@/context/SettingsContext";
import { encodeSettingsToUrl } from "@/lib/url-config";

interface SettingsViewProps {
  settings: ReturnType<typeof useSettings>["state"]["settings"];
  apiKey: string;
  setApiKey: (key: string) => void;
  setPlayerCount: (count: number) => void;
  updatePlayer: (index: number, config: { name?: string; modelId?: string }) => void;
  setDiscussionTimer: (seconds: number) => void;
  saveToLocalStorage: () => void;
  canStart: boolean;
  onStartGame: () => void;
  settingsDispatch: React.Dispatch<SettingsAction>;
  allPlayersHaveModels: boolean;
}

export function SettingsView({
  settings,
  apiKey,
  setApiKey,
  setPlayerCount,
  updatePlayer,
  setDiscussionTimer,
  saveToLocalStorage,
  canStart,
  onStartGame,
  settingsDispatch,
  allPlayersHaveModels,
}: SettingsViewProps) {
  const [copied, setCopied] = useState(false);

  const handleShare = () => {
    const encoded = encodeSettingsToUrl(settings);
    const url = `${window.location.origin}/setup?config=${encoded}`;
    navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12 animate-fade-in">
      {/* Left Column: Mission Parameters (Game Setup) */}
      <div className="lg:col-span-3 space-y-6">
        <GlassCard>
          <GlassCardHeader>
            <div className="flex items-center justify-between">
              <div>
                <GlassCardTitle className="text-white font-mono uppercase tracking-wider text-lg">Session Protocols</GlassCardTitle>
                <GlassCardDescription className="text-xs">
                  Establish session parameters
                </GlassCardDescription>
              </div>
              <RetroButton
                variant="ghost"
                size="icon"
                onClick={handleShare}
                className="h-8 w-8"
              >
                {copied ? <Check className="w-4 h-4 text-green-500" /> : <Share2 className="w-4 h-4" />}
              </RetroButton>
            </div>
          </GlassCardHeader>
          <GlassCardContent>
            <div className="space-y-6">
              <div>
                <label className="text-xs text-slate-400 font-mono uppercase mb-2 block">Committee Size</label>
                <div className="grid grid-cols-3 gap-2">
                  {[5, 6, 7, 8, 9, 10].map((count) => (
                    <RetroButton
                      key={count}
                      variant={settings.playerCount === count ? "liberal" : "outline"}
                      size="sm"
                      className="w-full"
                      onClick={() => setPlayerCount(count)}
                    >
                      {count}
                    </RetroButton>
                  ))}
                </div>
              </div>
              <div>
                <label className="text-xs text-slate-400 font-mono uppercase mb-2 block">Floor Time Limit</label>
                <div className="grid grid-cols-2 gap-2">
                  {[60, 120, 180, 240].map((seconds) => (
                    <RetroButton
                      key={seconds}
                      variant={settings.discussionTimer === seconds ? "liberal" : "outline"}
                      size="sm"
                      onClick={() => setDiscussionTimer(seconds)}
                    >
                      {seconds}s
                    </RetroButton>
                  ))}
                </div>
              </div>
            </div>
          </GlassCardContent>
        </GlassCard>

        {/* API Key Card */}
        <GlassCard>
          <GlassCardHeader>
            <GlassCardTitle className="text-white font-mono uppercase tracking-wider text-lg">Neural Uplink</GlassCardTitle>
            <GlassCardDescription className="text-xs">
              Establish secure connection
            </GlassCardDescription>
          </GlassCardHeader>
          <GlassCardContent>
            <div className="space-y-4">
              <input
                type="password"
                placeholder="sk-or-..."
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                className="w-full rounded-none border border-slate-600 bg-slate-900/50 px-3 py-2 text-white placeholder:text-slate-600 focus:border-liberal focus:outline-none focus:ring-1 focus:ring-liberal font-mono text-sm"
              />
              <p className="text-[10px] text-amber-500 font-mono">
                // WARNING: KEY STORED LOCALLY
              </p>
              <div className="flex items-center justify-end">
                <RetroButton
                  variant="outline"
                  size="sm"
                  onClick={saveToLocalStorage}
                >
                  SAVE KEY
                </RetroButton>
              </div>
            </div>
          </GlassCardContent>
        </GlassCard>

        {/* TTS Settings */}
        <TTSSettings />
      </div>

      {/* Center Column: Agent Dossiers (Players) */}
      <div className="lg:col-span-9 space-y-6">
        <GlassCard className="h-full flex flex-col">
          <GlassCardHeader>
            <GlassCardTitle className="text-white font-mono uppercase tracking-wider text-lg">Congressional Roster</GlassCardTitle>
            <GlassCardDescription className="text-xs">
              Identify representatives
            </GlassCardDescription>
          </GlassCardHeader>
          <GlassCardContent className="flex-1">
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {settings.players.map((player, index) => (
                <div key={player.id} className="group relative p-4 rounded-sm border border-slate-700 bg-slate-800/30 hover:border-liberal/50 transition-colors">
                  {/* Decorative corner markers */}
                  <div className="absolute top-0 left-0 w-2 h-2 border-t border-l border-slate-500 group-hover:border-liberal transition-colors" />
                  <div className="absolute top-0 right-0 w-2 h-2 border-t border-r border-slate-500 group-hover:border-liberal transition-colors" />
                  <div className="absolute bottom-0 left-0 w-2 h-2 border-b border-l border-slate-500 group-hover:border-liberal transition-colors" />
                  <div className="absolute bottom-0 right-0 w-2 h-2 border-b border-r border-slate-500 group-hover:border-liberal transition-colors" />

                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-10 h-10 rounded bg-slate-700 flex items-center justify-center text-xl border border-slate-600">
                      🤖
                    </div>
                    <div className="flex-1">
                      <label className="text-[10px] text-slate-500 font-mono uppercase block">Designation</label>
                      <input
                        type="text"
                        value={player.name}
                        onChange={(e) => updatePlayer(index, { name: e.target.value })}
                        className="w-full bg-transparent border-b border-slate-600 text-white text-sm focus:outline-none focus:border-liberal font-bold"
                      />
                    </div>
                  </div>
                  
                  <div>
                    <label className="text-[10px] text-slate-500 font-mono uppercase block mb-1">Neural Engine</label>
                    <ModelSelector
                      value={player.modelId}
                      onValueChange={(modelId) => updatePlayer(index, { modelId })}
                      apiKey={apiKey}
                    />
                  </div>
                </div>
              ))}
            </div>
          </GlassCardContent>
          
          {/* Start Game Button Area */}
          <div className="p-6 border-t border-white/5 flex flex-col items-center gap-4 bg-slate-900/30">
            {!canStart && (
              <div className="flex items-center gap-2 text-amber-500 text-xs font-mono bg-amber-500/10 px-4 py-2 rounded border border-amber-500/20">
                <span>⚠️</span>
                {!apiKey
                  ? "MISSING UPLINK KEY"
                  : !allPlayersHaveModels
                  ? "ASSIGN ENGINES TO ALL REPS"
                  : "INCOMPLETE PARAMETERS"}
              </div>
            )}
            <RetroButton
              size="lg"
              className="px-12 py-6 text-lg tracking-widest w-full max-w-md"
              disabled={!canStart}
              onClick={onStartGame}
              variant={canStart ? "liberal" : "outline"}
            >
              {canStart ? "COMMENCE SESSION" : "AWAITING AUTHORIZATION"}
            </RetroButton>
          </div>
        </GlassCard>
      </div>
    </div>
  );
}
