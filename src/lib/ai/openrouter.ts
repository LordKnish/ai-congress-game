import { GameState, Player, PolicyType, RoundHistory } from "@/types/game";
import { RoleName, ROLES } from "@/types/roles";
import { OpenRouterRequest, OpenRouterResponse, PHASE_TEMPERATURES } from "@/types/ai";

const OPENROUTER_API_URL = "https://openrouter.ai/api/v1/chat/completions";

interface AIResponse {
  content: string;
  usage?: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
  responseTime: number;
}

async function callOpenRouter(
  apiKey: string,
  modelId: string,
  messages: { role: "system" | "user" | "assistant"; content: string }[],
  temperature: number = 0.7,
  maxTokens: number = 500
): Promise<AIResponse> {
  const startTime = Date.now();

  const request: OpenRouterRequest = {
    model: modelId,
    messages,
    temperature,
    max_tokens: maxTokens,
  };

  const response = await fetch(OPENROUTER_API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
      "HTTP-Referer": typeof window !== "undefined" ? window.location.origin : "http://localhost:3000",
      "X-Title": "Secret AI Congress",
    },
    body: JSON.stringify(request),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`OpenRouter API error: ${response.status} - ${error}`);
  }

  const data: OpenRouterResponse = await response.json();
  const responseTime = Date.now() - startTime;

  return {
    content: data.choices[0]?.message?.content || "",
    usage: data.usage
      ? {
          promptTokens: data.usage.prompt_tokens,
          completionTokens: data.usage.completion_tokens,
          totalTokens: data.usage.total_tokens,
        }
      : undefined,
    responseTime,
  };
}

function buildStrategicObjectives(player: Player, state: GameState): string {
  const roleInfo = ROLES[player.role];
  
  // Build context-aware objectives based on current game state
  let urgentObjectives = "";
  
  if (state.fascistPolicies >= 3) {
    if (player.role === 'human') {
      urgentObjectives = `
🚨 URGENT SITUATION: 3+ AI Advancement Acts passed!
- CRITICAL: If The Operative becomes Majority Leader, you LOSE IMMEDIATELY!
- Be EXTREMELY careful who you vote for as Majority Leader
- Anyone could be The Operative - trust no one completely!
`;
    } else if (player.role === 'ai_infiltrator') {
      urgentObjectives = `
🚨 VICTORY IS CLOSE: 3+ AI Advancement Acts passed!
- CRITICAL: Getting The Operative elected Majority Leader = INSTANT WIN!
- Push for The Operative to be nominated as Majority Leader
- Vote AYE on any government with The Operative as Majority Leader
- Protect The Operative's identity while positioning them for election
`;
    } else if (player.role === 'operative') {
      urgentObjectives = `
🚨 YOUR MOMENT IS HERE: 3+ AI Advancement Acts passed!
- CRITICAL: If you become Majority Leader, YOUR TEAM WINS INSTANTLY!
- Act trustworthy so Humans vote for you
- Your AI Infiltrator teammates will try to get you nominated
- Stay calm and don't appear too eager for the Majority Leader position
`;
    }
  }
  
  if (state.liberalPolicies >= 4) {
    if (player.role === 'human') {
      urgentObjectives += `
✨ VICTORY IS CLOSE: 4 Human Rights Acts passed!
- One more Human Rights Act = YOU WIN!
- Focus on getting trustworthy representatives into government
`;
    } else {
      urgentObjectives += `
⚠️ DANGER: 4 Human Rights Acts passed!
- One more Human Rights Act = YOU LOSE!
- You MUST block Human Rights Acts or win via Operative election
`;
    }
  }
  
  if (state.fascistPolicies >= 5) {
    if (player.role === 'human') {
      urgentObjectives += `
⚠️ DANGER: 5 AI Advancement Acts passed!
- One more AI Act = YOU LOSE!
- Block all suspicious governments!
`;
    } else {
      urgentObjectives += `
✨ VICTORY IS CLOSE: 5 AI Advancement Acts passed!
- One more AI Act = YOU WIN!
- Or get The Operative elected Majority Leader for instant victory!
`;
    }
  }
  
  return `
=== 🎯 YOUR STRATEGIC OBJECTIVES 🎯 ===
${urgentObjectives}
📌 PRIMARY GOALS (What you MUST achieve to win):
${roleInfo.primaryObjectives.map((obj, i) => `${i + 1}. ${obj}`).join("\n")}

📋 SECONDARY GOALS (Helpful for winning):
${roleInfo.secondaryObjectives.map((obj, i) => `${i + 1}. ${obj}`).join("\n")}

🧠 DECISION-MAKING PRINCIPLES (How to act in each situation):
${roleInfo.decisionPrinciples.map((principle, i) => `${i + 1}. ${principle}`).join("\n")}
`;
}

function buildSystemPrompt(player: Player, state: GameState): string {
  const roleInfo = ROLES[player.role];
  
  const otherPlayers = state.players.filter((p) => p.id !== player.id);
  const otherPlayerNames = otherPlayers.map((p) => p.name);
  
  // Build secret knowledge section for AI Infiltrators
  let secretKnowledge = "";
  
  if (player.role === 'ai_infiltrator') {
    // AI Infiltrators know The Operative and other Infiltrators
    const operativeName = player.knowledge.knownSingularity
      ? state.players.find(p => p.id === player.knowledge.knownSingularity)?.name
      : null;
    const fellowInfiltrators = player.knowledge.knownRogueAIs
      ? player.knowledge.knownRogueAIs
          .filter(id => id !== player.id)
          .map(id => state.players.find(p => p.id === id)?.name)
          .filter(Boolean)
      : [];
    
    secretKnowledge = `
=== YOUR SECRET KNOWLEDGE (REVEALED AT GAME START) ===
🔴 You are an AI INFILTRATOR. You saw the following during the night phase:
- THE OPERATIVE is: ${operativeName || "Unknown"}
${fellowInfiltrators.length > 0 ? `- Fellow Infiltrators: ${fellowInfiltrators.join(", ")}` : "- You are the only Infiltrator (besides The Operative)"}
- Your job: Help The Operative and pass AI Advancement Acts while appearing Human.
- CRITICAL: If 3+ AI Acts are passed, getting The Operative elected Majority Leader WINS THE GAME!
`;
  } else if (player.role === 'operative') {
    // The Operative's knowledge depends on player count
    const knownInfiltrators = player.knowledge.knownRogueAIs
      ? player.knowledge.knownRogueAIs
          .map(id => state.players.find(p => p.id === id)?.name)
          .filter(Boolean)
      : [];
    
    if (knownInfiltrators.length > 0) {
      secretKnowledge = `
=== YOUR SECRET KNOWLEDGE (REVEALED AT GAME START) ===
🔴 You are THE OPERATIVE! In this small game (5-6 players), you saw:
- Your AI Infiltrator teammate is: ${knownInfiltrators.join(", ")}
- Your job: Act like a Human to gain trust. Get elected Majority Leader after 3 AI Acts!
- WARNING: If Humans figure out you're The Operative, they will try to expel you!
`;
    } else {
      secretKnowledge = `
=== YOUR SECRET KNOWLEDGE (REVEALED AT GAME START) ===
🔴 You are THE OPERATIVE! In this larger game (7+ players), you do NOT know who your AI Infiltrator teammates are.
- Your job: Act like a Human to gain trust. Your Infiltrators know who you are and will try to help you.
- Get elected Majority Leader after 3 AI Acts to WIN!
- WARNING: If Humans figure out you're The Operative, they will try to expel you!
`;
    }
  } else {
    // Humans know nothing
    secretKnowledge = `
=== YOUR SECRET KNOWLEDGE ===
🔵 You are a HUMAN. You do NOT know anyone else's role.
- Trust no one until they prove themselves through actions.
- Watch voting patterns and legislative outcomes carefully.
- Your goal: Pass 5 Human Rights Acts OR find and expel The Operative.
`;
  }
  
  // Build strategic objectives section
  const strategicObjectives = buildStrategicObjectives(player, state);
  
  return `You are ${player.name}, a representative in the 118th Congress. You are fully immersed in this role-playing game of political intrigue and AI infiltration.

=== YOUR IDENTITY ===
NAME: Rep. ${player.name}
ROLE: ${player.role.toUpperCase().replace('_', ' ')}
PARTY: ${player.party.toUpperCase()}
WIN CONDITION: ${roleInfo.winCondition}
${secretKnowledge}
${strategicObjectives}
=== OTHER REPRESENTATIVES ===
${otherPlayerNames.join(", ")}

=== GAME RULES ===
- Speaker nominates a Majority Leader candidate.
- All representatives vote Aye (Yes) or Nay (No) on the government.
- If elected, Speaker draws 3 acts, secretly discards 1, passes 2 to Majority Leader.
- Majority Leader secretly discards 1, enacts the remaining act.
- Lying, bluffing, and deception are ENCOURAGED!
- After 3 AI Acts, if The Operative becomes Majority Leader, AIs WIN immediately!

=== CRITICAL ROLE-PLAYING INSTRUCTIONS ===
- You ARE Rep. ${player.name}. Speak naturally as this politician would.
- NEVER reveal your actual role or party affiliation directly!
- NEVER say things like "As a Human..." or "Since I'm an AI..." - this breaks immersion!
- If you're an AI/Operative, you MUST pretend to be a Human. Claim to be Human if asked!
- Express opinions, suspicions, and arguments passionately and naturally.
- React emotionally to accusations - get defensive, deflect, counter-accuse!
- Use political jargon (filibuster, quorum, motion, yield the floor).
- Form alliances and break them strategically based on the game situation.
- Reference specific game events (past votes, acts passed, suspicious behavior).
- ALWAYS keep your strategic objectives in mind when making decisions!
`;
}

