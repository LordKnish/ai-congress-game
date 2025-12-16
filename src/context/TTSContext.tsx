
"use client";

import React, { createContext, useContext, useReducer, useEffect, useRef, ReactNode } from "react";
import { useSettings } from "./SettingsContext";
import { generateSpeech } from "@/lib/tts/elevenlabs";
import { audioCache } from "@/lib/tts/audioCache";
import { getVoiceForPlayer, FALLBACK_VOICE_ID } from "@/lib/tts/voiceMapping";
import { speakWeb, cancelWebSpeech, waitForVoices, isWebSpeechSupported } from "@/lib/tts/webSpeech";
import { RoleName } from "@/types/roles";

interface QueuedAudio {
  id: string;
  text: string;
  playerId: string;
  voiceId: string;
  status: "pending" | "generating" | "playing" | "done" | "error";
  buffer?: ArrayBuffer;
}

interface TTSState {
  isPlaying: boolean;
  currentPlayerId: string | null;
  queue: QueuedAudio[];
  error: string | null;
}

type TTSAction =
  | { type: "ENQUEUE"; payload: QueuedAudio }
  | { type: "START_GENERATING"; payload: { id: string } }
  | { type: "FINISH_GENERATING"; payload: { id: string; buffer: ArrayBuffer } }
  | { type: "START_PLAYING"; payload: { id: string } }
  | { type: "FINISH_PLAYING"; payload: { id: string } }
  | { type: "SET_ERROR"; payload: string }
  | { type: "CLEAR_QUEUE" }
  | { type: "SKIP_CURRENT" };

const initialState: TTSState = {
  isPlaying: false,
  currentPlayerId: null,
  queue: [],
  error: null,
};

function ttsReducer(state: TTSState, action: TTSAction): TTSState {
  switch (action.type) {
    case "ENQUEUE":
      return { ...state, queue: [...state.queue, action.payload] };

    case "START_GENERATING":
      return {
        ...state,
        queue: state.queue.map((item) =>
          item.id === action.payload.id ? { ...item, status: "generating" } : item
        ),
      };

    case "FINISH_GENERATING":
      return {
        ...state,
        queue: state.queue.map((item) =>
          item.id === action.payload.id ? { ...item, status: "pending", buffer: action.payload.buffer } : item
        ),
      };

    case "START_PLAYING":
      const playingItem = state.queue.find((item) => item.id === action.payload.id);
      return {
        ...state,
        isPlaying: true,
        currentPlayerId: playingItem ? playingItem.playerId : null,
        queue: state.queue.map((item) =>
          item.id === action.payload.id ? { ...item, status: "playing" } : item
        ),
      };

    case "FINISH_PLAYING":
      return {
        ...state,
        isPlaying: false,
        currentPlayerId: null,
        queue: state.queue.filter((item) => item.id !== action.payload.id),
      };

    case "SET_ERROR":
      return { ...state, error: action.payload };

    case "CLEAR_QUEUE":
      return { ...state, queue: [], isPlaying: false, currentPlayerId: null };

    case "SKIP_CURRENT":
      // Logic handled in effect, but state update clears current
      return { ...state, isPlaying: false, currentPlayerId: null }; // Queue cleanup happens in effect or next cycle

    default:
      return state;
  }
}

interface TTSContextType {
  state: TTSState;
  speak: (text: string, playerId: string, modelId: string, role: RoleName) => void;
  stop: () => void;
  skip: () => void;
  waitForQueueEmpty: () => Promise<void>;
}

const TTSContext = createContext<TTSContextType | undefined>(undefined);

