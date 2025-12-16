"use client";

import React, { createContext, useContext, useReducer, useEffect, ReactNode } from "react";
import {
  GameSettings,
  PlayerConfig,
  TTSSettings,
  DEFAULT_SETTINGS,
  generateDefaultPlayers,
  validateSettings,
  generateRandomNames,
} from "@/types/settings";

// Action types
export type SettingsAction =
  | { type: "SET_API_KEY"; payload: string }
  | { type: "SET_TTS_API_KEY"; payload: string }
  | { type: "UPDATE_TTS_SETTINGS"; payload: Partial<TTSSettings> }
  | { type: "SET_PLAYER_COUNT"; payload: number }
  | { type: "UPDATE_PLAYER"; payload: { index: number; config: Partial<PlayerConfig> } }
  | { type: "SET_DISCUSSION_TIMER"; payload: number }
  | { type: "SET_USE_MOCK_AI"; payload: boolean }
  | { type: "SET_AI_REQUEST_DELAY"; payload: number }
  | { type: "LOAD_SETTINGS"; payload: GameSettings }
  | { type: "RESET_SETTINGS" };

// State interface
interface SettingsState {
  settings: GameSettings;
  apiKey: string;
  ttsApiKey: string;
  isValid: boolean;
  validationErrors: string[];
}

// Initial state
const initialState: SettingsState = {
  settings: DEFAULT_SETTINGS,
  apiKey: "",
  ttsApiKey: "",
  isValid: false,
  validationErrors: [],
};

// Reducer
function settingsReducer(state: SettingsState, action: SettingsAction): SettingsState {
  let newSettings: GameSettings;

  switch (action.type) {
    case "SET_API_KEY":
      return { ...state, apiKey: action.payload };

    case "SET_TTS_API_KEY":
      return { ...state, ttsApiKey: action.payload };

    case "UPDATE_TTS_SETTINGS":
      newSettings = {
        ...state.settings,
        tts: {
          ...state.settings.tts,
          ...action.payload,
        },
      };
      break;

    case "SET_PLAYER_COUNT":
      const newPlayerCount = action.payload;
      const newPlayers = generateDefaultPlayers(newPlayerCount);
      // Keep existing player configs where possible
      for (let i = 0; i < Math.min(state.settings.players.length, newPlayerCount); i++) {
        newPlayers[i] = { ...state.settings.players[i], id: `player_${i}` };
      }
      
      // Auto-set discussion timer: 30 seconds per player
      const newDiscussionTimer = newPlayerCount * 30;

      newSettings = {
        ...state.settings,
        playerCount: newPlayerCount,
        players: newPlayers,
        discussionTimer: newDiscussionTimer,
      };
      break;

    case "UPDATE_PLAYER":
      const updatedPlayers = [...state.settings.players];
      updatedPlayers[action.payload.index] = {
        ...updatedPlayers[action.payload.index],
        ...action.payload.config,
      };
      newSettings = { ...state.settings, players: updatedPlayers };
      break;

    case "SET_DISCUSSION_TIMER":
      newSettings = { ...state.settings, discussionTimer: action.payload };
      break;

    case "SET_USE_MOCK_AI":
      newSettings = { ...state.settings, useMockAI: action.payload };
      break;

    case "SET_AI_REQUEST_DELAY":
      newSettings = { ...state.settings, aiRequestDelay: action.payload };
      break;

    case "LOAD_SETTINGS":
      newSettings = action.payload;
      break;

    case "RESET_SETTINGS":
      newSettings = DEFAULT_SETTINGS;
      break;

    default:
      return state;
  }

  // Validate new settings
  const validation = validateSettings(newSettings);
  return {
    ...state,
    settings: newSettings,
    isValid: validation.valid,
    validationErrors: validation.errors,
  };
}

// Context
interface SettingsContextType {
  state: SettingsState;
  dispatch: React.Dispatch<SettingsAction>;
  // Convenience methods
  setApiKey: (key: string) => void;
  setTtsApiKey: (key: string) => void;
  updateTtsSettings: (settings: Partial<TTSSettings>) => void;
  setPlayerCount: (count: number) => void;
  updatePlayer: (index: number, config: Partial<PlayerConfig>) => void;
  setDiscussionTimer: (seconds: number) => void;
  setUseMockAI: (useMock: boolean) => void;
  saveToLocalStorage: () => void;
  loadFromLocalStorage: () => void;
}