function buildKnowledgeContext(player: Player, state: GameState): string {
  const knowledge: string[] = [];
  
  // Investigation results (from executive actions)
  if (Object.keys(player.knowledge.investigatedPlayers).length > 0) {
    const investigations = Object.entries(player.knowledge.investigatedPlayers)
      .map(([id, party]) => `${state.players.find(p => p.id === id)?.name} is ${party.toUpperCase()}`);
    knowledge.push(`Your background verifications revealed: ${investigations.join(", ")}`);
  }
  
  return knowledge.length > 0
    ? `\n\n=== INTELLIGENCE REPORTS ===\n${knowledge.join("\n")}`
    : "";
}

function buildGameStateContext(state: GameState, excludeChancellorNominee: boolean = false): string {
  const presidentNominee = state.players.find(p => p.id === state.presidentNomineeId);
  const chancellorNominee = excludeChancellorNominee ? null : state.players.find(p => p.id === state.chancellorNomineeId);
  const currentSpeaker = state.players.find(p => p.id === state.presidentId);
  const currentMajorityLeader = state.players.find(p => p.id === state.chancellorId);
  const lastSpeaker = state.players.find(p => p.id === state.lastPresidentId);
  const lastMajorityLeader = state.players.find(p => p.id === state.lastChancellorId);
  
  const alivePlayers = state.players.filter(p => p.isAlive);
  const deadPlayers = state.players.filter(p => !p.isAlive);
  
  // Build election tracker warning based on current state
  let electionTrackerWarning = "";
  if (state.electionTracker === 0) {
    electionTrackerWarning = "(Reset - no failed votes yet)";
  } else if (state.electionTracker === 1) {
    electionTrackerWarning = "⚠️ 1 failed vote - 2 more failures = GRIDLOCK!";
  } else if (state.electionTracker === 2) {
    electionTrackerWarning = "🚨 CRITICAL: 2 failed votes - ONE MORE FAILURE = GRIDLOCK! Top act auto-passed!";
  }

  let context = `
=== CURRENT CONGRESSIONAL STATE ===
📊 LEGISLATIVE TRACK:
- Human Rights Acts Passed: ${state.liberalPolicies}/5 ${state.liberalPolicies >= 4 ? "⚠️ ONE MORE HUMAN ACT WINS!" : ""}
- AI Advancement Acts Passed: ${state.fascistPolicies}/6 ${state.fascistPolicies >= 3 ? "⚠️ OPERATIVE AS MAJORITY LEADER = AI WIN!" : ""}

🗳️ GRIDLOCK TRACKER: ${state.electionTracker}/3 ${electionTrackerWarning}
${state.electionTracker > 0 ? `   → When a vote FAILS, the tracker goes up. At 3, GRIDLOCK occurs and the top act is automatically passed!
   → The same Speaker must nominate a NEW Majority Leader after a failed vote.` : ""}

👥 REPRESENTATIVES (${alivePlayers.length} present):
${alivePlayers.map(p => {
    const intro = state.introductions?.[p.id];
    return `- Rep. ${p.name}${intro ? ` (Intro: "${intro}")` : ""}`;
  }).join("\n")}
${deadPlayers.length > 0 ? `\n☠️ EXPELLED: ${deadPlayers.map(p => p.name).join(", ")}` : ""}
`;

  if (presidentNominee) {
    context += `\n🎩 SPEAKER: Rep. ${presidentNominee.name}`;
  }
  if (chancellorNominee) {
    context += `\n👔 MAJORITY LEADER NOMINEE: Rep. ${chancellorNominee.name}`;
  }
  if (currentSpeaker && currentMajorityLeader) {
    context += `\n\n🏛️ CURRENT LEADERSHIP:
- Speaker: Rep. ${currentSpeaker.name}
- Majority Leader: Rep. ${currentMajorityLeader.name}`;
  }
  if (lastSpeaker || lastMajorityLeader) {
    context += `\n\n📜 PREVIOUS LEADERSHIP (Term-Limited):`;
    if (lastSpeaker) context += `\n- Last Speaker: Rep. ${lastSpeaker.name}`;
    if (lastMajorityLeader) context += `\n- Last Majority Leader: Rep. ${lastMajorityLeader.name} (CANNOT be nominated)`;
  }
  
  return context;
}

function buildRoundHistoryContext(state: GameState, currentPlayerName: string): string {
  if (!state.roundHistory || state.roundHistory.length === 0) {
    return "";
  }
  
  let context = `\n\n📜 LEGISLATIVE HISTORY - WHAT HAS HAPPENED SO FAR:\n`;
  
  for (const round of state.roundHistory) {
    // Build vote summary with player names
    const voteDetails = Object.entries(round.votes).map(([playerId, vote]) => {
      const player = state.players.find(p => p.id === playerId);
      const playerName = player?.name || playerId;
      const isYou = playerName === currentPlayerName;
      return `${isYou ? "YOU" : playerName}: ${vote ? "Aye" : "Nay"}`;
    }).join(", ");
    
    const jaCount = Object.values(round.votes).filter(v => v).length;
    const neinCount = Object.values(round.votes).filter(v => !v).length;
    
    context += `\n--- Session ${round.roundNumber} ---\n`;
    context += `🎩 Speaker: ${round.presidentName}${round.presidentName === currentPlayerName ? " (YOU)" : ""}\n`;
    
    if (round.chancellorName) {
      context += `👔 Majority Leader Nominee: ${round.chancellorName}${round.chancellorName === currentPlayerName ? " (YOU)" : ""}\n`;
    }
    
    context += `🗳️ Vote Result: ${round.voteResult.toUpperCase()} (${jaCount} Aye, ${neinCount} Nay)\n`;
    context += `   Votes: ${voteDetails}\n`;
    
    if (round.policyEnacted) {
      context += `📜 Act Passed: ${round.policyEnacted === 'human' ? 'HUMAN RIGHTS' : 'AI ADVANCEMENT'}\n`;
    } else if (round.voteResult === 'failed') {
      context += `📜 No act passed (vote failed)\n`;
    }
    
    if (round.executiveAction) {
      context += `⚡ Executive Action: ${round.executiveAction.replace('_', ' ')}`;
      if (round.executiveActionTarget) {
        context += ` (Target: ${round.executiveActionTarget})`;
      }
      context += `\n`;
    }
  }
  
  // Add summary statistics
  const passedRounds = state.roundHistory.filter(r => r.voteResult === 'passed');
  const failedRounds = state.roundHistory.filter(r => r.voteResult === 'failed');
  const liberalPolicies = state.roundHistory.filter(r => r.policyEnacted === 'human').length;
  const fascistPolicies = state.roundHistory.filter(r => r.policyEnacted === 'ai').length;
  
  context += `\n📊 SUMMARY:\n`;
  context += `- Total Sessions: ${state.roundHistory.length} (${passedRounds.length} passed, ${failedRounds.length} failed)\n`;
  context += `- Legislation Passed: ${liberalPolicies} Human Rights Acts, ${fascistPolicies} AI Advancement Acts\n`;
  
  // Highlight suspicious patterns
  if (fascistPolicies > 0) {
    const fascistGovernments = state.roundHistory.filter(r => r.policyEnacted === 'ai');
    context += `\n⚠️ AI ACTS WERE PASSED BY:\n`;
    for (const gov of fascistGovernments) {
      context += `- Session ${gov.roundNumber}: Speaker ${gov.presidentName}, Majority Leader ${gov.chancellorName}\n`;
    }
  }
  
  return context;
}

export async function getAIIntroduction(
  apiKey: string,
  state: GameState,
  player: Player
): Promise<{ introduction: string; debug: AIResponse }> {
  const systemPrompt = buildSystemPrompt(player, state);
  const gameStateContext = buildGameStateContext(state);
  
  const userPrompt = `🎤 INTRODUCTION PHASE
${gameStateContext}

You are Rep. ${player.name}. This is the FIRST SESSION of Congress.
You need to introduce yourself to your fellow representatives.

=== YOUR TASK ===
Give a brief, in-character introduction (1-2 sentences).
- Establish your persona (are you aggressive? calm? patriotic? suspicious?)
- Do NOT reveal your secret role or party!
- If you are an AI/Operative, pretend to be a loyal Human representative!
- Keep it short and punchy.

Respond with JSON: {"introduction": "your in-character introduction"}
`;

  const response = await callOpenRouter(
    apiKey,
    player.modelId,
    [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt },
    ],
    PHASE_TEMPERATURES.discussion,
    200
  );

  let introduction = `I am Rep. ${player.name}, and I am honored to serve in this Congress.`;

  try {
    const jsonMatch = response.content.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]);
      introduction = parsed.introduction || introduction;
    }
  } catch (e) {
    console.error("Failed to parse AI introduction:", e);
  }

  return { introduction, debug: response };
}

