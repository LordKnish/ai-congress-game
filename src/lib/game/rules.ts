import { GameState, Player, PolicyType } from '@/types/game';
import { RoleName, PartyMembership, Team } from '@/types/roles';

export function assignRoles(playerCount: number): { role: RoleName; party: PartyMembership }[] {
  let roles: { role: RoleName; party: PartyMembership }[] = [];
  
  // Always 1 Operative
  roles.push({ role: 'operative', party: 'ai' });
  
  let aiCount = 0;
  if (playerCount === 5 || playerCount === 6) aiCount = 1;
  else if (playerCount === 7 || playerCount === 8) aiCount = 2;
  else if (playerCount === 9 || playerCount === 10) aiCount = 3;
  
  for (let i = 0; i < aiCount; i++) {
    roles.push({ role: 'ai_infiltrator', party: 'ai' });
  }
  
  const humanCount = playerCount - 1 - aiCount;
  for (let i = 0; i < humanCount; i++) {
    roles.push({ role: 'human', party: 'human' });
  }
  
  // Shuffle
  for (let i = roles.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [roles[i], roles[j]] = [roles[j], roles[i]];
  }
  
  return roles;
}

export function isEligibleChancellor(state: GameState, playerId: string): boolean {
  if (state.lastChancellorId === playerId) return false;
  if (state.players.length > 5 && state.lastPresidentId === playerId) return false;
  if (state.rejectedChancellorNomineeIds && state.rejectedChancellorNomineeIds.includes(playerId)) return false;
  return true;
}

export function getExecutiveAction(playerCount: number, fascistPolicies: number): 'investigate' | 'special_election' | 'policy_peek' | 'execution' | null {
  if (playerCount <= 6) {
    if (fascistPolicies === 3) return 'policy_peek';
    if (fascistPolicies === 4) return 'execution';
    if (fascistPolicies === 5) return 'execution';
  } else { // 7-10 players
    if (fascistPolicies === 1) return 'investigate';
    if (fascistPolicies === 2) return 'investigate';
    if (fascistPolicies === 3) return 'special_election';
    if (fascistPolicies === 4) return 'execution';
    if (fascistPolicies === 5) return 'execution';
  }
  return null;
}

export function checkWinCondition(state: GameState): { winner: Team | null; reason?: string } {
  if (state.liberalPolicies >= 5) {
    return { winner: 'human', reason: '5 Human Rights Acts Passed' };
  }
  if (state.fascistPolicies >= 6) {
    return { winner: 'ai', reason: '6 AI Advancement Acts Passed' };
  }
  
  // Operative elected Majority Leader after 3 AI policies
  if (state.fascistPolicies >= 3 && state.chancellorId) {
    const chancellor = state.players.find(p => p.id === state.chancellorId);
    if (chancellor?.role === 'operative') {
      return { winner: 'ai', reason: 'The Operative Elected Majority Leader' };
    }
  }
  
  // Operative expelled (assassinated)
  const operative = state.players.find(p => p.role === 'operative');
  if (operative && !operative.isAlive) {
    return { winner: 'human', reason: 'The Operative Expelled' };
  }
  
  return { winner: null };
}