const SettingsContext = createContext<SettingsContextType | undefined>(undefined);

// Provider
export function SettingsProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(settingsReducer, initialState);

  // Load settings from localStorage on mount
  useEffect(() => {
    loadFromLocalStorage();
  }, []);

  // Auto-save settings when they change
  useEffect(() => {
    // Skip initial render (empty settings)
    if (state.settings === DEFAULT_SETTINGS && !state.apiKey && !state.ttsApiKey) return;

    try {
      localStorage.setItem("sh_settings", JSON.stringify(state.settings));
      if (state.apiKey) {
        localStorage.setItem("openrouter_api_key", state.apiKey);
      }
      if (state.ttsApiKey) {
        localStorage.setItem("elevenlabs_api_key", state.ttsApiKey);
      }
    } catch (error) {
      console.error("Failed to save settings to localStorage:", error);
    }
  }, [state.settings, state.apiKey, state.ttsApiKey]);

  // Convenience methods
  const setApiKey = (key: string) => {
    dispatch({ type: "SET_API_KEY", payload: key });
  };

  const setTtsApiKey = (key: string) => {
    dispatch({ type: "SET_TTS_API_KEY", payload: key });
  };

  const updateTtsSettings = (settings: Partial<TTSSettings>) => {
    dispatch({ type: "UPDATE_TTS_SETTINGS", payload: settings });
  };

  const setPlayerCount = (count: number) => {
    dispatch({ type: "SET_PLAYER_COUNT", payload: count });
  };

  const updatePlayer = (index: number, config: Partial<PlayerConfig>) => {
    dispatch({ type: "UPDATE_PLAYER", payload: { index, config } });
  };

  const setDiscussionTimer = (seconds: number) => {
    dispatch({ type: "SET_DISCUSSION_TIMER", payload: seconds });
  };

  const setUseMockAI = (useMock: boolean) => {
    dispatch({ type: "SET_USE_MOCK_AI", payload: useMock });
  };

  const saveToLocalStorage = () => {
    try {
      localStorage.setItem("sh_settings", JSON.stringify(state.settings));
      if (state.apiKey) {
        localStorage.setItem("openrouter_api_key", state.apiKey);
      }
      if (state.ttsApiKey) {
        localStorage.setItem("elevenlabs_api_key", state.ttsApiKey);
      }
    } catch (error) {
      console.error("Failed to save settings to localStorage:", error);
    }
  };

  const loadFromLocalStorage = () => {
    try {
      const savedSettings = localStorage.getItem("sh_settings");
      const savedApiKey = localStorage.getItem("openrouter_api_key");
      const savedTtsApiKey = localStorage.getItem("elevenlabs_api_key");

      if (savedSettings) {
        const parsed = JSON.parse(savedSettings) as GameSettings;
        
        // Preserve saved names - only generate new names if a player doesn't have one
        const updatedPlayers = parsed.players.map((player, index) => ({
          ...player,
          name: player.name || `Player ${index + 1}`,
          modelId: player.modelId || '',
        }));
        
        if (!parsed.tts) {
          parsed.tts = DEFAULT_SETTINGS.tts;
        } else if (!parsed.tts.provider) {
          // Migration: Add provider if missing
          parsed.tts.provider = 'web-speech';
        }
        
        dispatch({ type: "LOAD_SETTINGS", payload: { ...parsed, players: updatedPlayers } });
      }

      if (savedApiKey) {
        dispatch({ type: "SET_API_KEY", payload: savedApiKey });
      }

      if (savedTtsApiKey) {
        dispatch({ type: "SET_TTS_API_KEY", payload: savedTtsApiKey });
      }
    } catch (error) {
      console.error("Failed to load settings from localStorage:", error);
    }
  };

  return (
    <SettingsContext.Provider
      value={{
        state,
        dispatch,
        setApiKey,
        setTtsApiKey,
        updateTtsSettings,
        setPlayerCount,
        updatePlayer,
        setDiscussionTimer,
        setUseMockAI,
        saveToLocalStorage,
        loadFromLocalStorage,
      }}
    >
      {children}
    </SettingsContext.Provider>
  );
}

// Hook
export function useSettings() {
  const context = useContext(SettingsContext);
  if (context === undefined) {
    throw new Error("useSettings must be used within a SettingsProvider");
  }
  return context;
}
