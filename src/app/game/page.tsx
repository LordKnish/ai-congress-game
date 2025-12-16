"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useSettings } from "@/context/SettingsContext";
import { useGame } from "@/context/GameContext";
import { useTTS } from "@/context/TTSContext";
import { useSFX } from "@/context/SFXContext";
import { GameBoard } from "@/components/game/GameBoard";
import { DebugPanel } from "@/components/game/DebugPanel";
import { HumanInputModal } from "@/components/game/HumanInputModal";
import { GameLayout } from "@/components/layout/GameLayout";
import { runGame, GameOrchestrator } from "@/lib/game/orchestrator";
import { GameState } from "@/types/game";

export default function GamePage() {
  const router = useRouter();
  const [isRunning, setIsRunning] = useState(false);
  const [shouldRunGame, setShouldRunGame] = useState(true); // Start immediately if players exist

  const { state: settingsState } = useSettings();
  const { state: gameState, setPhase, addMessage, updateState, setWinner, updateTimer, requestHumanInput, checkHumanRequestToSpeak } = useGame();
  const { state: ttsState, waitForQueueEmpty } = useTTS();
  const {
    playGavel,
    playPolicyEnacted,
    playDiscussionStart,
    playVoteSound
  } = useSFX();

  const { settings, apiKey } = settingsState;

  // Use ref to track latest game state for the orchestrator
  const gameStateRef = useRef<GameState>(gameState);
  gameStateRef.current = gameState;

  // Use ref to track latest TTS state for the orchestrator
  const ttsStateRef = useRef(ttsState);
  ttsStateRef.current = ttsState;

  // Use ref to track latest waitForQueueEmpty function
  const waitForQueueEmptyRef = useRef(waitForQueueEmpty);
  waitForQueueEmptyRef.current = waitForQueueEmpty;

  // Store SFX functions in refs for use in orchestrator
  const playGavelRef = useRef(playGavel);
  playGavelRef.current = playGavel;
  const playPolicyEnactedRef = useRef(playPolicyEnacted);
  playPolicyEnactedRef.current = playPolicyEnacted;
  const playDiscussionStartRef = useRef(playDiscussionStart);
  playDiscussionStartRef.current = playDiscussionStart;
  const playVoteSoundRef = useRef(playVoteSound);
  playVoteSoundRef.current = playVoteSound;

  // Effect to run game after state is updated
  useEffect(() => {
    // If no players, redirect to setup
    if (gameState.players.length === 0) {
      router.push("/setup");
      return;
    }

    if (!shouldRunGame) return;
    
    setShouldRunGame(false);
    setIsRunning(true);
    
    const runGameAsync = async () => {
      // Create orchestrator callbacks
      const callbacks: GameOrchestrator = {
        onPhaseChange: (phase) => {
          setPhase(phase as any);
          // Play sounds based on phase changes
          if (phase === "election_voting") {
            playGavelRef.current();
          } else if (phase === "discussion" || phase === "introduction") {
            playDiscussionStartRef.current();
          }
        },
        onMessage: (playerId, playerName, content, type) => {
          addMessage({ playerId, playerName, content, type });
          // Play vote sounds when votes are cast
          if (type === "vote" && playerId !== "system") {
            const isYes = content.toLowerCase().includes("aye") || content.toLowerCase().includes("ja");
            playVoteSoundRef.current(playerId, isYes);
          }
          // Play policy enacted sound
          if (type === "system" && content.includes("Act is passed")) {
            playPolicyEnactedRef.current();
          }
        },
        onUpdateState: (updates) => {
          updateState(updates);
        },
        onGameEnd: (winner, winningPlayers) => {
          setWinner(winner as any, winningPlayers);
          setIsRunning(false);
        },
        onTimerUpdate: (time) => {
          updateTimer(time);
        },
        // Wait for TTS to finish speaking before proceeding to next prompt
        waitForTTS: settings.tts?.enabled ? async () => {
          await waitForQueueEmptyRef.current();
        } : undefined,
        requestHumanInput: async (request) => {
          return await requestHumanInput(request);
        },
        checkHumanRequestToSpeak: () => {
          return checkHumanRequestToSpeak();
        },
      };

      // Run the game with the current state (which now has players)
      try {
        console.log("Starting game with players:", gameState.players);
        await runGame(gameState, settings, callbacks, apiKey);
      } catch (error) {
        console.error("Game error:", error);
        setIsRunning(false);
      }
    };
    
    runGameAsync();
  }, [shouldRunGame, gameState, settings, apiKey, setPhase, addMessage, updateState, setWinner, updateTimer, router]);

  return (
    <GameLayout>
      <GameBoard />
      <DebugPanel />
      <HumanInputModal />
    </GameLayout>
  );
}
