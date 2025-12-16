import { RoleName, Team, PartyMembership } from './roles';
import { HumanInputRequest } from './human-input';

export type GamePhase =
  | 'setup'
  | 'introduction'
  | 'election_nomination'
  | 'election_voting'
  | 'legislative_president'
  | 'legislative_chancellor'
  | 'executive_action'
  | 'game_over';

export type PolicyType = 'human' | 'ai';

export type ExecutiveActionType = 'investigate' | 'special_election' | 'policy_peek' | 'execution' | null;

export interface PlayerKnowledge {
  role: RoleName;
  party: PartyMembership;
  knownRogueAIs: string[]; // IDs of known Rogue AIs (for Rogue AIs/Singularity in 5-6p)
  knownSingularity?: string; // ID of Singularity (for Rogue AIs)
  investigatedPlayers: Record<string, PartyMembership>; // Result of investigations
  policyPeekResult?: PolicyType[]; // What the SysAdmin saw during policy peek (top 3 cards)
}

export interface Player {
  id: string;
  name: string;
  modelId: string;
  role: RoleName;
  party: PartyMembership;
  isAlive: boolean;
  knowledge: PlayerKnowledge;
}

export interface ChatMessage {
  id: string;
  playerId: string;
  playerName: string;
  content: string;
  timestamp: Date;
  type: 'statement' | 'vote' | 'system';
}

export interface RoundHistory {
  roundNumber: number;
  presidentName: string;
  presidentId: string;
  chancellorName: string | null;
  chancellorId: string | null;
  votes: Record<string, boolean>; // playerId -> vote (true = Ja, false = Nein)
  voteResult: 'passed' | 'failed';
  policyEnacted: PolicyType | null; // null if vote failed
  executiveAction: ExecutiveActionType;
  executiveActionTarget?: string; // Name of player targeted by executive action
  executiveActionResult?: string; // Result of investigation (party membership), policy peek cards, etc.
  singularityDeleted?: boolean; // For execution - did we delete the Singularity?
  // Legislative session details (for post-policy discussions)
  presidentDrew?: PolicyType[]; // The 3 cards the President drew
  presidentPassed?: PolicyType[]; // The 2 cards passed to Chancellor
  chancellorReceived?: PolicyType[]; // The 2 cards the Chancellor received (same as presidentPassed)
}

export interface GameState {
  id: string;
  phase: GamePhase;
  players: Player[];
  
  // Game Board State
  liberalPolicies: number;
  fascistPolicies: number;
  electionTracker: number;
  
  // Deck State
  drawPile: PolicyType[];
  discardPile: PolicyType[];
  
  // Election State
  presidentId: string | null; // Current President
  chancellorId: string | null; // Current Chancellor
  presidentNomineeId: string | null; // Nominated President (usually next in rotation)
  chancellorNomineeId: string | null; // Nominated Chancellor
  lastPresidentId: string | null; // For term limits
  lastChancellorId: string | null; // For term limits
  rejectedChancellorNomineeIds: string[]; // Track rejected nominees during gridlock
  
  // Legislative State
  presidentHand: PolicyType[]; // 3 cards
  chancellorHand: PolicyType[]; // 2 cards
  vetoRequested: boolean;
  
  // Executive Action State
  executiveAction: ExecutiveActionType;
  specialElectionPresidentId: string | null; // For special election - the chosen next president
  previouslyInvestigated: string[]; // IDs of players who have already been investigated (can't investigate same player twice)
  
  // Voting State
  votes: Record<string, boolean>; // true = Ja, false = Nein
  
  // Round History
  roundHistory: RoundHistory[];
  
  // Meta
  discussionTimer: number;
  messages: ChatMessage[];
  winner: Team | null;
  winningPlayers: string[];
  createdAt: Date;
  completedAt: Date | null;
  
  // Human Interaction
  pendingInput: HumanInputRequest | null;
  
  // Player Introductions
  introductions: Record<string, string>; // playerId -> introduction text
}

export function createInitialGameState(id: string): GameState {
  return {
    id,
    phase: 'setup',
    players: [],
    liberalPolicies: 0,
    fascistPolicies: 0,
    electionTracker: 0,
    drawPile: [],
    discardPile: [],
    presidentId: null,
    chancellorId: null,
    presidentNomineeId: null,
    chancellorNomineeId: null,
    lastPresidentId: null,
    lastChancellorId: null,
    rejectedChancellorNomineeIds: [],
    presidentHand: [],
    chancellorHand: [],
    vetoRequested: false,
    executiveAction: null,
    specialElectionPresidentId: null,
    previouslyInvestigated: [],
    votes: {},
    roundHistory: [],
    discussionTimer: 0,
    messages: [],
    winner: null,
    winningPlayers: [],
    createdAt: new Date(),
    completedAt: null,
    pendingInput: null,
    introductions: {},
  };
}
