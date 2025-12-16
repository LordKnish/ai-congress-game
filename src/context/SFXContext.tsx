"use client";

import React, { createContext, useContext, useRef, useEffect, useState, useCallback, ReactNode } from "react";

// Sound effect file paths
export const SFX_FILES = {
  // Yes sounds for voting
  yes: [
    '/Sfx/086386_approving-hmwav-40089.mp3',
    '/Sfx/ahaa-36262.mp3',
    '/Sfx/amused-agreement-38688.mp3',
    '/Sfx/girl-yes-150853.mp3',
  ],
  // No sounds for voting
  no: [
    '/Sfx/hmmmm-male-84479.mp3',
    '/Sfx/no-84725.mp3',
    '/Sfx/no-with-attitude-1-83642.mp3',
    '/Sfx/no-with-attitude-2-83644.mp3',
    '/Sfx/quotnoquot-male-voice-sfx-423290.mp3',
  ],
  // Game event sounds
  gavel: '/Sfx/gavel-of-justice-124029.mp3',
  policyEnacted: '/Sfx/papers-falling-87437.mp3',
  discussionStart: '/Sfx/new-information-153314.mp3',
  backgroundMusic: '/Sfx/drone-rythmic-chaos-167476.mp3',
} as const;

// Player vote sound assignment
export interface PlayerVoteSounds {
  [playerId: string]: {
    yesSound: string;
    noSound: string;
  };
}

interface SFXState {
  enabled: boolean;
  volume: number;
  backgroundMusicPlaying: boolean;
  playerVoteSounds: PlayerVoteSounds;
}

interface SFXContextType {
  state: SFXState;
  setEnabled: (enabled: boolean) => void;
  setVolume: (volume: number) => void;
  playSound: (soundPath: string, volumeOverride?: number) => void;
  playVoteSound: (playerId: string, isYes: boolean) => void;
  playGavel: () => void;
  playPolicyEnacted: () => void;
  playDiscussionStart: () => void;
  startBackgroundMusic: () => void;
  stopBackgroundMusic: () => void;
  assignPlayerVoteSounds: (playerIds: string[]) => void;
}

const SFXContext = createContext<SFXContextType | undefined>(undefined);