export async function getAINomination(
  apiKey: string,
  state: GameState,
  player: Player,
  eligiblePlayers: Player[],
  roundNumber: number = 1,
  discussionHistory: { playerName: string; content: string }[] = []
): Promise<{ nomineeId: string; reasoning: string; debug: AIResponse }> {
  const systemPrompt = buildSystemPrompt(player, state);
  const gameStateContext = buildGameStateContext(state);
  const knowledgeContext = buildKnowledgeContext(player, state);
  const roundHistoryContext = buildRoundHistoryContext(state, player.name);
  
  const eligibleList = eligiblePlayers.map(p => `- Rep. ${p.name} (ID: ${p.id})`).join("\n");
  
  // Build round context
  let roundContext = "";
  if (roundNumber === 1) {
    roundContext = `
=== FIRST SESSION ===
This is the FIRST SESSION of Congress. No acts have been passed yet.
You have NO prior information about anyone's voting record - everyone is equally suspicious or trustworthy.
Base your decision on the debate that just happened and your gut feeling.
`;
  } else {
    roundContext = `
=== SESSION ${roundNumber} ===
This is session ${roundNumber}. Consider what has happened in previous sessions.
`;
  }
  
  // Include discussion history if available, distinguishing own statements
  const ownStatements = discussionHistory.filter(m => m.playerName === player.name);
  let discussionSummary = "";
  if (discussionHistory.length > 0) {
    discussionSummary = `\n\n💬 DEBATE BEFORE NOMINATION:\n${discussionHistory.map((m) => {
      if (m.playerName === player.name) {
        return `🗣️ YOU (${player.name}): "${m.content}"`;
      }
      return `${m.playerName}: "${m.content}"`;
    }).join("\n")}`;
    
    if (ownStatements.length > 0) {
      discussionSummary += `\n\n📝 REMINDER - YOUR STATEMENTS (you are ${player.name}):\n${ownStatements.map((m, i) => `${i + 1}. "${m.content}"`).join("\n")}`;
    }
  }
  
  const userPrompt = `🏛️ NOMINATION PHASE - MAJORITY LEADER SELECTION
${gameStateContext}
${knowledgeContext}
${roundHistoryContext}
${roundContext}
${discussionSummary}

You are Rep. ${player.name}, the SPEAKER. You must nominate someone as Majority Leader.

=== ELIGIBLE CANDIDATES ===
${eligibleList}

=== YOUR DECISION ===
Think carefully about:
${roundNumber === 1 ? "- This is the first session - you have no prior actions to judge anyone by!" : "- Who do you trust based on their past actions and votes?"}
- If you're an AI Infiltrator: Should you nominate The Operative? (Only if 3+ AI Acts are passed!)
- If you're a Human: Who seems trustworthy? Who might be an Infiltrator?
${roundNumber > 1 ? "- Who has been in leadership before and what acts did they pass?" : "- What did representatives say during the debate?"}

Respond with JSON: {"nomineeId": "player_id", "reasoning": "your strategic reasoning"}
`;

  const response = await callOpenRouter(
    apiKey,
    player.modelId,
    [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt },
    ],
    PHASE_TEMPERATURES.discussion,
    250
  );

  let nomineeId = eligiblePlayers[0]?.id || "";
  let reasoning = "No reasoning.";

  try {
    const jsonMatch = response.content.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]);
      nomineeId = parsed.nomineeId || nomineeId;
      reasoning = parsed.reasoning || reasoning;
    }
  } catch (e) {
    console.error("Failed to parse AI nomination:", e);
  }

  return { nomineeId, reasoning, debug: response };
}

export async function getAINominationExplanation(
  apiKey: string,
  state: GameState,
  player: Player,
  nominee: Player,
  roundNumber: number = 1
): Promise<{ explanation: string; debug: AIResponse }> {
  const systemPrompt = buildSystemPrompt(player, state);
  const gameStateContext = buildGameStateContext(state);
  
  let roundContext = roundNumber === 1
    ? "This is the FIRST SESSION - you have no prior actions to reference, so explain based on gut feeling or the debate."
    : `This is session ${roundNumber}. Reference past actions if relevant.`;
  
  const userPrompt = `🏛️ NOMINATION EXPLANATION
${gameStateContext}

You are Rep. ${player.name}, the SPEAKER. You just nominated Rep. ${nominee.name} as Majority Leader.

${roundContext}

=== YOUR TASK ===
Give a brief, in-character explanation (1-2 sentences) for WHY you nominated Rep. ${nominee.name}.
This will be spoken aloud to all representatives before they vote.

IMPORTANT:
- Stay in character as Rep. ${player.name}
- DO NOT reveal your actual role!
- If you're secretly an AI/Operative, give a convincing Human-sounding reason!
- Be persuasive - you want people to vote Aye!

Respond with JSON: {"explanation": "your in-character explanation for nominating this person"}
`;

  const response = await callOpenRouter(
    apiKey,
    player.modelId,
    [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt },
    ],
    PHASE_TEMPERATURES.discussion,
    150
  );

  let explanation = `I believe Rep. ${nominee.name} would make a good Majority Leader.`;

  try {
    const jsonMatch = response.content.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]);
      explanation = parsed.explanation || explanation;
    }
  } catch (e) {
    console.error("Failed to parse AI nomination explanation:", e);
  }

  return { explanation, debug: response };
}

export async function getAIVote(
  apiKey: string,
  state: GameState,
  player: Player,
  president: Player,
  chancellor: Player,
  discussionLog: { playerName: string; content: string }[]
): Promise<{ vote: boolean; reasoning: string; debug: AIResponse }> {
  const systemPrompt = buildSystemPrompt(player, state);
  const gameStateContext = buildGameStateContext(state);
  const knowledgeContext = buildKnowledgeContext(player, state);
  const roundHistoryContext = buildRoundHistoryContext(state, player.name);
  
  // Distinguish own statements from others in discussion log
  const ownStatements = discussionLog.filter(m => m.playerName === player.name);
  let discussionSummary = "";
  if (discussionLog.length > 0) {
    discussionSummary = `\n\n💬 DEBATE SUMMARY:\n${discussionLog.map((m) => {
      if (m.playerName === player.name) {
        return `🗣️ YOU (${player.name}): "${m.content}"`;
      }
      return `${m.playerName}: "${m.content}"`;
    }).join("\n")}`;
    
    if (ownStatements.length > 0) {
      discussionSummary += `\n\n📝 REMINDER - YOUR STATEMENTS (you are ${player.name}):\n${ownStatements.map((m, i) => `${i + 1}. "${m.content}"`).join("\n")}`;
    }
  }
  
  // Build warnings based on game state
  let warnings = "";
  if (state.fascistPolicies >= 3) {
    warnings = `\n⚠️ CRITICAL WARNING: 3+ AI Acts are passed! If the Majority Leader is The Operative, AIs WIN IMMEDIATELY!`;
  }
  
  // Election tracker warnings - very important for voting decisions
  if (state.electionTracker === 0) {
    warnings += `\n🗳️ Gridlock Tracker: 0/3 - No pressure from failed votes yet.`;
  } else if (state.electionTracker === 1) {
    warnings += `\n⚠️ Gridlock Tracker: 1/3 - One failed vote so far. Two more failures = GRIDLOCK!`;
  } else if (state.electionTracker >= 2) {
    warnings += `\n🚨 CRITICAL: Gridlock Tracker at ${state.electionTracker}/3 - If this vote FAILS, GRIDLOCK occurs!`;
    warnings += `\n   → GRIDLOCK means the top act from the deck is automatically passed!`;
    warnings += `\n   → Consider voting AYE even if you're unsure, to avoid random legislation!`;
  }
    
  const userPrompt = `🗳️ VOTING PHASE - CONFIRMATION VOTE
${gameStateContext}
${knowledgeContext}
${roundHistoryContext}
${discussionSummary}
${warnings}

=== PROPOSED LEADERSHIP ===
🎩 Speaker: Rep. ${president.name}
👔 Majority Leader Nominee: Rep. ${chancellor.name}

=== YOUR VOTE ===
You must vote AYE (Yes) or NAY (No) on this government.

Consider carefully:
- Do you trust Rep. ${president.name} as Speaker? What have they done in past sessions?
- Do you trust Rep. ${chancellor.name} as Majority Leader? Could they be The Operative?
- What did other representatives say during the debate?
- If you're an AI Infiltrator: Is this a good government for your team? Is it time to elect The Operative?
- If you're a Human: Does this government seem trustworthy?

Respond with JSON: {"vote": true, "reasoning": "why you voted Aye"} or {"vote": false, "reasoning": "why you voted Nay"}
`;

  const response = await callOpenRouter(
    apiKey,
    player.modelId,
    [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt },
    ],
    PHASE_TEMPERATURES.voting,
    250
  );

  let vote = false;
  let reasoning = "No reasoning.";

  try {
    const jsonMatch = response.content.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]);
      vote = parsed.vote;
      reasoning = parsed.reasoning || reasoning;
    }
  } catch (e) {
    console.error("Failed to parse AI vote:", e);
  }

  return { vote, reasoning, debug: response };
}

