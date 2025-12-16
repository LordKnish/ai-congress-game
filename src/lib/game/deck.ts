import { PolicyType } from '@/types/game';

export function createDeck(): PolicyType[] {
  const deck: PolicyType[] = [];
  for (let i = 0; i < 6; i++) deck.push('human');
  for (let i = 0; i < 11; i++) deck.push('ai');
  return shuffleDeck(deck);
}

export function shuffleDeck(deck: PolicyType[]): PolicyType[] {
  const newDeck = [...deck];
  for (let i = newDeck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [newDeck[i], newDeck[j]] = [newDeck[j], newDeck[i]];
  }
  return newDeck;
}

export function drawPolicies(deck: PolicyType[], count: number): { drawn: PolicyType[], remaining: PolicyType[] } {
  if (deck.length < count) {
    throw new Error('Not enough cards in deck');
  }
  const drawn = deck.slice(0, count);
  const remaining = deck.slice(count);
  return { drawn, remaining };
}
