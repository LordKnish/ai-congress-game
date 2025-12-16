"use client";

import { Suspense, useEffect, useCallback } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { useSettings } from "@/context/SettingsContext";
import { useGame } from "@/context/GameContext";
import { useSFX } from "@/context/SFXContext";
import { decodeSettingsFromUrl } from "@/lib/url-config";
import { GameSettings } from "@/types/settings";
import { SettingsView } from "@/components/game/SettingsView";
import { GameLayout } from "@/components/layout/GameLayout";

function SetupContent() {
  const { state: settingsState, dispatch: settingsDispatch, setApiKey, setPlayerCount, updatePlayer, setDiscussionTimer, saveToLocalStorage } = useSettings();
  const { startGame } = useGame();
  const { assignPlayerVoteSounds } = useSFX();
  
  const searchParams = useSearchParams();
  const router = useRouter();

  const { settings, apiKey } = settingsState;

  // Load settings from URL if present
  useEffect(() => {
    const configParam = searchParams.get('config');
    if (configParam) {
      const loadedSettings = decodeSettingsFromUrl(configParam);
      if (loadedSettings) {
        console.log("Loading settings from URL:", loadedSettings);
        settingsDispatch({ type: "LOAD_SETTINGS", payload: loadedSettings as GameSettings });
      }
    }
  }, [searchParams, settingsDispatch]);

  // Start the game
  const handleStartGame = useCallback(() => {
    // Assign unique vote sounds to each player
    const playerIds = settings.players.map(p => p.id);
    assignPlayerVoteSounds(playerIds);
    
    // Start the game (deals cards)
    startGame(settings);
    
    // Navigate to game page
    router.push("/game");
  }, [settings, startGame, assignPlayerVoteSounds, router]);

  // Calculate if settings are valid
  const allPlayersHaveModels = settings.players.every((p) => p.modelId && p.modelId.length > 0);
  const canStart = !!apiKey && allPlayersHaveModels;

  return (
    <SettingsView
      settings={settings}
      apiKey={apiKey}
      setApiKey={setApiKey}
      setPlayerCount={setPlayerCount}
      updatePlayer={updatePlayer}
      setDiscussionTimer={setDiscussionTimer}
      saveToLocalStorage={saveToLocalStorage}
      canStart={canStart}
      onStartGame={handleStartGame}
      settingsDispatch={settingsDispatch}
      allPlayersHaveModels={allPlayersHaveModels}
    />
  );
}

function SetupLoading() {
  return (
    <div className="flex items-center justify-center min-h-[400px]">
      <div className="text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-liberal mx-auto mb-4"></div>
        <p className="text-slate-400">Loading setup...</p>
      </div>
    </div>
  );
}

export default function SetupPage() {
  return (
    <GameLayout>
      <Suspense fallback={<SetupLoading />}>
        <SetupContent />
      </Suspense>
    </GameLayout>
  );
}