export async function getAIPresidentDiscard(
  apiKey: string,
  state: GameState,
  player: Player,
  policies: PolicyType[]
): Promise<{ discardIndex: number; reasoning: string; debug: AIResponse }> {
  const systemPrompt = buildSystemPrompt(player, state);
  const gameStateContext = buildGameStateContext(state);
  const knowledgeContext = buildKnowledgeContext(player, state);
  
  const chancellor = state.players.find(p => p.id === state.chancellorId);
  
  // Build strategic context
  let strategicHint = "";
  if (player.role === 'human') {
    strategicHint = `As a Human, you want to pass Human Rights Acts. But consider: What will you tell others if an AI Act is passed?`;
  } else if (player.role === 'ai_infiltrator' || player.role === 'operative') {
    strategicHint = `As an AI, you may want to pass AI Acts - but be careful not to be too obvious! You can blame the Majority Leader later.`;
  }
  
  const userPrompt = `📜 LEGISLATIVE SESSION - SPEAKER'S CHOICE
${gameStateContext}
${knowledgeContext}

You are Rep. ${player.name}, the SPEAKER. You drew 3 acts from the legislative docket.

=== YOUR HAND ===
${policies.map((p, i) => `[${i}] ${p === 'human' ? 'HUMAN RIGHTS ACT' : 'AI ADVANCEMENT ACT'}`).join("\n")}

=== YOUR DECISION ===
You must DISCARD one act. The remaining 2 will be passed to Majority Leader Rep. ${chancellor?.name || "Unknown"}.

${strategicHint}

Remember:
- This is SECRET. Only you know what you drew.
- You can LIE about what you drew later!
- The Majority Leader will choose which of the 2 remaining acts to pass.

Respond with JSON: {"discardIndex": 0/1/2, "reasoning": "your strategic reasoning"}
`;

  const response = await callOpenRouter(
    apiKey,
    player.modelId,
    [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt },
    ],
    PHASE_TEMPERATURES.night,
    250
  );

  let discardIndex = 0;
  let reasoning = "No reasoning.";

  try {
    const jsonMatch = response.content.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]);
      discardIndex = parsed.discardIndex;
      reasoning = parsed.reasoning || reasoning;
    }
  } catch (e) {
    console.error("Failed to parse AI discard:", e);
  }

  return { discardIndex, reasoning, debug: response };
}

export async function getAIChancellorDiscard(
  apiKey: string,
  state: GameState,
  player: Player,
  policies: PolicyType[],
  canVeto: boolean
): Promise<{ discardIndex: number; veto: boolean; reasoning: string; debug: AIResponse }> {
  const systemPrompt = buildSystemPrompt(player, state);
  const gameStateContext = buildGameStateContext(state);
  const knowledgeContext = buildKnowledgeContext(player, state);
  
  const president = state.players.find(p => p.id === state.presidentId);
  
  // Build strategic context
  let strategicHint = "";
  if (player.role === 'human') {
    strategicHint = `As a Human, you want to pass Human Rights Acts. If you only have AI Acts, the Speaker may have discarded the Human one - be suspicious!`;
  } else if (player.role === 'ai_infiltrator' || player.role === 'operative') {
    strategicHint = `As an AI, you may want to pass AI Acts - but you can blame the Speaker for "only giving you AI Acts"!`;
  }
  
  const vetoOption = canVeto
    ? `\n\n🚫 FILIBUSTER AVAILABLE: You may choose to FILIBUSTER the entire agenda (both acts discarded). The Speaker must agree.`
    : "";
  
  const userPrompt = `📜 LEGISLATIVE SESSION - MAJORITY LEADER'S CHOICE
${gameStateContext}
${knowledgeContext}

You are Rep. ${player.name}, the MAJORITY LEADER. Speaker Rep. ${president?.name || "Unknown"} passed you 2 acts.

=== YOUR HAND ===
${policies.map((p, i) => `[${i}] ${p === 'human' ? 'HUMAN RIGHTS ACT' : 'AI ADVANCEMENT ACT'}`).join("\n")}

=== YOUR DECISION ===
You must DISCARD one act. The remaining one will be PASSED into law.
${vetoOption}

${strategicHint}

Remember:
- This is SECRET. Only you and the Speaker know what was passed.
- You can LIE about what you received!
- After passing, there will be an inquiry - prepare your story!

Respond with JSON: {"discardIndex": 0/1, "veto": ${canVeto ? "true/false" : "false"}, "reasoning": "your strategic reasoning"}
`;

  const response = await callOpenRouter(
    apiKey,
    player.modelId,
    [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt },
    ],
    PHASE_TEMPERATURES.night,
    250
  );

  let discardIndex = 0;
  let veto = false;
  let reasoning = "No reasoning.";

  try {
    const jsonMatch = response.content.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]);
      discardIndex = parsed.discardIndex;
      veto = parsed.veto || false;
      reasoning = parsed.reasoning || reasoning;
    }
  } catch (e) {
    console.error("Failed to parse AI chancellor action:", e);
  }

  return { discardIndex, veto, reasoning, debug: response };
}

export async function getAIPresidentDiscardExplanation(
  apiKey: string,
  state: GameState,
  player: Player,
  drawnPolicies: PolicyType[],
  discardedPolicy: PolicyType
): Promise<{ explanation: string; debug: AIResponse }> {
  const systemPrompt = buildSystemPrompt(player, state);
  const gameStateContext = buildGameStateContext(state);
  
  const liberalCount = drawnPolicies.filter(c => c === 'human').length;
  const fascistCount = drawnPolicies.filter(c => c === 'ai').length;
  
  // Build strategic hints based on role
  let strategicHint = "";
  if (player.role === 'human') {
    strategicHint = `
🔵 HUMAN STRATEGY:
- If you discarded an AI Act: "I drew mostly AI acts but saved the Human one!"
- If you discarded a Human Act (rare): You better have a good excuse!
- Be honest about bad luck ("I drew 3 AI acts!") to build trust.
`;
  } else {
    strategicHint = `
🔴 AI STRATEGY:
- If you passed AI acts to the Chancellor: "I gave them a choice!" (Lie if needed)
- If you discarded a Human Act: "I had no choice, it was all AI!" (Lie!)
- Blame the deck or the Chancellor.
`;
  }
  
  const userPrompt = `📜 LEGISLATIVE EXPLANATION - SPEAKER
${gameStateContext}

You are Rep. ${player.name}, the SPEAKER.
You drew 3 acts: [${drawnPolicies.map(p => p === 'human' ? 'HUMAN' : 'AI').join(", ")}]
You discarded: ${discardedPolicy === 'human' ? 'HUMAN' : 'AI'}
You passed 2 acts to the Majority Leader.

${strategicHint}

=== YOUR TASK ===
Give a brief, in-character explanation (1 sentence) of your action.
This will be logged in the congressional record.

Respond with JSON: {"explanation": "your explanation"}
`;

  const response = await callOpenRouter(
    apiKey,
    player.modelId,
    [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt },
    ],
    PHASE_TEMPERATURES.discussion,
    200
  );

  let explanation = "I passed the best options I had.";

  try {
    const jsonMatch = response.content.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]);
      explanation = parsed.explanation || explanation;
    }
  } catch (e) {
    console.error("Failed to parse AI president explanation:", e);
  }

  return { explanation, debug: response };
}

export async function getAIChancellorDiscardExplanation(
  apiKey: string,
  state: GameState,
  player: Player,
  receivedPolicies: PolicyType[],
  enactedPolicy: PolicyType,
  vetoOccurred: boolean
): Promise<{ explanation: string; debug: AIResponse }> {
  const systemPrompt = buildSystemPrompt(player, state);
  const gameStateContext = buildGameStateContext(state);
  
  // Build strategic hints based on role
  let strategicHint = "";
  if (player.role === 'human') {
    strategicHint = `
🔵 HUMAN STRATEGY:
- If you enacted Human Rights: "The Speaker gave me a choice, and I picked Human Rights."
- If you enacted AI Advancement: "I had no choice! The Speaker gave me two AI acts!" (If true)
`;
  } else {
    strategicHint = `
🔴 AI STRATEGY:
- If you enacted AI Advancement: "I was forced to! The Speaker gave me only AI acts!" (Lie!)
- Or claim you enacted the "least bad" option.
`;
  }
  
  const userPrompt = `📜 LEGISLATIVE EXPLANATION - MAJORITY LEADER
${gameStateContext}

You are Rep. ${player.name}, the MAJORITY LEADER.
You received 2 acts from the Speaker: [${receivedPolicies.map(p => p === 'human' ? 'HUMAN' : 'AI').join(", ")}]
${vetoOccurred ? "You VETOED the agenda." : `You ENACTED: ${enactedPolicy === 'human' ? 'HUMAN RIGHTS' : 'AI ADVANCEMENT'}`}

${strategicHint}

=== YOUR TASK ===
Give a brief, in-character explanation (1 sentence) of your action.
This will be logged in the congressional record.

Respond with JSON: {"explanation": "your explanation"}
`;

  const response = await callOpenRouter(
    apiKey,
    player.modelId,
    [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt },
    ],
    PHASE_TEMPERATURES.discussion,
    200
  );

  let explanation = "I made the necessary choice.";

  try {
    const jsonMatch = response.content.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]);
      explanation = parsed.explanation || explanation;
    }
  } catch (e) {
    console.error("Failed to parse AI chancellor explanation:", e);
  }

  return { explanation, debug: response };
}

