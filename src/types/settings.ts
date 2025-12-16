import { RoleName } from './roles';
import { HUMAN_PLAYER_MODEL_ID } from './human-input';

export type { RoleName };
export { HUMAN_PLAYER_MODEL_ID };

export interface PlayerConfig {
  id: string;
  name: string;
  modelId: string;
}

export interface PhaseDurations {
  night: number; // ms per night action
  discussion: number; // ms per statement
  voting: number; // ms for vote reveal
}

export interface TTSSettings {
  enabled: boolean;
  provider: 'elevenlabs' | 'web-speech';
  volume: number; // 0-1
  playbackRate: number; // 0.75, 1, 1.25, 1.5
  voiceMode: 'model' | 'role' | 'random';
  voiceOverrides: Record<string, string>; // playerId -> voiceId overrides
}

export interface GameSettings {
  playerCount: number;
  players: PlayerConfig[];
  discussionTimer: number; // seconds
  useMockAI: boolean; // Dev mode: use mock responses
  phaseDurations: PhaseDurations;
  aiRequestDelay: number; // ms between API calls (rate limiting)
  tts: TTSSettings;
}

// Model presets removed - users must select from the OpenRouter API list
export interface ModelPreset {
  id: string;
  name: string;
  provider: string;
}

export const MODEL_PRESETS: ModelPreset[] = [];

// Common real names
const COMMON_NAMES = [
  'Jeff', 'Bob', 'Mike', 'Dave', 'Steve', 'Tom', 'John', 'Chris', 'Dan', 'Matt',
  'Alex', 'Sam', 'Jake', 'Ryan', 'Nick', 'Ben', 'Joe', 'Mark', 'Paul', 'Kevin',
  'Brian', 'Eric', 'Adam', 'Jason', 'Tyler', 'Josh', 'Andrew', 'Scott', 'Greg', 'Tim',
  'Sarah', 'Emily', 'Lisa', 'Amy', 'Kate', 'Jen', 'Rachel', 'Laura', 'Anna', 'Emma',
  'Megan', 'Ashley', 'Nicole', 'Jessica', 'Amanda', 'Heather', 'Stephanie', 'Michelle', 'Kelly', 'Kim',
  'Tina', 'Linda', 'Susan', 'Karen', 'Nancy', 'Betty', 'Carol', 'Sandra', 'Diana', 'Maria'
];

function generateRandomName(usedNames: Set<string>): string {
  const availableNames = COMMON_NAMES.filter(name => !usedNames.has(name));
  if (availableNames.length > 0) {
    return availableNames[Math.floor(Math.random() * availableNames.length)];
  }
  return `Player ${usedNames.size + 1}`;
}

export function generateRandomNames(count: number): string[] {
  const usedNames = new Set<string>();
  const names: string[] = [];
  for (let i = 0; i < count; i++) {
    const name = generateRandomName(usedNames);
    usedNames.add(name);
    names.push(name);
  }
  return names;
}

export const DEFAULT_PLAYER_NAMES = generateRandomNames(10);

export const DEFAULT_SETTINGS: GameSettings = {
  playerCount: 5,
  players: DEFAULT_PLAYER_NAMES.slice(0, 5).map((name, index) => ({
    id: `player_${index}`,
    name,
    modelId: '',
  })),
  discussionTimer: 120,
  useMockAI: false,
  phaseDurations: {
    night: 1500,
    discussion: 2000,
    voting: 500,
  },
  aiRequestDelay: 300,
  tts: {
    enabled: false,
    provider: 'web-speech',
    volume: 1.0,
    playbackRate: 1.0,
    voiceMode: 'model',
    voiceOverrides: {},
  },
};

export function validateSettings(settings: GameSettings): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  if (settings.playerCount < 5 || settings.playerCount > 10) {
    errors.push('Player count must be between 5 and 10');
  }

  if (settings.players.length !== settings.playerCount) {
    errors.push(`Expected ${settings.playerCount} players, got ${settings.players.length}`);
  }

  if (settings.discussionTimer < 30 || settings.discussionTimer > 600) {
    errors.push('Discussion timer must be between 30 and 600 seconds');
  }

  if (settings.aiRequestDelay < 100 || settings.aiRequestDelay > 5000) {
    errors.push('AI request delay must be between 100ms and 5000ms');
  }

  const names = settings.players.map((p) => p.name);
  const uniqueNames = new Set(names);
  if (uniqueNames.size !== names.length) {
    errors.push('Player names must be unique');
  }

  const playersWithoutModel = settings.players.filter((p) => !p.modelId);
  if (playersWithoutModel.length > 0) {
    errors.push('All players must have a model selected');
  }

  // Check if there's more than one human player (for now, limit to 1)
  const humanPlayers = settings.players.filter(p => p.modelId === HUMAN_PLAYER_MODEL_ID);
  if (humanPlayers.length > 1) {
    errors.push('Only one human player is supported at this time');
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

export function generateDefaultPlayers(count: number): PlayerConfig[] {
  const names = generateRandomNames(count);
  return Array.from({ length: count }, (_, index) => ({
    id: `player_${index}`,
    name: names[index],
    modelId: '',
  }));
}
