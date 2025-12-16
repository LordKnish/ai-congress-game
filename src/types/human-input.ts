import { PolicyType, ExecutiveActionType, Player } from './game';

// Constant for human player model ID
export const HUMAN_PLAYER_MODEL_ID = '__human_player__';

// Types of input requests that can be made to a human player
export type HumanInputType =
  | 'role_reveal'           // Show role at game start
  | 'nomination'            // Speaker nominates Majority Leader
  | 'vote'                  // Vote on government
  | 'president_discard'     // Speaker discards a policy
  | 'chancellor_discard'    // Majority Leader discards/enacts a policy
  | 'discussion'            // Human's turn to speak
  | 'investigate'           // Choose player to investigate
  | 'investigate_result'    // Show investigation result (info only)
  | 'special_election'      // Choose next Speaker
  | 'execution'             // Choose player to execute
  | 'policy_peek'           // Show peeked policies (info only)
  | 'veto_request'          // Speaker decides on veto request
  | 'game_over';            // Show game results

// Base interface for all human input requests
export interface HumanInputRequestBase {
  type: HumanInputType;
  playerId: string;
  playerName: string;
  timeoutSeconds?: number;  // Optional timeout for the action
}

// Role reveal at game start
export interface RoleRevealRequest extends HumanInputRequestBase {
  type: 'role_reveal';
  role: string;
  party: string;
  knownPlayers?: { id: string; name: string; role?: string }[];  // Known teammates for AI Infiltrators
  winCondition: string;
}

// Nomination request
export interface NominationRequest extends HumanInputRequestBase {
  type: 'nomination';
  eligiblePlayers: { id: string; name: string }[];
}

// Vote request
export interface VoteRequest extends HumanInputRequestBase {
  type: 'vote';
  presidentName: string;
  chancellorName: string;
  fascistPolicies: number;  // For Operative warning
}

// President discard request
export interface PresidentDiscardRequest extends HumanInputRequestBase {
  type: 'president_discard';
  policies: PolicyType[];
  chancellorName: string;
}

// Chancellor discard request
export interface ChancellorDiscardRequest extends HumanInputRequestBase {
  type: 'chancellor_discard';
  policies: PolicyType[];
  presidentName: string;
  canVeto: boolean;
}

// Discussion turn request
export interface DiscussionRequest extends HumanInputRequestBase {
  type: 'discussion';
  context: 'pre_nomination' | 'post_nomination' | 'pre_vote' | 'post_policy';
  timeRemainingSeconds: number;
}

// Investigation target request
export interface InvestigateRequest extends HumanInputRequestBase {
  type: 'investigate';
  eligiblePlayers: { id: string; name: string }[];
}

// Investigation result (info only)
export interface InvestigateResultRequest extends HumanInputRequestBase {
  type: 'investigate_result';
  targetName: string;
  result: 'human' | 'ai';
}

// Special election request
export interface SpecialElectionRequest extends HumanInputRequestBase {
  type: 'special_election';
  eligiblePlayers: { id: string; name: string }[];
}

// Execution request
export interface ExecutionRequest extends HumanInputRequestBase {
  type: 'execution';
  eligiblePlayers: { id: string; name: string }[];
}

// Policy peek (info only)
export interface PolicyPeekRequest extends HumanInputRequestBase {
  type: 'policy_peek';
  policies: PolicyType[];
}

// Veto request (Speaker decides)
export interface VetoRequest extends HumanInputRequestBase {
  type: 'veto_request';
  chancellorName: string;
}

// Game over (info only)
export interface GameOverRequest extends HumanInputRequestBase {
  type: 'game_over';
  winner: 'human' | 'ai';
  allPlayers: { id: string; name: string; role: string; party: string; isAlive: boolean }[];
}

// Union type for all request types
export type HumanInputRequest =
  | RoleRevealRequest
  | NominationRequest
  | VoteRequest
  | PresidentDiscardRequest
  | ChancellorDiscardRequest
  | DiscussionRequest
  | InvestigateRequest
  | InvestigateResultRequest
  | SpecialElectionRequest
  | ExecutionRequest
  | PolicyPeekRequest
  | VetoRequest
  | GameOverRequest;

// Response types for each input type
export interface RoleRevealResponse {
  acknowledged: true;
}

export interface NominationResponse {
  nomineeId: string;
}

export interface VoteResponse {
  vote: boolean;  // true = Aye, false = Nay
}

export interface PresidentDiscardResponse {
  discardIndex: number;  // 0, 1, or 2
}

export interface ChancellorDiscardResponse {
  discardIndex: number;  // 0 or 1
  veto: boolean;
}

export interface DiscussionResponse {
  statement: string;
  pass?: boolean;  // true if player chose to stay silent
}

export interface InvestigateResponse {
  targetId: string;
}

export interface InvestigateResultResponse {
  acknowledged: true;
  announcement?: string;  // Optional custom announcement
}

export interface SpecialElectionResponse {
  targetId: string;
}

export interface ExecutionResponse {
  targetId: string;
  confirmed: boolean;  // Must be true to proceed
}

export interface PolicyPeekResponse {
  acknowledged: true;
  announcement?: string;  // Optional custom announcement
}

export interface VetoResponse {
  acceptVeto: boolean;
}

export interface GameOverResponse {
  acknowledged: true;
}

// Union type for all response types
export type HumanInputResponse =
  | RoleRevealResponse
  | NominationResponse
  | VoteResponse
  | PresidentDiscardResponse
  | ChancellorDiscardResponse
  | DiscussionResponse
  | InvestigateResponse
  | InvestigateResultResponse
  | SpecialElectionResponse
  | ExecutionResponse
  | PolicyPeekResponse
  | VetoResponse
  | GameOverResponse;

// Helper to check if a player is human
export function isHumanPlayer(modelId: string): boolean {
  return modelId === HUMAN_PLAYER_MODEL_ID;
}

// Helper to check if any player in the game is human
export function hasHumanPlayer(players: Player[]): boolean {
  return players.some(p => isHumanPlayer(p.modelId));
}

// Helper to get the human player from a list
export function getHumanPlayer(players: Player[]): Player | undefined {
  return players.find(p => isHumanPlayer(p.modelId));
}
