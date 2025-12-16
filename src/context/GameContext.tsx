"use client";

import React, { createContext, useContext, useReducer, ReactNode } from "react";
import { v4 as uuidv4 } from "uuid";
import {
  GameState,
  GamePhase,
  Player,
  ChatMessage,
  createInitialGameState,
} from "@/types/game";
import { RoleName, Team } from "@/types/roles";
import { GameSettings } from "@/types/settings";
import { HumanInputRequest, HumanInputResponse } from "@/types/human-input";
import { assignRoles } from "@/lib/game/rules";
import { createDeck } from "@/lib/game/deck";

// Action types
type GameAction =
  | { type: "START_GAME"; payload: { settings: GameSettings } }
  | { type: "SET_PHASE"; payload: GamePhase }
  | { type: "ADD_MESSAGE"; payload: Omit<ChatMessage, "id" | "timestamp"> }
  | { type: "UPDATE_TIMER"; payload: number }
  | { type: "UPDATE_STATE"; payload: Partial<GameState> }
  | { type: "SET_WINNER"; payload: { winner: Team; winningPlayers: string[] } }
  | { type: "RESET_GAME" }
  | { type: "SET_PENDING_INPUT"; payload: HumanInputRequest }
  | { type: "CLEAR_PENDING_INPUT" };

// Initial state
const initialState: GameState = createInitialGameState(uuidv4());

// Reducer
function gameReducer(state: GameState, action: GameAction): GameState {
  switch (action.type) {
    case "START_GAME": {
      const { settings } = action.payload;
      const gameId = uuidv4();
      
      // Assign roles
      const assignedRoles = assignRoles(settings.playerCount);
      
      // Create players
      const players: Player[] = settings.players.map((config, index) => {
        const roleInfo = assignedRoles[index];
        
        // Initial knowledge
        const knowledge = {
          role: roleInfo.role,
          party: roleInfo.party,
          knownRogueAIs: [],
          investigatedPlayers: {}
        };
        
        return {
          id: `player_${index}`,
          name: config.name,
          modelId: config.modelId,
          role: roleInfo.role,
          party: roleInfo.party,
          isAlive: true,
          knowledge,
        };
      });
      
      // Update knowledge for AI Infiltrators/Operative
      const infiltrators = players.filter(p => p.role === 'ai_infiltrator');
      const operative = players.find(p => p.role === 'operative');
      
      if (settings.playerCount <= 6) {
        // Operative knows Infiltrator, Infiltrator knows Operative
        if (operative && infiltrators.length > 0) {
          const infiltrator = infiltrators[0];
          operative.knowledge.knownRogueAIs = [infiltrator.id];
          infiltrator.knowledge.knownSingularity = operative.id;
          infiltrator.knowledge.knownRogueAIs = [infiltrator.id]; // Knows self
        }
      } else {
        // Infiltrators know each other and Operative. Operative knows no one.
        const infiltratorIds = infiltrators.map(p => p.id);
        infiltrators.forEach(f => {
          f.knowledge.knownRogueAIs = infiltratorIds;
          if (operative) f.knowledge.knownSingularity = operative.id;
        });
      }
      
      // Create Deck
      const deck = createDeck();
      
      // Pick random first president nominee
      const firstNomineeIndex = Math.floor(Math.random() * players.length);

      return {
        ...createInitialGameState(gameId),
        phase: "setup",
        players,
        drawPile: deck,
        presidentNomineeId: players[firstNomineeIndex].id,
        discussionTimer: settings.discussionTimer,
      };
    }

    case "SET_PHASE":
      return { ...state, phase: action.payload };

    case "ADD_MESSAGE": {
      const message: ChatMessage = {
        id: uuidv4(),
        timestamp: new Date(),
        ...action.payload,
      };
      return { ...state, messages: [...state.messages, message] };
    }

    case "UPDATE_TIMER":
      return { ...state, discussionTimer: action.payload };

    case "UPDATE_STATE":
      return { ...state, ...action.payload };

    case "SET_WINNER":
      return {
        ...state,
        winner: action.payload.winner,
        winningPlayers: action.payload.winningPlayers,
        completedAt: new Date(),
        phase: 'game_over'
      };

    case "RESET_GAME":
      return createInitialGameState(uuidv4());

    case "SET_PENDING_INPUT":
      return { ...state, pendingInput: action.payload };

    case "CLEAR_PENDING_INPUT":
      return { ...state, pendingInput: null };

    default:
      return state;
  }
}