// Fisher-Yates shuffle
function shuffleArray<T>(array: readonly T[]): T[] {
  const shuffled = [...array] as T[];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

export function SFXProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<SFXState>({
    enabled: true,
    volume: 0.7,
    backgroundMusicPlaying: false,
    playerVoteSounds: {},
  });

  const backgroundMusicRef = useRef<HTMLAudioElement | null>(null);
  const audioCache = useRef<Map<string, HTMLAudioElement>>(new Map());

  // Load settings from localStorage on mount
  useEffect(() => {
    try {
      const savedEnabled = localStorage.getItem("sfx_enabled");
      const savedVolume = localStorage.getItem("sfx_volume");
      
      if (savedEnabled !== null) {
        setState(prev => ({ ...prev, enabled: savedEnabled === "true" }));
      }
      if (savedVolume !== null) {
        setState(prev => ({ ...prev, volume: parseFloat(savedVolume) }));
      }
    } catch (error) {
      console.error("Failed to load SFX settings:", error);
    }
  }, []);

  // Save settings to localStorage when they change
  useEffect(() => {
    try {
      localStorage.setItem("sfx_enabled", String(state.enabled));
      localStorage.setItem("sfx_volume", String(state.volume));
    } catch (error) {
      console.error("Failed to save SFX settings:", error);
    }
  }, [state.enabled, state.volume]);

  // Preload audio files
  useEffect(() => {
    const preloadAudio = (path: string) => {
      if (!audioCache.current.has(path)) {
        const audio = new Audio(path);
        audio.preload = "auto";
        audioCache.current.set(path, audio);
      }
    };

    // Preload all sound effects
    SFX_FILES.yes.forEach(preloadAudio);
    SFX_FILES.no.forEach(preloadAudio);
    preloadAudio(SFX_FILES.gavel);
    preloadAudio(SFX_FILES.policyEnacted);
    preloadAudio(SFX_FILES.discussionStart);
    preloadAudio(SFX_FILES.backgroundMusic);
  }, []);

  // Handle background music state changes
  useEffect(() => {
    if (!state.enabled && backgroundMusicRef.current) {
      backgroundMusicRef.current.pause();
      setState(prev => ({ ...prev, backgroundMusicPlaying: false }));
    }
  }, [state.enabled]);

  const setEnabled = useCallback((enabled: boolean) => {
    setState(prev => ({ ...prev, enabled }));
  }, []);

  const setVolume = useCallback((volume: number) => {
    setState(prev => ({ ...prev, volume }));
    // Update background music volume if playing
    if (backgroundMusicRef.current) {
      backgroundMusicRef.current.volume = volume * 0.15; // Background music is quieter
    }
  }, []);

  const playSound = useCallback((soundPath: string, volumeOverride?: number) => {
    if (!state.enabled) return;

    try {
      // Create a new audio instance for each play to allow overlapping sounds
      const audio = new Audio(soundPath);
      audio.volume = volumeOverride ?? state.volume;
      audio.play().catch(err => {
        console.warn("Failed to play sound:", err);
      });
    } catch (error) {
      console.error("Error playing sound:", error);
    }
  }, [state.enabled, state.volume]);

  const playVoteSound = useCallback((playerId: string, isYes: boolean) => {
    if (!state.enabled) return;

    const playerSounds = state.playerVoteSounds[playerId];
    if (playerSounds) {
      const soundPath = isYes ? playerSounds.yesSound : playerSounds.noSound;
      playSound(soundPath);
    }
  }, [state.enabled, state.playerVoteSounds, playSound]);

  const playGavel = useCallback(() => {
    playSound(SFX_FILES.gavel);
  }, [playSound]);

  const playPolicyEnacted = useCallback(() => {
    playSound(SFX_FILES.policyEnacted);
  }, [playSound]);

  const playDiscussionStart = useCallback(() => {
    playSound(SFX_FILES.discussionStart);
  }, [playSound]);

  const startBackgroundMusic = useCallback(() => {
    if (!state.enabled) return;

    try {
      if (!backgroundMusicRef.current) {
        backgroundMusicRef.current = new Audio(SFX_FILES.backgroundMusic);
        backgroundMusicRef.current.loop = true;
      }
      
      backgroundMusicRef.current.volume = state.volume * 0.15; // Very quiet
      backgroundMusicRef.current.play().catch(err => {
        console.warn("Failed to play background music:", err);
      });
      
      setState(prev => ({ ...prev, backgroundMusicPlaying: true }));
    } catch (error) {
      console.error("Error starting background music:", error);
    }
  }, [state.enabled, state.volume]);

  const stopBackgroundMusic = useCallback(() => {
    if (backgroundMusicRef.current) {
      backgroundMusicRef.current.pause();
      backgroundMusicRef.current.currentTime = 0;
      setState(prev => ({ ...prev, backgroundMusicPlaying: false }));
    }
  }, []);

  const assignPlayerVoteSounds = useCallback((playerIds: string[]) => {
    // Shuffle the available sounds
    const shuffledYesSounds = shuffleArray(SFX_FILES.yes);
    const shuffledNoSounds = shuffleArray(SFX_FILES.no);

    const newPlayerVoteSounds: PlayerVoteSounds = {};

    playerIds.forEach((playerId, index) => {
      // Assign sounds cyclically if there are more players than sounds
      newPlayerVoteSounds[playerId] = {
        yesSound: shuffledYesSounds[index % shuffledYesSounds.length],
        noSound: shuffledNoSounds[index % shuffledNoSounds.length],
      };
    });

    setState(prev => ({ ...prev, playerVoteSounds: newPlayerVoteSounds }));
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (backgroundMusicRef.current) {
        backgroundMusicRef.current.pause();
        backgroundMusicRef.current = null;
      }
    };
  }, []);

  return (
    <SFXContext.Provider
      value={{
        state,
        setEnabled,
        setVolume,
        playSound,
        playVoteSound,
        playGavel,
        playPolicyEnacted,
        playDiscussionStart,
        startBackgroundMusic,
        stopBackgroundMusic,
        assignPlayerVoteSounds,
      }}
    >
      {children}
    </SFXContext.Provider>
  );
}

export function useSFX() {
  const context = useContext(SFXContext);
  if (context === undefined) {
    throw new Error("useSFX must be used within a SFXProvider");
  }
  return context;
}
