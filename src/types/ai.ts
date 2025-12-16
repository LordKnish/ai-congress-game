import { RoleName } from './roles';

// OpenRouter API types
export interface OpenRouterMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface OpenRouterRequest {
  model: string;
  messages: OpenRouterMessage[];
  temperature?: number;
  max_tokens?: number;
  top_p?: number;
  frequency_penalty?: number;
  presence_penalty?: number;
}

export interface OpenRouterChoice {
  index: number;
  message: {
    role: string;
    content: string;
  };
  finish_reason: string;
}

export interface OpenRouterUsage {
  prompt_tokens: number;
  completion_tokens: number;
  total_tokens: number;
  }

export interface OpenRouterResponse {
  id: string;
  object: string;
  created: number;
  model: string;
  choices: OpenRouterChoice[];
  usage: OpenRouterUsage;
}

// AI interaction logging
export interface AIInteraction {
  id: string;
  gameId: string;
  playerId: string;
  playerName: string;
  phase: string;
  role: RoleName;
  prompt: string;
  response: string;
  parsedResponse: unknown;
  modelId: string;
  tokensUsed: number;
  responseTimeMs: number;
  timestamp: Date;
  error?: string;
}

// Temperature settings per phase
export const PHASE_TEMPERATURES = {
  night: 0.3, // Decisive, logical choices (used for secret actions)
  discussion: 0.8, // Varied, creative dialogue
  voting: 0.4, // Reasoned but not robotic
} as const;