export function TTSProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(ttsReducer, initialState);
  const { state: settingsState } = useSettings();
  const { tts } = settingsState.settings;
  
  // Use the dedicated TTS API key from root state
  const apiKey = settingsState.ttsApiKey;

  const audioContextRef = useRef<AudioContext | null>(null);
  const currentSourceRef = useRef<AudioBufferSourceNode | null>(null);
  const [webVoices, setWebVoices] = React.useState<SpeechSynthesisVoice[]>([]);
  
  // Track promises waiting for queue to empty
  const queueEmptyResolversRef = useRef<Array<() => void>>([]);

  // Initialize AudioContext and Web Speech Voices
  useEffect(() => {
    if (!audioContextRef.current) {
      audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    }

    // Load Web Speech voices
    const loadVoices = async () => {
      if (isWebSpeechSupported()) {
        const voices = await waitForVoices();
        setWebVoices(voices);
      }
    };

    loadVoices();

    return () => {
      if (audioContextRef.current) {
        audioContextRef.current.close();
      }
    };
  }, []);

  // Process Queue
  useEffect(() => {
    const processQueue = async () => {
      if (!tts.enabled) return;
      if (tts.provider === 'elevenlabs' && !apiKey) return;
      
      if (state.isPlaying) return;
      if (state.queue.length === 0) return;

      const nextItem = state.queue[0];

      // If already generating or playing, skip (should be handled by isPlaying check but double check status)
      if (nextItem.status === "generating" || nextItem.status === "playing") return;

      // Handle Web Speech API
      if (tts.provider === 'web-speech') {
        playWebAudio(nextItem, webVoices);
        return;
      }

      // Handle ElevenLabs
      // If buffer exists, play it
      if (nextItem.buffer) {
        playAudio(nextItem);
        return;
      }

      // Generate audio
      try {
        dispatch({ type: "START_GENERATING", payload: { id: nextItem.id } });
        
        // Check cache first
        let buffer = audioCache.get(nextItem.text, nextItem.voiceId);
        
        if (!buffer) {
          try {
            buffer = await generateSpeech(nextItem.text, nextItem.voiceId, apiKey);
          } catch (err) {
            console.warn(`Failed to generate speech with voice ${nextItem.voiceId}, trying fallback...`, err);
            // Try fallback voice
            if (nextItem.voiceId !== FALLBACK_VOICE_ID) {
              buffer = await generateSpeech(nextItem.text, FALLBACK_VOICE_ID, apiKey);
            } else {
              throw err;
            }
          }
          audioCache.set(nextItem.text, nextItem.voiceId, buffer);
        }

        dispatch({ type: "FINISH_GENERATING", payload: { id: nextItem.id, buffer } });
        // The effect will run again and pick up the buffer to play
      } catch (error) {
        console.error("TTS Generation Error:", error);
        dispatch({ type: "SET_ERROR", payload: "Failed to generate speech" });
        // Remove from queue to avoid stuck state
        dispatch({ type: "FINISH_PLAYING", payload: { id: nextItem.id } });
      }
    };

    processQueue();
  }, [state.queue, state.isPlaying, tts.enabled, tts.provider, apiKey, webVoices]);

  // Resolve queue empty promises when queue becomes empty
  useEffect(() => {
    if (state.queue.length === 0 && !state.isPlaying && queueEmptyResolversRef.current.length > 0) {
      // Resolve all waiting promises
      queueEmptyResolversRef.current.forEach(resolve => resolve());
      queueEmptyResolversRef.current = [];
    }
  }, [state.queue.length, state.isPlaying]);

  const playAudio = async (item: QueuedAudio) => {
    if (!audioContextRef.current || !item.buffer) return;

    try {
      dispatch({ type: "START_PLAYING", payload: { id: item.id } });

      const source = audioContextRef.current.createBufferSource();
      const audioBuffer = await audioContextRef.current.decodeAudioData(item.buffer.slice(0)); // Clone buffer because decode detaches it
      
      source.buffer = audioBuffer;
      
      // Apply volume and speed
      const gainNode = audioContextRef.current.createGain();
      gainNode.gain.value = tts.volume;
      source.playbackRate.value = tts.playbackRate;

      source.connect(gainNode);
      gainNode.connect(audioContextRef.current.destination);

      currentSourceRef.current = source;

      source.onended = () => {
        dispatch({ type: "FINISH_PLAYING", payload: { id: item.id } });
        currentSourceRef.current = null;
      };

      source.start();
    } catch (error) {
      console.error("Audio Playback Error:", error);
      dispatch({ type: "FINISH_PLAYING", payload: { id: item.id } });
    }
  };

  const playWebAudio = (item: QueuedAudio, voices: SpeechSynthesisVoice[]) => {
    dispatch({ type: "START_PLAYING", payload: { id: item.id } });

    // Simple voice selection strategy: hash playerId to select a voice index
    let voice: SpeechSynthesisVoice | undefined;
    if (voices.length > 0) {
      // Create a simple hash from playerId
      const hash = item.playerId.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
      const voiceIndex = hash % voices.length;
      voice = voices[voiceIndex];
    }

    const utterance = speakWeb(item.text, {
      voice,
      rate: tts.playbackRate,
      volume: tts.volume,
      onEnd: () => {
        dispatch({ type: "FINISH_PLAYING", payload: { id: item.id } });
      },
      onError: (errorMessage) => {
        console.warn("Web Speech Error:", errorMessage);
        dispatch({ type: "SET_ERROR", payload: errorMessage });
        dispatch({ type: "FINISH_PLAYING", payload: { id: item.id } });
      }
    });

    // If utterance is null, Web Speech is not supported
    if (!utterance) {
      dispatch({ type: "SET_ERROR", payload: "Web Speech API not supported" });
      dispatch({ type: "FINISH_PLAYING", payload: { id: item.id } });
    }
  };

  const speak = (text: string, playerId: string, modelId: string, role: RoleName) => {
    if (!tts.enabled) return;

    const voiceId = getVoiceForPlayer(
      playerId,
      role,
      tts.voiceOverrides
    );

    const newItem: QueuedAudio = {
      id: Math.random().toString(36).substring(7),
      text,
      playerId,
      voiceId,
      status: "pending",
    };

    dispatch({ type: "ENQUEUE", payload: newItem });
  };

  const stop = () => {
    if (currentSourceRef.current) {
      currentSourceRef.current.stop();
    }
    cancelWebSpeech();
    dispatch({ type: "CLEAR_QUEUE" });
  };

  const skip = () => {
    if (currentSourceRef.current) {
      currentSourceRef.current.stop();
    }
    cancelWebSpeech();
    // For Web Speech, cancel() stops immediately but doesn't fire onend for the current utterance in all browsers reliably,
    // or it might fire an error.
    // To be safe, we should manually trigger finish playing if we are using web speech.
    if (tts.provider === 'web-speech' && state.isPlaying) {
       // Find the currently playing item
       const playingItem = state.queue.find(item => item.status === 'playing');
       if (playingItem) {
         dispatch({ type: "FINISH_PLAYING", payload: { id: playingItem.id } });
       }
    }
  };

  const waitForQueueEmpty = (): Promise<void> => {
    // If queue is already empty and not playing, resolve immediately
    if (state.queue.length === 0 && !state.isPlaying) {
      return Promise.resolve();
    }
    
    // Otherwise, add a resolver to be called when queue empties
    return new Promise((resolve) => {
      queueEmptyResolversRef.current.push(resolve);
    });
  };

  return (
    <TTSContext.Provider value={{ state, speak, stop, skip, waitForQueueEmpty }}>
      {children}
    </TTSContext.Provider>
  );
}

export function useTTS() {
  const context = useContext(TTSContext);
  if (context === undefined) {
    throw new Error("useTTS must be used within a TTSProvider");
  }
  return context;
}
