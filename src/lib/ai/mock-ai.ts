import { GameState, Player } from "@/types/game";

export function getMockDelay(): number {
  return 500 + Math.random() * 1000;
}
