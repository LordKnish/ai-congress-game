import { GameSettings, PlayerConfig, DEFAULT_SETTINGS } from "@/types/settings";

interface CompactConfig {
  p: number; // playerCount
  m: string[]; // modelIds
  n?: string[]; // names (optional)
  t?: number; // discussionTimer
}

export function encodeSettingsToUrl(settings: GameSettings): string {
  const config: CompactConfig = {
    p: settings.playerCount,
    m: settings.players.map(p => p.modelId),
    n: settings.players.map(p => p.name),
    t: settings.discussionTimer
  };
  
  const json = JSON.stringify(config);
  // Use unicode-safe base64 encoding
  return btoa(unescape(encodeURIComponent(json)));
}

export function decodeSettingsFromUrl(encoded: string): GameSettings | null {
  try {
    // Use unicode-safe base64 decoding
    const json = decodeURIComponent(escape(atob(encoded)));
    const config: CompactConfig = JSON.parse(json);
    
    // Validate basic structure
    if (!config.p || !config.m) {
      return null;
    }

    // Reconstruct Players
    const players: PlayerConfig[] = config.m.map((modelId, index) => ({
      id: `player_${index}`,
      name: config.n?.[index] || `Player ${index + 1}`,
      modelId
    }));

    // Ensure we have the correct number of players based on playerCount
    if (players.length !== config.p) {
      console.warn("Mismatch between player count and player data in URL config");
    }

    return {
      ...DEFAULT_SETTINGS,
      playerCount: config.p,
      players: players,
      discussionTimer: config.t || DEFAULT_SETTINGS.discussionTimer,
    };
  } catch (e) {
    console.error("Failed to decode settings from URL", e);
    return null;
  }
}
