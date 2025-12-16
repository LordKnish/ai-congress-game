import { RoleName } from "@/types/roles";

// Map roles to specific ElevenLabs voice IDs
// Using standard pre-made voices to avoid custom voice limits
export const ROLE_VOICE_MAPPING: Record<RoleName, string> = {
  human: "onwK4e9ZLuTAKqWW03F9", // Daniel (Male)
  ai_infiltrator: "2gPFXx8pN3Avh27Dw5Ma", // Nicole (Female)
  operative: "D38z5RcWu1voky8WS1ja", // Fin (Male)
};

// Fallback voices for when role mapping isn't enough or for variety
export const FALLBACK_VOICES = [
  "onwK4e9ZLuTAKqWW03F9", // Daniel
  "2gPFXx8pN3Avh27Dw5Ma", // Nicole
  "D38z5RcWu1voky8WS1ja", // Fin
];

export const FALLBACK_VOICE_ID = FALLBACK_VOICES[0];

export function getVoiceForPlayer(playerId: string, role: RoleName, overrides: Record<string, string> = {}): string {
  // Check for override first
  if (overrides[playerId]) {
    return overrides[playerId];
  }

  // Check for role mapping
  if (ROLE_VOICE_MAPPING[role]) {
    return ROLE_VOICE_MAPPING[role];
  }

  // Use a consistent fallback based on player ID hash
  const hash = playerId.split("").reduce((acc, char) => acc + char.charCodeAt(0), 0);
  return FALLBACK_VOICES[hash % FALLBACK_VOICES.length];
}
