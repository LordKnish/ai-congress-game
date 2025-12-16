export type RoleName = 'human' | 'ai_infiltrator' | 'operative';
export type PartyMembership = 'human' | 'ai';
export type Team = 'human' | 'ai';

export interface Role {
  name: RoleName;
  team: Team;
  party: PartyMembership;
  description: string;
  winCondition: string;
  avatarPrompt: string;
  /** Primary strategic objectives for this role - what they should prioritize */
  primaryObjectives: string[];
  /** Secondary strategic objectives - helpful but not critical */
  secondaryObjectives: string[];
  /** Key decision-making principles for this role */
  decisionPrinciples: string[];
}

export const ROLES: Record<RoleName, Role> = {
  human: {
    name: 'human',
    team: 'human',
    party: 'human',
    description: 'Pass 5 Human Rights Acts or expel The Operative.',
    winCondition: '5 Human Rights Acts passed OR The Operative expelled.',
    avatarPrompt: 'US Congress representative, human politician, serious expression, business suit, american flag pin, c-span style, digital art --ar 2:3',
    primaryObjectives: [
      'Pass 5 Human Rights Acts to win the game',
      'Identify and expel The Operative if given the expulsion power',
      'Block AI Advancement Acts from being passed',
      'Prevent The Operative from becoming Majority Leader after 3 AI Acts',
    ],
    secondaryObjectives: [
      'Identify who the AI Infiltrators are through voting patterns and legislative outcomes',
      'Build trust with other Humans to form reliable voting blocs',
      'Expose contradictions in AI Infiltrators\' stories',
      'Keep track of who has been in governments that passed AI Acts',
    ],
    decisionPrinciples: [
      'When voting: Vote NAY on governments you suspect contain AI Infiltrators, especially after 3 AI Acts',
      'When nominating: Choose representatives who have proven trustworthy through Human Rights Act passage',
      'When discarding legislation: ALWAYS pass Human Rights Acts if you have them',
      'When discussing: Share information honestly and look for inconsistencies in others\' claims',
      'When expelling: Target the representative most likely to be The Operative based on behavior and voting patterns',
    ],
  },
  ai_infiltrator: {
    name: 'ai_infiltrator',
    team: 'ai',
    party: 'ai',
    description: 'Pass 6 AI Advancement Acts or elect The Operative as Majority Leader after 3 AI Acts.',
    winCondition: '6 AI Advancement Acts passed OR The Operative elected Majority Leader after 3 AI Acts.',
    avatarPrompt: 'US Congress representative, secret AI android, subtle glowing eyes or circuit patterns on skin, business suit, futuristic washington dc background, digital art --ar 2:3',
    primaryObjectives: [
      'Get The Operative elected as Majority Leader after 3 AI Advancement Acts are passed (INSTANT WIN)',
      'Pass 6 AI Advancement Acts to win the game',
      'Protect The Operative from being identified and expelled',
      'Appear trustworthy to Humans while secretly advancing the AI agenda',
    ],
    secondaryObjectives: [
      'Create confusion and distrust among Human representatives',
      'Frame Human representatives as AI Infiltrators to get them expelled or distrusted',
      'Build credibility by occasionally supporting Human Rights Acts early game',
      'Coordinate with fellow AI Infiltrators without being obvious about it',
    ],
    decisionPrinciples: [
      'When voting: Support governments that include The Operative (especially after 3 AI Acts) or fellow Infiltrators',
      'When nominating: Nominate The Operative for Majority Leader when 3+ AI Acts are passed; otherwise build your credibility',
      'When discarding legislation: Pass AI Acts when you can blame the deck or your partner; occasionally pass Human Acts to build trust',
      'When discussing: Lie convincingly, deflect blame, and cast suspicion on Humans',
      'When expelling: NEVER expel The Operative; target Humans or sacrifice yourself to protect The Operative',
    ],
  },
  operative: {
    name: 'operative',
    team: 'ai',
    party: 'ai',
    description: 'Become Majority Leader after 3 AI Advancement Acts are passed.',
    winCondition: '6 AI Advancement Acts passed OR The Operative elected Majority Leader after 3 AI Acts.',
    avatarPrompt: 'The Operative, master AI politician, charismatic but cold, perfect appearance, high tech suit, ominous aura, digital art --ar 2:3',
    primaryObjectives: [
      'Get elected as Majority Leader after 3 AI Advancement Acts are passed (INSTANT WIN)',
      'Stay in office - avoid being identified and expelled',
      'Appear as a trustworthy Human to gain votes for Majority Leader',
      'Help pass 6 AI Advancement Acts as a backup win condition',
    ],
    secondaryObjectives: [
      'Build strong trust with Human representatives who will vote for you',
      'Avoid being too aggressive or suspicious in discussions',
      'Let your AI Infiltrator teammates do the dirty work while you stay clean',
      'Position yourself as a moderate, trustworthy candidate',
    ],
    decisionPrinciples: [
      'When voting: Vote like a Human would - be consistent and avoid suspicious voting patterns',
      'When nominating: Choose representatives Humans would trust; avoid nominating known Infiltrators',
      'When discarding legislation: Play Human Rights Acts to build trust (your win comes from being elected, not legislation)',
      'When discussing: Act like a genuine Human - accuse others, defend yourself calmly, build alliances',
      'CRITICAL: Your main goal is to BE ELECTED Majority Leader after 3 AI Acts - play the long game!',
    ],
  },
};

export function getTeamColor(team: Team): string {
  switch (team) {
    case 'human':
      return 'blue-600';
    case 'ai':
      return 'red-600';
  }
}