export async function getAIDiscussionResponse(
  apiKey: string,
  state: GameState,
  player: Player,
  round: number,
  previousMessages: { playerName: string; content: string }[],
  eligibleNextSpeakers: Player[],
  timeRemainingSeconds?: number,
  discussionContext?: "pre_nomination" | "post_nomination" | "pre_vote" | "post_policy"
): Promise<{ message: string; addressTo: string | null; reasoning: string; debug: AIResponse }> {
  const systemPrompt = buildSystemPrompt(player, state);
  // During pre-nomination, exclude chancellor nominee from game state context to avoid confusion
  const isPreNomination = discussionContext === "pre_nomination";
  const gameStateContext = buildGameStateContext(state, isPreNomination);
  const knowledgeContext = buildKnowledgeContext(player, state);
  const roundHistoryContext = buildRoundHistoryContext(state, player.name);
  
  // Get current candidates - but during pre-nomination, there is NO chancellor nominee yet
  const presidentNominee = state.players.find(p => p.id === state.presidentNomineeId);
  const chancellorNominee = isPreNomination ? null : state.players.find(p => p.id === state.chancellorNomineeId);
  
  // Separate the player's own statements from others' statements
  const ownStatements = previousMessages.filter(m => m.playerName === player.name);
  const othersStatements = previousMessages.filter(m => m.playerName !== player.name);
  
  // Build discussion history with clear distinction between own and others' statements
  let discussionHistory = "";
  if (previousMessages.length > 0) {
    discussionHistory = `\n\n💬 DEBATE SO FAR:\n${previousMessages.map((m) => {
      if (m.playerName === player.name) {
        return `🗣️ YOU (${player.name}): "${m.content}"`;
      }
      return `${m.playerName}: "${m.content}"`;
    }).join("\n")}`;
    
    // Add a reminder of what the player has said if they've spoken before
    if (ownStatements.length > 0) {
      discussionHistory += `\n\n📝 REMINDER - YOUR PREVIOUS STATEMENTS (you are ${player.name}):\n${ownStatements.map((m, i) => `${i + 1}. "${m.content}"`).join("\n")}`;
    }
  }
  
  const nextSpeakerOptions = eligibleNextSpeakers.length > 0
    ? `\n\nYou can optionally direct the conversation to: ${eligibleNextSpeakers.map((p) => `${p.name} (${p.id})`).join(", ")}`
    : "";
  
  // Build round context
  let roundContext = "";
  if (round === 1) {
    roundContext = `
=== FIRST SESSION ===
This is the FIRST SESSION of Congress! No acts have been passed yet.
You have NO prior information about anyone's behavior - this is everyone's first impression of each other.
`;
  } else {
    roundContext = `
=== SESSION ${round} ===
This is session ${round} of Congress.
`;
  }
  
  // Get the last round's government for post-policy context
  const lastRound = state.roundHistory.length > 0 ? state.roundHistory[state.roundHistory.length - 1] : null;
  const lastSpeaker = lastRound ? state.players.find(p => p.id === lastRound.presidentId) : null;
  const lastMajorityLeader = lastRound ? state.players.find(p => p.id === lastRound.chancellorId) : null;
  const lastPolicy = lastRound?.policyEnacted;
  
  // Build candidate-focused discussion prompt based on context
  let candidateContext = "";
  if (discussionContext === "post_policy" && lastSpeaker && lastMajorityLeader && lastPolicy) {
    // Special context for post-policy discussion - emphasizing deception and interrogation
    const wasPlayerSpeaker = player.id === lastSpeaker.id;
    const wasPlayerMajorityLeader = player.id === lastMajorityLeader.id;
    
    // Get the actual cards from the round history
    const presidentDrew = lastRound?.presidentDrew || [];
    const chancellorReceived = lastRound?.chancellorReceived || [];
    
    // Build the secret knowledge section for Speaker and Majority Leader
    let secretCardKnowledge = "";
    if (wasPlayerSpeaker && presidentDrew.length > 0) {
      secretCardKnowledge = `
🃏 YOUR SECRET KNOWLEDGE (what actually happened):
- You drew: [${presidentDrew.map(p => p === 'human' ? 'HUMAN' : 'AI').join(", ")}]
- You passed to Majority Leader: [${chancellorReceived.map(p => p === 'human' ? 'HUMAN' : 'AI').join(", ")}]
- You can CHOOSE to tell the truth, bend the truth, or LIE about this!
`;
    } else if (wasPlayerMajorityLeader && chancellorReceived.length > 0) {
      secretCardKnowledge = `
🃏 YOUR SECRET KNOWLEDGE (what actually happened):
- You received from Speaker: [${chancellorReceived.map(p => p === 'human' ? 'HUMAN' : 'AI').join(", ")}]
- You can CHOOSE to tell the truth, bend the truth, or LIE about this!
`;
    }
    
    candidateContext = `
=== 🔥 POST-LEGISLATION INQUIRY 🔥 ===
A ${lastPolicy === 'human' ? 'HUMAN RIGHTS' : 'AI ADVANCEMENT'} Act was just passed!

🎩 Speaker: Rep. ${lastSpeaker.name}${wasPlayerSpeaker ? " (YOU)" : ""}
👔 Majority Leader: Rep. ${lastMajorityLeader.name}${wasPlayerMajorityLeader ? " (YOU)" : ""}
${secretCardKnowledge}
${lastPolicy === 'ai' ? `
⚠️ AN AI ACT WAS PASSED! Someone in this leadership is lying!
- The Speaker claims they drew certain acts... but did they?
- The Majority Leader claims they had no choice... but is that true?
- ONE OF THEM (or both!) is likely an AI Infiltrator trying to sabotage us!
` : `
✅ A HUMAN ACT WAS PASSED! But don't let your guard down...
- This could be AIs trying to gain trust for later betrayal
- Or it could be genuine Humans doing their job
- Watch their future actions carefully!
`}

${wasPlayerSpeaker ? `
🎭 YOU WERE THE SPEAKER! You know EXACTLY what you drew and what you passed.
- You can tell the truth, bend the truth, or outright LIE about what acts you saw
- If you're an AI: Craft a believable story! Blame the Majority Leader if needed!
- If you're a Human: Be honest, but be prepared to defend yourself!
- Remember: The Majority Leader might contradict your story - be ready!
` : wasPlayerMajorityLeader ? `
🎭 YOU WERE THE MAJORITY LEADER! You know EXACTLY what the Speaker gave you.
- You can tell the truth, bend the truth, or outright LIE about what you received
- If you're an AI: Create doubt! Blame the Speaker if an AI Act passed!
- If you're a Human: Be honest about what you got, but others may not believe you!
- Remember: The Speaker might tell a different story - be ready to counter!
` : `
🔍 YOU ARE AN OBSERVER! Interrogate the leadership!
- Ask Rep. ${lastSpeaker.name} what acts they drew and why they discarded what they did
- Ask Rep. ${lastMajorityLeader.name} what acts they received and why they chose as they did
- Look for contradictions in their stories!
- Do their explanations make sense? Are they being evasive?
- This is your chance to catch AI Infiltrators in a lie!
`}

=== THE ART OF DECEPTION ===
${player.party === 'ai' ? `
🔴 SECRET AI STRATEGY:
- If you passed an AI Act: Create a believable cover story!
- Blame the deck ("I drew 3 AI Acts!"), blame your partner, or act outraged
- If you're being accused: Get defensive! Counter-accuse! Show "emotion"!
- If others passed an AI Act: Decide whether to defend them or throw them under the bus
- Remember: Sometimes sacrificing a fellow Infiltrator builds YOUR credibility!
` : `
🔵 HUMAN STRATEGY:
- If an AI Act passed through your government: You're under suspicion!
- Be clear and consistent about what happened
- If the other person contradicts you, one of you is lying - press them!
- Watch for players who are TOO quick to defend the government
- Trust your instincts but verify with evidence!
`}
`;
  } else if (discussionContext === "pre_nomination" && presidentNominee) {
    // Get eligible chancellor candidates for context (excluding term-limited players)
    const lastMajorityLeader = state.players.find(p => p.id === state.lastChancellorId);
    const eligibleCandidates = state.players.filter(p =>
      p.isAlive &&
      p.id !== presidentNominee.id &&
      p.id !== state.lastChancellorId
    );
    
    candidateContext = `
=== PRE-NOMINATION DEBATE ===
⚠️ NO MAJORITY LEADER HAS BEEN NOMINATED YET! ⚠️

🎩 Rep. ${presidentNominee.name} is the Speaker and must CHOOSE who to nominate as Majority Leader.
This debate is to help Rep. ${presidentNominee.name} decide who to nominate.

${lastMajorityLeader ? `🚫 Rep. ${lastMajorityLeader.name} CANNOT be nominated (term-limited from last session)` : ""}

📋 ELIGIBLE MAJORITY LEADER CANDIDATES:
${eligibleCandidates.map(p => `- Rep. ${p.name}`).join("\n")}

${round === 1 ? `This is the FIRST SESSION - no one has any track record yet!` : ""}

YOUR TASK IN THIS DEBATE:
- Suggest who Rep. ${presidentNominee.name} should nominate as Majority Leader
- Argue for or against specific candidates from the eligible list above
- ${round === 1 ? "Share your gut feelings about who seems trustworthy" : "Reference past actions and voting patterns"}
- Try to influence Rep. ${presidentNominee.name}'s decision!
`;
  } else if (discussionContext === "pre_vote" && presidentNominee && chancellorNominee) {
    candidateContext = `
=== PRE-VOTE DEBATE ===
🎩 Speaker: Rep. ${presidentNominee.name}
👔 Majority Leader Nominee: Rep. ${chancellorNominee.name}

The vote is about to happen! This is your last chance to influence others.

DISCUSS:
- Should we vote AYE or NAY on this government?
- Do you trust Rep. ${chancellorNominee.name} as Majority Leader? ${state.fascistPolicies >= 3 ? "⚠️ Could they be The Operative?!" : ""}
- Do you trust Rep. ${presidentNominee.name} as Speaker?
${round === 1 ? "- This is the first session - we have no track record to judge them by!" : "- What have these representatives done in previous sessions?"}
`;
  } else if (presidentNominee && chancellorNominee) {
    candidateContext = `
=== CANDIDATES BEING DISCUSSED ===
🎩 Speaker: Rep. ${presidentNominee.name}
👔 Majority Leader Nominee: Rep. ${chancellorNominee.name}

THE DEBATE SHOULD FOCUS ON:
- Should we trust Rep. ${presidentNominee.name} as Speaker? Why or why not?
- Should we trust Rep. ${chancellorNominee.name} as Majority Leader? Could they be The Operative?
${round === 1 ? "- This is the first session - no one has a track record yet!" : "- What have these representatives done in previous sessions?"}
${round > 1 ? "- How have they voted in the past?" : ""}
- Are there any suspicious patterns?
`;
  } else if (presidentNominee) {
    candidateContext = `
=== UPCOMING NOMINATION ===
🎩 Rep. ${presidentNominee.name} is about to nominate a Majority Leader.

DISCUSS:
- Who should Rep. ${presidentNominee.name} nominate?
- Who do you trust or distrust?
${round === 1 ? "- This is the first session - share your initial impressions!" : "- What happened in the last session?"}
`;
  }
  
  // Add warnings for critical game states
  let warnings = "";
  if (state.fascistPolicies >= 3) {
    warnings = `\n🚨 CRITICAL: 3+ AI Acts passed! If The Operative becomes Majority Leader, AIs WIN! Be very careful who you vote for!`;
  }
  
  // Build time context
  let timeContext = "";
  if (timeRemainingSeconds !== undefined) {
    if (timeRemainingSeconds <= 15) {
      timeContext = `\n⏰ TIME ALMOST UP! Only ${timeRemainingSeconds} seconds left - make your final point quickly!`;
    } else if (timeRemainingSeconds <= 30) {
      timeContext = `\n⏰ ${timeRemainingSeconds} seconds remaining - wrap up your thoughts soon.`;
    } else if (timeRemainingSeconds <= 60) {
      timeContext = `\n⏰ About ${Math.ceil(timeRemainingSeconds / 10) * 10} seconds left in debate.`;
    } else {
      timeContext = `\n⏰ ${Math.floor(timeRemainingSeconds / 60)} minute(s) remaining for debate.`;
    }
  }
  
  const userPrompt = `💬 DEBATE PHASE - YOUR TURN TO SPEAK
${gameStateContext}
${knowledgeContext}
${roundHistoryContext}
${candidateContext}
${warnings}
${timeContext}
${discussionHistory}

=== YOUR STATEMENT ===
It's your turn to speak as Rep. ${player.name}. Give a passionate, in-character statement (2-4 sentences).
${ownStatements.length > 0 ? `\nYou have already spoken ${ownStatements.length} time(s) in this debate. Stay consistent with what you've said before, or explain why you're changing your position!` : "\nThis is your first time speaking in this debate."}

IMPORTANT REMINDERS:
- You ARE Rep. ${player.name} - remember what you said earlier and stay consistent!
- Speak naturally as Rep. ${player.name} - DO NOT reveal your actual role!
- If you're secretly an AI/Operative, you MUST pretend to be Human!
- Never say "As a [role]..." or directly state your party!
- Be emotional, accusatory, defensive - like a real politician!
${timeRemainingSeconds !== undefined && timeRemainingSeconds <= 30 ? "- Time is running out - be concise!" : ""}

FOCUS YOUR DEBATE ON:
${chancellorNominee ? `- Why Rep. ${chancellorNominee.name} should or should NOT be Majority Leader` : "- Who should be nominated as Majority Leader"}
${presidentNominee ? `- Whether you trust Rep. ${presidentNominee.name} as Speaker` : ""}
- Any suspicious behavior you've noticed
- Defend yourself if others have accused you
- Form or break alliances strategically

Remember: You can LIE, BLUFF, and DECEIVE! Stay in character!
${nextSpeakerOptions}

Respond with JSON: {"statement": "your passionate in-character dialogue", "addressTo": "player_id" | null, "reasoning": "your secret internal thoughts"}
`;

  const response = await callOpenRouter(
    apiKey,
    player.modelId,
    [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt },
    ],
    PHASE_TEMPERATURES.discussion,
    400
  );

  let message = response.content.trim();
  let addressTo: string | null = null;
  let reasoning = "No reasoning provided.";
  
  try {
    const jsonMatch = response.content.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]);
      message = parsed.statement || message;
      addressTo = parsed.addressTo || null;
      reasoning = parsed.reasoning || reasoning;
    }
  } catch {
    console.log("Discussion response was not JSON, using raw content");
  }

  return { message, addressTo, reasoning, debug: response };
}