// Context
interface GameContextType {
  state: GameState;
  dispatch: React.Dispatch<GameAction>;
  startGame: (settings: GameSettings) => void;
  setPhase: (phase: GamePhase) => void;
  addMessage: (message: Omit<ChatMessage, "id" | "timestamp">) => void;
  updateState: (updates: Partial<GameState>) => void;
  setWinner: (winner: Team, winningPlayers: string[]) => void;
  resetGame: () => void;
  updateTimer: (time: number) => void;
  requestHumanInput: <T extends HumanInputResponse>(request: HumanInputRequest) => Promise<T>;
  resolveInput: (response: HumanInputResponse) => void;
  requestToSpeak: () => void;
  checkHumanRequestToSpeak: () => boolean;
}

const GameContext = createContext<GameContextType | undefined>(undefined);

// Provider
export function GameProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(gameReducer, initialState);
  const inputResolverRef = React.useRef<((response: any) => void) | null>(null);
  const humanWantsToSpeakRef = React.useRef(false);

  const startGame = (settings: GameSettings) => {
    dispatch({ type: "START_GAME", payload: { settings } });
  };

  const setPhase = (phase: GamePhase) => {
    dispatch({ type: "SET_PHASE", payload: phase });
  };

  const addMessage = (message: Omit<ChatMessage, "id" | "timestamp">) => {
    dispatch({ type: "ADD_MESSAGE", payload: message });
  };

  const updateState = (updates: Partial<GameState>) => {
    dispatch({ type: "UPDATE_STATE", payload: updates });
  };

  const setWinner = (winner: Team, winningPlayers: string[]) => {
    dispatch({ type: "SET_WINNER", payload: { winner, winningPlayers } });
  };

  const resetGame = () => {
    dispatch({ type: "RESET_GAME" });
  };

  const updateTimer = (time: number) => {
    dispatch({ type: "UPDATE_TIMER", payload: time });
  };

  const requestHumanInput = <T extends HumanInputResponse>(request: HumanInputRequest): Promise<T> => {
    return new Promise((resolve) => {
      inputResolverRef.current = resolve;
      dispatch({ type: "SET_PENDING_INPUT", payload: request });
    });
  };

  const resolveInput = (response: HumanInputResponse) => {
    if (inputResolverRef.current) {
      inputResolverRef.current(response);
      inputResolverRef.current = null;
      dispatch({ type: "CLEAR_PENDING_INPUT" });
    }
  };

  const requestToSpeak = () => {
    humanWantsToSpeakRef.current = true;
  };

  const checkHumanRequestToSpeak = () => {
    const wants = humanWantsToSpeakRef.current;
    if (wants) {
      humanWantsToSpeakRef.current = false;
    }
    return wants;
  };

  return (
    <GameContext.Provider
      value={{
        state,
        dispatch,
        startGame,
        setPhase,
        addMessage,
        updateState,
        setWinner,
        resetGame,
        updateTimer,
        requestHumanInput,
        resolveInput,
        requestToSpeak,
        checkHumanRequestToSpeak,
      }}
    >
      {children}
    </GameContext.Provider>
  );
}

// Hook
export function useGame() {
  const context = useContext(GameContext);
  if (context === undefined) {
    throw new Error("useGame must be used within a GameProvider");
  }
  return context;
}