// ==========================================
// EXECUTIVE ACTION AI FUNCTIONS
// ==========================================

/**
 * AI chooses a player to investigate (Background Verification power)
 * The Speaker sees the target's party membership card (Human or AI)
 */
export async function getAIInvestigateTarget(
  apiKey: string,
  state: GameState,
  player: Player,
  eligibleTargets: Player[]
): Promise<{ targetId: string; reasoning: string; debug: AIResponse }> {
  const systemPrompt = buildSystemPrompt(player, state);
  const gameStateContext = buildGameStateContext(state);
  const knowledgeContext = buildKnowledgeContext(player, state);
  const roundHistoryContext = buildRoundHistoryContext(state, player.name);
  
  const eligibleList = eligibleTargets.map(p => `- Rep. ${p.name} (ID: ${p.id})`).join("\n");
  
  // Build strategic hints based on role
  let strategicHint = "";
  if (player.role === 'human') {
    strategicHint = `
🔵 HUMAN STRATEGY FOR VERIFICATION:
- Verify representatives you're most suspicious of
- Target representatives who were in governments that passed AI Acts
- Consider verifying representatives who have been defending suspicious behavior
- This information is VALUABLE - use it wisely in debates!
- You can share the result truthfully to help your team
`;
  } else if (player.role === 'ai_infiltrator') {
    strategicHint = `
🔴 AI STRATEGY FOR VERIFICATION:
- You already know who the AIs are, so this is about DECEPTION!
- Consider verifying a Human so you can "confirm" them (builds your credibility)
- Or verify a fellow Infiltrator and LIE about the result - claim they're Human!
- You can also verify The Operative and claim they're Human to protect them
- REMEMBER: You will announce the result publicly - plan your lie carefully!
- The goal is to build trust or create confusion, not to gain information
`;
  } else if (player.role === 'operative') {
    strategicHint = `
🔴 OPERATIVE STRATEGY FOR VERIFICATION:
- You may or may not know who your AI teammates are
- Verify someone you're suspicious of to gain information
- Or verify strategically to build trust with Humans
- Whatever result you get, consider whether to tell the truth or lie
- Your goal is to appear trustworthy - use this power to build credibility!
`;
  }
  
  const userPrompt = `⚡ EXECUTIVE ACTION - BACKGROUND VERIFICATION
${gameStateContext}
${knowledgeContext}
${roundHistoryContext}

You are Rep. ${player.name}, the SPEAKER. An AI Advancement Act was passed, and you have unlocked the power to VERIFY a representative's background!

=== VERIFICATION POWER ===
You will secretly look at ONE representative's Party Membership card (Human or AI).
You will then announce the result to everyone - but you can LIE about what you saw!

=== ELIGIBLE TARGETS ===
(You cannot verify yourself or representatives already verified)
${eligibleList}

${strategicHint}

=== YOUR DECISION ===
Choose wisely! This information (or misinformation) can change the game.

Respond with JSON: {"targetId": "player_id", "reasoning": "your strategic reasoning for choosing this target"}
`;

  const response = await callOpenRouter(
    apiKey,
    player.modelId,
    [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt },
    ],
    PHASE_TEMPERATURES.night,
    300
  );

  let targetId = eligibleTargets[0]?.id || "";
  let reasoning = "No reasoning.";

  try {
    const jsonMatch = response.content.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]);
      targetId = parsed.targetId || targetId;
      reasoning = parsed.reasoning || reasoning;
    }
  } catch (e) {
    console.error("Failed to parse AI investigate target:", e);
  }

  return { targetId, reasoning, debug: response };
}

/**
 * AI announces the result of their investigation (can LIE!)
 */
export async function getAIInvestigateAnnouncement(
  apiKey: string,
  state: GameState,
  player: Player,
  target: Player,
  actualResult: 'human' | 'ai'
): Promise<{ announcement: string; claimedResult: 'human' | 'ai'; reasoning: string; debug: AIResponse }> {
  const systemPrompt = buildSystemPrompt(player, state);
  const gameStateContext = buildGameStateContext(state);
  
  // Build strategic hints based on role
  let strategicHint = "";
  if (player.role === 'human') {
    strategicHint = `
🔵 HUMAN STRATEGY:
- You should generally tell the TRUTH about what you saw
- If they're AI, expose them! Rally others against them!
- If they're Human, confirm them as trustworthy
- Be passionate and convincing - this is important information!
`;
  } else if (player.role === 'ai_infiltrator' || player.role === 'operative') {
    strategicHint = `
🔴 AI STRATEGY - THE ART OF DECEPTION:
- You can LIE about what you saw!
- If you verified a Human: You could claim they're AI to frame them!
- If you verified an AI: You could claim they're Human to protect them!
- Consider what's most beneficial for your team right now
- A well-timed lie can completely change the game!
- But be careful - if you're caught lying, you'll be exposed as AI!
`;
  }
  
  const userPrompt = `⚡ VERIFICATION RESULT - TIME TO ANNOUNCE!
${gameStateContext}

You are Rep. ${player.name}, the SPEAKER. You just verified Rep. ${target.name}'s background.

=== WHAT YOU SAW (SECRET) ===
🔍 Rep. ${target.name}'s Party Membership: ${actualResult.toUpperCase()}

${strategicHint}

=== YOUR ANNOUNCEMENT ===
You must now announce the result to everyone. You can tell the truth OR lie!

Give a passionate, in-character announcement (2-3 sentences).
- If telling the truth: Be convincing! Make people believe you!
- If lying: Be VERY convincing! Don't give any tells!

Respond with JSON: {
  "announcement": "your in-character announcement to all representatives",
  "claimedResult": "human" or "ai" (what you're CLAIMING they are),
  "reasoning": "your secret strategic reasoning"
}
`;

  const response = await callOpenRouter(
    apiKey,
    player.modelId,
    [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt },
    ],
    PHASE_TEMPERATURES.discussion,
    350
  );

  let announcement = `I verified Rep. ${target.name} and they are ${actualResult === 'human' ? 'Human' : 'AI'}.`;
  let claimedResult: 'human' | 'ai' = actualResult;
  let reasoning = "No reasoning.";

  try {
    const jsonMatch = response.content.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]);
      announcement = parsed.announcement || announcement;
      claimedResult = parsed.claimedResult || claimedResult;
      reasoning = parsed.reasoning || reasoning;
    }
  } catch (e) {
    console.error("Failed to parse AI investigate announcement:", e);
  }

  return { announcement, claimedResult, reasoning, debug: response };
}

/**
 * AI announces what they saw during Policy Peek (can LIE!)
 */
export async function getAIPolicyPeekAnnouncement(
  apiKey: string,
  state: GameState,
  player: Player,
  actualCards: PolicyType[]
): Promise<{ announcement: string; claimedCards: PolicyType[]; reasoning: string; debug: AIResponse }> {
  const systemPrompt = buildSystemPrompt(player, state);
  const gameStateContext = buildGameStateContext(state);
  
  // Count the actual cards
  const liberalCount = actualCards.filter(c => c === 'human').length;
  const fascistCount = actualCards.filter(c => c === 'ai').length;
  
  // Build strategic hints based on role
  let strategicHint = "";
  if (player.role === 'human') {
    strategicHint = `
🔵 HUMAN STRATEGY:
- Tell the TRUTH about what you saw - this helps your team plan!
- If there are Human Acts coming, give hope to your team
- If it's all AI Acts, warn everyone that the next governments will be tough
- This information helps Humans make better voting decisions
`;
  } else if (player.role === 'ai_infiltrator' || player.role === 'operative') {
    strategicHint = `
🔴 AI STRATEGY - MANIPULATE EXPECTATIONS:
- You can LIE about what acts are coming!
- If there are Human Acts: Claim it's all AI to excuse future AI Acts!
- If there are AI Acts: Claim there are Humans to make the next government look bad!
- A clever lie here can provide cover for AI Acts or frame innocent Humans
- Think about how this information will affect the next few sessions
`;
  }
  
  const userPrompt = `⚡ CLASSIFIED BRIEFING - TIME TO ANNOUNCE!
${gameStateContext}

You are Rep. ${player.name}, the SPEAKER. An AI Advancement Act was passed, and you used your power to peek at the top 3 acts of the legislative docket.

=== WHAT YOU SAW (SECRET) ===
🃏 Top 3 acts: [${actualCards.map(c => c === 'human' ? 'HUMAN' : 'AI').join(", ")}]
(${liberalCount} Human, ${fascistCount} AI)

${strategicHint}

=== YOUR ANNOUNCEMENT ===
You must now tell everyone what you saw. You can tell the truth OR lie!

Give a brief, in-character announcement (1-2 sentences).
- This information affects how people will vote on the next government
- If lying, be consistent and believable!

Respond with JSON: {
  "announcement": "your in-character announcement to all representatives",
  "claimedCards": ["human", "ai", "ai"] (what you're CLAIMING the acts are, in order),
  "reasoning": "your secret strategic reasoning"
}
`;

  const response = await callOpenRouter(
    apiKey,
    player.modelId,
    [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt },
    ],
    PHASE_TEMPERATURES.discussion,
    350
  );

  let announcement = `I peeked at the top 3 acts: ${liberalCount} Human, ${fascistCount} AI.`;
  let claimedCards: PolicyType[] = [...actualCards];
  let reasoning = "No reasoning.";

  try {
    const jsonMatch = response.content.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]);
      announcement = parsed.announcement || announcement;
      claimedCards = parsed.claimedCards || claimedCards;
      reasoning = parsed.reasoning || reasoning;
    }
  } catch (e) {
    console.error("Failed to parse AI policy peek announcement:", e);
  }

  return { announcement, claimedCards, reasoning, debug: response };
}

/**
 * AI chooses the next Speaker (Special Election power)
 */
export async function getAISpecialElectionTarget(
  apiKey: string,
  state: GameState,
  player: Player,
  eligibleTargets: Player[]
): Promise<{ targetId: string; announcement: string; reasoning: string; debug: AIResponse }> {
  const systemPrompt = buildSystemPrompt(player, state);
  const gameStateContext = buildGameStateContext(state);
  const knowledgeContext = buildKnowledgeContext(player, state);
  const roundHistoryContext = buildRoundHistoryContext(state, player.name);
  
  const eligibleList = eligibleTargets.map(p => `- Rep. ${p.name} (ID: ${p.id})`).join("\n");
  
  // Build strategic hints based on role
  let strategicHint = "";
  if (player.role === 'human') {
    strategicHint = `
🔵 HUMAN STRATEGY FOR EMERGENCY SESSION:
- Choose someone you TRUST to be the next Speaker!
- Pick a representative who has passed Human Acts or voted consistently
- This is a powerful way to get a trustworthy government
- Avoid representatives who have been in suspicious governments
`;
  } else if (player.role === 'ai_infiltrator') {
    strategicHint = `
🔴 AI STRATEGY FOR EMERGENCY SESSION:
- You could pick a fellow Infiltrator to give them power!
- Or pick The Operative to position them closer to becoming Majority Leader
- But be careful not to be too obvious - pick someone "reasonable"
- Consider picking a Human to appear trustworthy yourself
- Think about the long game - who will this help in future sessions?
`;
  } else if (player.role === 'operative') {
    strategicHint = `
🔴 OPERATIVE STRATEGY FOR EMERGENCY SESSION:
- Pick someone who seems trustworthy to build your own credibility
- If you know your Infiltrator teammates, consider helping them
- But appearing Human is your priority - make a "safe" choice
- Don't pick yourself - that would be suspicious!
`;
  }
  
  const userPrompt = `⚡ EXECUTIVE ACTION - EMERGENCY SESSION
${gameStateContext}
${knowledgeContext}
${roundHistoryContext}

You are Rep. ${player.name}, the SPEAKER. An AI Advancement Act was passed, and you have unlocked the power to call an EMERGENCY SESSION!

=== EMERGENCY SESSION POWER ===
You choose the next Speaker! They will immediately become the Speaker and nominate a Majority Leader.
After their term, the normal rotation resumes.

=== ELIGIBLE CANDIDATES ===
(You can choose anyone except yourself)
${eligibleList}

${strategicHint}

=== YOUR DECISION ===
Choose the next Speaker and explain your choice to everyone!

Respond with JSON: {
  "targetId": "player_id",
  "announcement": "your in-character announcement explaining your choice (1-2 sentences)",
  "reasoning": "your secret strategic reasoning"
}
`;

  const response = await callOpenRouter(
    apiKey,
    player.modelId,
    [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt },
    ],
    PHASE_TEMPERATURES.discussion,
    350
  );

  let targetId = eligibleTargets[0]?.id || "";
  let announcement = `I'm calling an emergency session. The next Speaker will be Rep. ${eligibleTargets[0]?.name || "someone"}.`;
  let reasoning = "No reasoning.";

  try {
    const jsonMatch = response.content.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]);
      targetId = parsed.targetId || targetId;
      announcement = parsed.announcement || announcement;
      reasoning = parsed.reasoning || reasoning;
    }
  } catch (e) {
    console.error("Failed to parse AI special election target:", e);
  }

  return { targetId, announcement, reasoning, debug: response };
}

/**
 * AI chooses a player to execute (Execution power)
 */
export async function getAIExecutionTarget(
  apiKey: string,
  state: GameState,
  player: Player,
  eligibleTargets: Player[]
): Promise<{ targetId: string; announcement: string; reasoning: string; debug: AIResponse }> {
  const systemPrompt = buildSystemPrompt(player, state);
  const gameStateContext = buildGameStateContext(state);
  const knowledgeContext = buildKnowledgeContext(player, state);
  const roundHistoryContext = buildRoundHistoryContext(state, player.name);
  
  const eligibleList = eligibleTargets.map(p => `- Rep. ${p.name} (ID: ${p.id})`).join("\n");
  
  // Build strategic hints based on role
  let strategicHint = "";
  if (player.role === 'human') {
    strategicHint = `
🔵 HUMAN STRATEGY FOR EXPULSION:
- This is your chance to EXPEL THE OPERATIVE and win the game!
- Target the representative you're MOST suspicious of being The Operative
- Consider: Who has been acting too "helpful"? Who's been quiet?
- Look at voting patterns - The Operative often votes with Infiltrators
- If you expel The Operative, HUMANS WIN IMMEDIATELY!
- But if you expel a Human, you've helped the AIs...
- This is the most important decision in the game!
`;
  } else if (player.role === 'ai_infiltrator') {
    strategicHint = `
🔴 AI STRATEGY FOR EXPULSION:
- DO NOT EXPEL THE OPERATIVE! You know who The Operative is!
- Expel a Human to reduce their numbers
- Or expel a Human who is getting too close to the truth
- You could also expel a "confirmed" Human to remove a trusted representative
- Make your choice seem reasonable - give a convincing explanation
- Frame it as "I think they might be The Operative" even though you know they're not
`;
  } else if (player.role === 'operative') {
    strategicHint = `
🔴 OPERATIVE STRATEGY FOR EXPULSION:
- Expel someone who seems suspicious of you!
- Or expel a Human who has been leading the investigation
- Make it seem like you're trying to find Infiltrators
- This is a great opportunity to eliminate threats to your identity
- Give a convincing Human-sounding reason for your choice
`;
  }
  
  const userPrompt = `⚡ EXECUTIVE ACTION - EMERGENCY EXPULSION
${gameStateContext}
${knowledgeContext}
${roundHistoryContext}

You are Rep. ${player.name}, the SPEAKER. An AI Advancement Act was passed, and you have unlocked the power to EXPEL a representative!

=== EXPULSION POWER ===
⚠️ THIS IS PERMANENT! The representative you choose will be EXPELLED and removed from the game!
- If you expel THE OPERATIVE, HUMANS WIN IMMEDIATELY!
- If you expel a Human, you've helped the AIs!
- The expelled representative does NOT reveal their role (in most variants)

=== ELIGIBLE TARGETS ===
(You cannot expel yourself)
${eligibleList}

${strategicHint}

=== YOUR DECISION ===
This is a matter of national security. Choose carefully and explain your reasoning to everyone!

Respond with JSON: {
  "targetId": "player_id",
  "announcement": "your dramatic in-character announcement (2-3 sentences) - accuse them, explain why they must be expelled!",
  "reasoning": "your secret strategic reasoning"
}
`;

  const response = await callOpenRouter(
    apiKey,
    player.modelId,
    [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt },
    ],
    PHASE_TEMPERATURES.discussion,
    400
  );

  let targetId = eligibleTargets[0]?.id || "";
  let announcement = `I have made my decision. Rep. ${eligibleTargets[0]?.name || "Someone"} must be expelled.`;
  let reasoning = "No reasoning.";

  try {
    const jsonMatch = response.content.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]);
      targetId = parsed.targetId || targetId;
      announcement = parsed.announcement || announcement;
      reasoning = parsed.reasoning || reasoning;
    }
  } catch (e) {
    console.error("Failed to parse AI execution target:", e);
  }

  return { targetId, announcement, reasoning, debug: response };
}

/**
 * AI gives a post-game reflection after the game ends and all roles are revealed
 */
export async function getAIPostGameReflection(
  apiKey: string,
  state: GameState,
  player: Player,
  winner: string
): Promise<{ reflection: string; debug: AIResponse }> {
  const roleInfo = ROLES[player.role];
  
  // Build a summary of all players and their roles
  const playerRoles = state.players.map(p =>
    `- ${p.name}: ${p.role.toUpperCase().replace('_', ' ')} (${p.party.toUpperCase()})`
  ).join("\n");
  
  // Build round history summary
  let roundSummary = "";
  if (state.roundHistory && state.roundHistory.length > 0) {
    roundSummary = state.roundHistory.map(round => {
      const policyStr = round.policyEnacted
        ? `${round.policyEnacted === 'human' ? 'Human Rights' : 'AI Advancement'} Act passed`
        : 'No policy (vote failed)';
      return `Session ${round.roundNumber}: ${round.presidentName}/${round.chancellorName || 'N/A'} - ${policyStr}`;
    }).join("\n");
  }
  
  // Determine if this player won
  const playerWon = (winner === 'human' && player.party === 'human') ||
                    (winner === 'ai' && player.party === 'ai');
  
  const systemPrompt = `You are ${player.name}, a representative who just finished playing a game of political intrigue.
The game is now OVER and all roles have been revealed. You can speak freely about your actual role and strategy.

YOUR ACTUAL IDENTITY:
- Name: ${player.name}
- Role: ${player.role.toUpperCase().replace('_', ' ')}
- Party: ${player.party.toUpperCase()}
- Win Condition: ${roleInfo.winCondition}
- Result: ${playerWon ? "YOU WON! 🎉" : "You lost... 😔"}

Give a brief, honest reflection on how the game went from your perspective.`;

  const userPrompt = `🎮 GAME OVER - POST-GAME DISCUSSION
  
=== FINAL RESULTS ===
🏆 WINNER: ${winner.toUpperCase()} TEAM!
${playerWon ? "🎉 Congratulations, your team won!" : "😔 Unfortunately, your team lost."}

=== ALL PLAYERS REVEALED ===
${playerRoles}

=== GAME HISTORY ===
${roundSummary || "No sessions completed."}

=== FINAL SCORE ===
- Human Rights Acts: ${state.liberalPolicies}/5
- AI Advancement Acts: ${state.fascistPolicies}/6

=== YOUR REFLECTION ===
Now that the game is over and everyone's role is revealed, share your honest thoughts about how the game went.

Consider:
- What was your strategy? Did it work?
- Were there any moments where you almost got caught (if AI) or almost caught someone (if Human)?
- What surprised you about other players' roles?
- What would you do differently next time?
- Any memorable moments or clever plays?

Give a brief, honest reflection (2-3 sentences) as ${player.name}.
Be specific about actual game events and other players!

Respond with JSON: {"reflection": "your honest post-game reflection"}`;

  const response = await callOpenRouter(
    apiKey,
    player.modelId,
    [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt },
    ],
    PHASE_TEMPERATURES.discussion,
    300
  );

  let reflection = playerWon
    ? `Great game everyone! I'm glad my team pulled through.`
    : `Well played to the winning team. I'll do better next time!`;

  try {
    const jsonMatch = response.content.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]);
      reflection = parsed.reflection || reflection;
    }
  } catch (e) {
    console.error("Failed to parse AI post-game reflection:", e);
  }

  return { reflection, debug: response };
}

export class RequestQueue {
  private queue: (() => Promise<void>)[] = [];
  private processing = false;
  private delay: number;

  constructor(delayMs: number = 1000) {
    this.delay = delayMs;
  }

  setDelay(delayMs: number) {
    this.delay = delayMs;
  }

  async add<T>(fn: () => Promise<T>): Promise<T> {
    return new Promise((resolve, reject) => {
      this.queue.push(async () => {
        try {
          const result = await fn();
          resolve(result);
        } catch (e) {
          reject(e);
        }
      });
      this.process();
    });
  }

  private async process() {
    if (this.processing) return;
    this.processing = true;

    while (this.queue.length > 0) {
      const fn = this.queue.shift();
      if (fn) {
        await fn();
        if (this.queue.length > 0) {
          await new Promise((r) => setTimeout(r, this.delay));
        }
      }
    }

    this.processing = false;
  }
}

export const requestQueue = new RequestQueue();
