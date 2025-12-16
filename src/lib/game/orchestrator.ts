import { GameState, Player, ChatMessage, PolicyType, RoundHistory, ExecutiveActionType } from "@/types/game";
import { RoleName, ROLES, PartyMembership } from "@/types/roles";
import { GameSettings } from "@/types/settings";
import { HumanInputRequest, HumanInputResponse, isHumanPlayer, getHumanPlayer } from "@/types/human-input";
import {
  getAIIntroduction,
  getAINomination,
  getAIVote,
  getAIPresidentDiscard,
  getAIChancellorDiscard,
  getAIDiscussionResponse,
  getAINominationExplanation,
  getAIInvestigateTarget,
  getAIInvestigateAnnouncement,
  getAIPolicyPeekAnnouncement,
  getAISpecialElectionTarget,
  getAIExecutionTarget,
  getAIPostGameReflection,
  getAIPresidentDiscardExplanation,
  getAIChancellorDiscardExplanation,
  requestQueue
} from "@/lib/ai/openrouter";
import { addDebugLog } from "@/lib/debug";
import { delay } from "@/lib/utils";
import { isEligibleChancellor, checkWinCondition, getExecutiveAction } from "./rules";
import { drawPolicies, shuffleDeck } from "./deck";

export interface GameOrchestrator {
  onPhaseChange: (phase: string) => void;
  onMessage: (playerId: string, playerName: string, content: string, type: "statement" | "vote" | "system") => void;
  onUpdateState: (updates: Partial<GameState>) => void;
  onGameEnd: (winner: string, winningPlayers: string[]) => void;
  onTimerUpdate?: (time: number) => void;
  waitForTTS?: () => Promise<void>;
  requestHumanInput: <T extends HumanInputResponse>(request: HumanInputRequest) => Promise<T>;
  checkHumanRequestToSpeak?: () => boolean;
}

// Helper to update local state and notify UI
type StateUpdater = (updates: Partial<GameState>) => void;

export async function runIntroductionPhase(
  initialState: GameState,
  callbacks: GameOrchestrator,
  apiKey?: string
): Promise<void> {
  let state = { ...initialState };
  callbacks.onPhaseChange("introduction");
  callbacks.onMessage("system", "System", "🎤 The 118th Congress is convening. Representatives will now introduce themselves.", "system");
  
  await delay(2000);

  for (const player of state.players) {
    let introduction = `I am Rep. ${player.name}.`;
    
    if (isHumanPlayer(player.modelId)) {
      // Human player introduction
      const response = await callbacks.requestHumanInput<{ statement: string }>({
        type: 'discussion',
        playerId: player.id,
        playerName: player.name,
        context: 'pre_nomination', // Use pre_nomination context for intro
        timeRemainingSeconds: 60
      });
      introduction = response.statement || introduction;
    } else if (!apiKey) {
      await delay(1000);
      introduction = `I am Rep. ${player.name}, and I look forward to serving.`;
    } else {
      const result = await requestQueue.add(() =>
        getAIIntroduction(apiKey, state, player)
      );
      introduction = result.introduction;
      
      addDebugLog({
        type: "discussion",
        playerName: player.name,
        modelId: player.modelId,
        prompt: "Introduction",
        response: result.debug.content,
        actionDescription: `🎤 ${player.name} introduced themselves: "${introduction}"`,
        tokens: result.debug.usage ? {
          prompt: result.debug.usage.promptTokens,
          completion: result.debug.usage.completionTokens,
          total: result.debug.usage.totalTokens
        } : undefined,
        responseTime: result.debug.responseTime
      });
    }
    
    callbacks.onMessage(player.id, player.name, introduction, "statement");
    
    // Update state with introduction
    const newIntroductions = {
      ...state.introductions,
      [player.id]: introduction
    };
    
    state = {
      ...state,
      introductions: newIntroductions
    };
    
    callbacks.onUpdateState({ introductions: newIntroductions });
    
    if (callbacks.waitForTTS) {
      await callbacks.waitForTTS();
    } else {
      await delay(2000);
    }
  }
  
  callbacks.onMessage("system", "System", "🎤 Introductions complete. The first session will now begin.", "system");
  await delay(2000);
}

export async function runDiscussionPhase(
  state: GameState,
  settings: GameSettings,
  callbacks: GameOrchestrator,
  apiKey?: string,
  duration: number = 120,
  roundNumber: number = 1,
  discussionContext?: "pre_nomination" | "post_nomination" | "pre_vote" | "post_policy"
): Promise<{ playerName: string; content: string }[]> {
  let startTime = Date.now();
  let timeElapsed = 0;
  const durationMs = duration * 1000;
  
  // Customize message based on context
  let contextMessage = "💬 Floor Debate Started!";
  if (discussionContext === "pre_nomination") {
    contextMessage = roundNumber === 1
      ? "💬 First Session! Discuss initial strategy before the nomination."
      : "💬 Pre-Nomination Debate! Who should be Majority Leader?";
  } else if (discussionContext === "pre_vote") {
    contextMessage = "💬 Pre-Vote Debate! Last chance to influence the confirmation.";
  } else if (discussionContext === "post_policy") {
    contextMessage = "🔥 POST-LEGISLATION INQUIRY! Question the leadership about the act passed!";
  }
  callbacks.onMessage("system", "System", `${contextMessage} (${duration}s)`, "system");
  
  const alivePlayers = state.players.filter(p => p.isAlive);
  let currentSpeaker = alivePlayers[Math.floor(Math.random() * alivePlayers.length)];
  const discussionHistory: { playerName: string; content: string }[] = [];
  
  while (timeElapsed < durationMs) {
    const remainingSeconds = Math.max(0, Math.ceil((durationMs - timeElapsed) / 1000));
    if (callbacks.onTimerUpdate) callbacks.onTimerUpdate(remainingSeconds);
    
    const eligibleNextSpeakers = state.players.filter(p => p.id !== currentSpeaker.id && p.isAlive);
    
    let response: string;
    let addressTo: string | null = null;
    
    if (isHumanPlayer(currentSpeaker.modelId)) {
      // Human player turn
      // Pause timer logic: capture start time of human interaction
      const humanInputStartTime = Date.now();
      
      const humanResponse = await callbacks.requestHumanInput<{ statement: string; pass?: boolean }>({
        type: 'discussion',
        playerId: currentSpeaker.id,
        playerName: currentSpeaker.name,
        context: discussionContext || 'pre_nomination',
        timeRemainingSeconds: remainingSeconds
      });
      
      // Adjust start time to effectively pause the timer during human input
      const humanInputDuration = Date.now() - humanInputStartTime;
      startTime += humanInputDuration;
      
      if (humanResponse.pass) {
        // If human passes, just skip adding a message
        response = "";
      } else {
        response = humanResponse.statement || "...";
      }
      addressTo = null; // Human addressing not implemented yet in UI
    } else if (!apiKey) {
      await delay(1000);
      response = "Processing... (Mock)";
      addressTo = null;
    } else {
      const result = await requestQueue.add(() =>
        getAIDiscussionResponse(apiKey, state, currentSpeaker, roundNumber, discussionHistory, eligibleNextSpeakers, remainingSeconds, discussionContext)
      );
      response = result.message;
      addressTo = result.addressTo;
      
      // Add debug log for discussion
      addDebugLog({
        type: "discussion",
        playerName: currentSpeaker.name,
        modelId: currentSpeaker.modelId,
        prompt: `Discussion (${discussionContext || "general"}) - Round ${roundNumber}`,
        response: result.debug.content,
        reasoning: result.reasoning,
        actionDescription: `💬 ${currentSpeaker.name} said: "${response}"${addressTo ? ` (addressed to ${state.players.find(p => p.id === addressTo)?.name})` : ""}`,
        tokens: result.debug.usage ? {
          prompt: result.debug.usage.promptTokens,
          completion: result.debug.usage.completionTokens,
          total: result.debug.usage.totalTokens
        } : undefined,
        responseTime: result.debug.responseTime
      });
    }
    
    if (response) {
      callbacks.onMessage(currentSpeaker.id, currentSpeaker.name, response, "statement");
      discussionHistory.push({ playerName: currentSpeaker.name, content: response });
    }
    discussionHistory.push({ playerName: currentSpeaker.name, content: response });
    
    // Wait for TTS to finish speaking if enabled, otherwise use fixed delay
    if (callbacks.waitForTTS) {
      await callbacks.waitForTTS();
    } else {
      await delay(3000); // Read time
    }
    
    timeElapsed = Date.now() - startTime;
    
    // Determine next speaker
    let nextSpeaker: Player | undefined;
    
    // Check if human requested to speak
    if (callbacks.checkHumanRequestToSpeak?.()) {
      const humanPlayer = getHumanPlayer(state.players);
      if (humanPlayer && humanPlayer.id !== currentSpeaker.id) {
        nextSpeaker = humanPlayer;
      }
    }
    
    if (!nextSpeaker && addressTo) {
      nextSpeaker = state.players.find(p => p.id === addressTo);
    }
    
    // If no valid addressTo or player not found, pick randomly from eligible speakers
    if (!nextSpeaker) {
      nextSpeaker = eligibleNextSpeakers[Math.floor(Math.random() * eligibleNextSpeakers.length)];
    }
    
    currentSpeaker = nextSpeaker;
  }
  
  callbacks.onMessage("system", "System", "⏰ Debate adjourned.", "system");
  
  return discussionHistory;
}

export interface ElectionResult {
  passed: boolean;
  presidentId: string;
  presidentName: string;
  chancellorId: string | null;
  chancellorName: string | null;
  votes: Record<string, boolean>;
  chaosOccurred?: boolean; // True if this failed election triggered chaos (3rd failed vote)
  operativeElected?: boolean; // True if The Operative was elected as Chancellor after 3+ AI policies
}

export async function runElection(
  state: GameState,
  updateState: StateUpdater,
  settings: GameSettings,
  callbacks: GameOrchestrator,
  apiKey?: string,
  roundNumber: number = 1
): Promise<ElectionResult> {
  callbacks.onPhaseChange("election_nomination");
  
  const president = state.players.find(p => p.id === state.presidentNomineeId);
  if (!president) throw new Error("No Speaker nominee");
  
  // Announce the round and presidential candidate
  const roundAnnouncement = roundNumber === 1
    ? `🏛️ FIRST SESSION! ${president.name} is the Speaker. No prior legislation has been passed.`
    : `🏛️ Session ${roundNumber}! ${president.name} is the Speaker.`;
  callbacks.onMessage("system", "System", roundAnnouncement, "system");
  
  // Pre-nomination discussion - let players discuss who should be nominated
  const preNominationHistory = await runDiscussionPhase(
    state,
    settings,
    callbacks,
    apiKey,
    roundNumber === 1 ? 60 : 30, // Longer discussion for first round
    roundNumber,
    "pre_nomination"
  );
  
  // Nomination
  const eligibleChancellors = state.players.filter(p =>
    p.id !== president.id && isEligibleChancellor(state, p.id)
  );
  
  let nomineeId: string;
  
  if (isHumanPlayer(president.modelId)) {
    // Human nomination
    const response = await callbacks.requestHumanInput<{ nomineeId: string }>({
      type: 'nomination',
      playerId: president.id,
      playerName: president.name,
      eligiblePlayers: eligibleChancellors.map(p => ({ id: p.id, name: p.name }))
    });
    nomineeId = response.nomineeId;
  } else if (!apiKey) {
    await delay(1000);
    nomineeId = eligibleChancellors[Math.floor(Math.random() * eligibleChancellors.length)].id;
  } else {
    const result = await requestQueue.add(() =>
      getAINomination(apiKey, state, president, eligibleChancellors, roundNumber, preNominationHistory)
    );
    nomineeId = result.nomineeId;
    
    const nomineeName = state.players.find(p => p.id === nomineeId)?.name || nomineeId;
    
    // Add debug log for nomination
    addDebugLog({
      type: "vote",
      playerName: president.name,
      modelId: president.modelId,
      prompt: `Nomination - Round ${roundNumber} - Eligible: ${eligibleChancellors.map(p => p.name).join(", ")}`,
      response: result.debug.content,
      reasoning: result.reasoning,
      actionDescription: `🎩 ${president.name} (${president.role}/${president.party}) nominated ${nomineeName} for Majority Leader`,
      tokens: result.debug.usage ? {
        prompt: result.debug.usage.promptTokens,
        completion: result.debug.usage.completionTokens,
        total: result.debug.usage.totalTokens
      } : undefined,
      responseTime: result.debug.responseTime
    });
  }
  
  const chancellorNominee = state.players.find(p => p.id === nomineeId);
  if (!chancellorNominee) throw new Error("Invalid Majority Leader nominee");
  
  updateState({ chancellorNomineeId: nomineeId });
  
  // Get nomination explanation from the president
  let nominationExplanation = `I nominate ${chancellorNominee.name} for Majority Leader.`;
  
  if (isHumanPlayer(president.modelId)) {
    // Ask human for explanation (optional, can reuse discussion modal)
    // For now, we'll skip explicit explanation step for human to keep flow fast,
    // or we could add a "reasoning" field to the nomination modal later.
    // The human can explain in the pre-vote discussion.
  } else if (apiKey) {
    const explanationResult = await requestQueue.add(() =>
      getAINominationExplanation(apiKey, state, president, chancellorNominee, roundNumber)
    );
    nominationExplanation = `I nominate ${chancellorNominee.name} for Majority Leader. ${explanationResult.explanation}`;
    
    // Add debug log for nomination explanation
    addDebugLog({
      type: "discussion",
      playerName: president.name,
      modelId: president.modelId,
      prompt: `Nomination Explanation - Why nominate ${chancellorNominee.name}?`,
      response: explanationResult.debug.content,
      actionDescription: `🗣️ ${president.name} explained nomination: "${explanationResult.explanation}"`,
      tokens: explanationResult.debug.usage ? {
        prompt: explanationResult.debug.usage.promptTokens,
        completion: explanationResult.debug.usage.completionTokens,
        total: explanationResult.debug.usage.totalTokens
      } : undefined,
      responseTime: explanationResult.debug.responseTime
    });
  }
  
  callbacks.onMessage(president.id, president.name, nominationExplanation, "statement");
  
  // Wait for TTS to finish speaking the nomination explanation
  if (callbacks.waitForTTS) {
    await callbacks.waitForTTS();
  }
  
  // Pre-vote discussion - short discussion before voting
  const preVoteHistory = await runDiscussionPhase(
    { ...state, chancellorNomineeId: nomineeId }, // Pass updated state with nominee
    settings,
    callbacks,
    apiKey,
    30, // Short pre-vote discussion
    roundNumber,
    "pre_vote"
  );
  
  // Voting
  callbacks.onPhaseChange("election_voting");
  callbacks.onMessage("system", "System", "🗳️ All representatives will now vote to confirm or reject this government.", "system");
  
  const votes: Record<string, boolean> = {};
  const votePromises = state.players.filter(p => p.isAlive).map(async (player) => {
    if (isHumanPlayer(player.modelId)) {
      const response = await callbacks.requestHumanInput<{ vote: boolean }>({
        type: 'vote',
        playerId: player.id,
        playerName: player.name,
        presidentName: president.name,
        chancellorName: chancellorNominee.name,
        fascistPolicies: state.fascistPolicies
      });
      return { playerId: player.id, vote: response.vote, reasoning: "Human vote" };
    }
    
    if (!apiKey) {
      await delay(500);
      return { playerId: player.id, vote: Math.random() > 0.3, reasoning: "Mock vote" };
    }
    const result = await requestQueue.add(() =>
      getAIVote(apiKey, state, player, president, chancellorNominee, preVoteHistory)
    );
    
    // Add debug log for each vote
    addDebugLog({
      type: "vote",
      playerName: player.name,
      modelId: player.modelId,
      prompt: `Vote on ${president.name}/${chancellorNominee.name} government`,
      response: result.debug.content,
      reasoning: result.reasoning,
      actionDescription: `🗳️ ${player.name} (${player.role}/${player.party}) voted ${result.vote ? "AYE ✅" : "NAY ❌"} on ${president.name}/${chancellorNominee.name}`,
      tokens: result.debug.usage ? {
        prompt: result.debug.usage.promptTokens,
        completion: result.debug.usage.completionTokens,
        total: result.debug.usage.totalTokens
      } : undefined,
      responseTime: result.debug.responseTime
    });
    
    return { playerId: player.id, vote: result.vote, reasoning: result.reasoning };
  });
  
  const results = await Promise.all(votePromises);
  results.forEach(r => votes[r.playerId] = r.vote);
  
  updateState({ votes });
  
  // Reveal votes - NO TTS for Ja/Nein, just display them quickly
  let jaCount = 0;
  for (const r of results) {
    const voteStr = r.vote ? "Aye!" : "Nay!";
    if (r.vote) jaCount++;
    callbacks.onMessage(r.playerId, state.players.find(p => p.id === r.playerId)?.name || "", voteStr, "vote");
    await delay(300); // Quick delay between vote reveals, no TTS waiting
  }
  
  const passed = jaCount > state.players.filter(p => p.isAlive).length / 2;
  
  const electionResult: ElectionResult = {
    passed,
    presidentId: president.id,
    presidentName: president.name,
    chancellorId: chancellorNominee.id,
    chancellorName: chancellorNominee.name,
    votes
  };
  
  if (passed) {
    callbacks.onMessage("system", "System", "✅ Confirmed! Government is now in session.", "system");
    
    // Check for Operative win - return flag so runGame can handle post-game discussion
    if (state.fascistPolicies >= 3 && chancellorNominee.role === 'operative') {
      callbacks.onMessage("system", "System", "🔴 THE OPERATIVE HAS BEEN ELECTED MAJORITY LEADER! AI WINS!", "system");
      return { ...electionResult, operativeElected: true };
    }
    
    updateState({
      presidentId: president.id,
      chancellorId: chancellorNominee.id,
      electionTracker: 0,
      votes: {},
      rejectedChancellorNomineeIds: []
    });
    return electionResult;
  } else {
    // Calculate new election tracker value
    const newElectionTracker = state.electionTracker + 1;
    
    callbacks.onMessage("system", "System", `❌ Rejected. Gridlock Tracker: ${newElectionTracker}/3`, "system");
    updateState({
      electionTracker: newElectionTracker,
      votes: {},
      chancellorNomineeId: null, // Clear chancellor nominee after failed election
      rejectedChancellorNomineeIds: [...(state.rejectedChancellorNomineeIds || []), chancellorNominee.id]
    });
    
    // Check if we've reached 3 failed elections (CHAOS!)
    if (newElectionTracker >= 3) {
      callbacks.onMessage("system", "System", "⚠️ GRIDLOCK! Three failed confirmations! The top act is passed automatically!", "system");
      // Enact top policy
      let deck = [...state.drawPile];
      if (deck.length < 1) {
        deck = shuffleDeck([...deck, ...state.discardPile]);
        updateState({ drawPile: deck, discardPile: [] });
      }
      const { drawn, remaining } = drawPolicies(deck, 1);
      const policy = drawn[0];
      updateState({
        drawPile: remaining,
        liberalPolicies: policy === 'human' ? state.liberalPolicies + 1 : state.liberalPolicies,
        fascistPolicies: policy === 'ai' ? state.fascistPolicies + 1 : state.fascistPolicies,
        electionTracker: 0,
        // Reset term limits after chaos - anyone can be nominated
        lastPresidentId: null,
        lastChancellorId: null,
        rejectedChancellorNomineeIds: []
      });
      callbacks.onMessage("system", "System", `📜 A ${policy === 'human' ? 'Human Rights' : 'AI Advancement'} Act is passed by Gridlock! Term limits are reset.`, "system");
      
      // After chaos, return with a flag indicating chaos occurred
      return { ...electionResult, chaosOccurred: true };
    }
    
    // No chaos - president stays the same, will try again with new chancellor
    return { ...electionResult, chaosOccurred: false };
  }
}

export interface LegislativeSessionResult {
  enacted: PolicyType | null;
  presidentDrew: PolicyType[];
  presidentPassed: PolicyType[];
}

export async function runLegislativeSession(
  state: GameState,
  updateState: StateUpdater,
  settings: GameSettings,
  callbacks: GameOrchestrator,
  apiKey?: string
): Promise<LegislativeSessionResult> {
  callbacks.onPhaseChange("legislative_president");
  
  const president = state.players.find(p => p.id === state.presidentId);
  const chancellor = state.players.find(p => p.id === state.chancellorId);
  
  if (!president || !chancellor) {
    console.error("Missing Speaker or Majority Leader in legislative session", state);
    return { enacted: null, presidentDrew: [], presidentPassed: [] };
  }
  
  // Draw 3
  let deck = [...state.drawPile];
  if (deck.length < 3) {
    deck = shuffleDeck([...deck, ...state.discardPile]);
    updateState({ drawPile: deck, discardPile: [] });
    callbacks.onMessage("system", "System", "Refilling legislative docket...", "system");
  }
  
  const { drawn, remaining } = drawPolicies(deck, 3);
  updateState({ drawPile: remaining, presidentHand: drawn });
  
  callbacks.onMessage("system", "System", `${president.name} reviews classified legislation...`, "system");
  await delay(1000);
  
  // President Discard
  let pDiscardIndex = 0;
  let pReasoning = "Random choice";
  
  if (isHumanPlayer(president.modelId)) {
    const response = await callbacks.requestHumanInput<{ discardIndex: number }>({
      type: 'president_discard',
      playerId: president.id,
      playerName: president.name,
      policies: drawn,
      chancellorName: chancellor.name
    });
    pDiscardIndex = response.discardIndex;
    pReasoning = "Human choice";
  } else if (apiKey) {
    const result = await requestQueue.add(() =>
      getAIPresidentDiscard(apiKey, state, president, drawn)
    );
    pDiscardIndex = result.discardIndex;
    pReasoning = result.reasoning;
    
    // Add debug log for president discard
    addDebugLog({
      type: "night",
      playerName: president.name,
      modelId: president.modelId,
      prompt: `Speaker Discard - Drew: [${drawn.join(", ")}]`,
      response: result.debug.content,
      reasoning: result.reasoning,
      actionDescription: `🎩 ${president.name} (${president.role}/${president.party}) drew [${drawn.map(p => p.toUpperCase()).join(", ")}] and discarded ${drawn[pDiscardIndex].toUpperCase()}, passing [${drawn.filter((_, i) => i !== pDiscardIndex).map(p => p.toUpperCase()).join(", ")}] to Majority Leader`,
      tokens: result.debug.usage ? {
        prompt: result.debug.usage.promptTokens,
        completion: result.debug.usage.completionTokens,
        total: result.debug.usage.totalTokens
      } : undefined,
      responseTime: result.debug.responseTime
    });
  } else {
    pDiscardIndex = Math.floor(Math.random() * 3);
  }
  
  const toChancellor = drawn.filter((_, i) => i !== pDiscardIndex);
  const pDiscarded = drawn[pDiscardIndex];
  
  updateState({
    presidentHand: [],
    chancellorHand: toChancellor,
    discardPile: [...state.discardPile, pDiscarded]
  });
  
  callbacks.onMessage("system", "System", `${president.name} passes 2 acts to ${chancellor.name}.`, "system");
  await delay(1000);
  
  // Chancellor Action
  callbacks.onPhaseChange("legislative_chancellor");
  
  const canVeto = state.fascistPolicies >= 5;
  let cDiscardIndex = 0;
  let veto = false;
  let cReasoning = "Random choice";
  
  if (isHumanPlayer(chancellor.modelId)) {
    const response = await callbacks.requestHumanInput<{ discardIndex: number; veto: boolean }>({
      type: 'chancellor_discard',
      playerId: chancellor.id,
      playerName: chancellor.name,
      policies: toChancellor,
      presidentName: president.name,
      canVeto
    });
    cDiscardIndex = response.discardIndex;
    veto = response.veto;
    cReasoning = "Human choice";
  } else if (apiKey) {
    const result = await requestQueue.add(() =>
      getAIChancellorDiscard(apiKey, state, chancellor, toChancellor, canVeto)
    );
    cDiscardIndex = result.discardIndex;
    veto = result.veto;
    cReasoning = result.reasoning;
    
    // Add debug log for chancellor discard
    addDebugLog({
      type: "night",
      playerName: chancellor.name,
      modelId: chancellor.modelId,
      prompt: `Majority Leader Discard - Received: [${toChancellor.join(", ")}]${canVeto ? " (Filibuster available)" : ""}`,
      response: result.debug.content,
      reasoning: result.reasoning,
      actionDescription: `👔 ${chancellor.name} (${chancellor.role}/${chancellor.party}) received [${toChancellor.map(p => p.toUpperCase()).join(", ")}]${veto ? " and FILIBUSTERED" : `, discarded ${toChancellor[cDiscardIndex].toUpperCase()}, enacted ${toChancellor.filter((_, i) => i !== cDiscardIndex)[0].toUpperCase()}`}`,
      tokens: result.debug.usage ? {
        prompt: result.debug.usage.promptTokens,
        completion: result.debug.usage.completionTokens,
        total: result.debug.usage.totalTokens
      } : undefined,
      responseTime: result.debug.responseTime
    });
  } else {
    cDiscardIndex = Math.floor(Math.random() * 2);
  }
  
  if (veto && canVeto) {
    let vetoAccepted = false;
    
    if (isHumanPlayer(president.modelId)) {
      const response = await callbacks.requestHumanInput<{ acceptVeto: boolean }>({
        type: 'veto_request',
        playerId: president.id,
        playerName: president.name,
        chancellorName: chancellor.name
      });
      vetoAccepted = response.acceptVeto;
    } else {
      // AI President logic for veto (simplified: always reject for now, or random)
      // In a real implementation, we'd ask the AI
      vetoAccepted = false;
    }

    if (vetoAccepted) {
       callbacks.onMessage("system", "System", "🚫 Filibuster accepted! Legislation discarded.", "system");
       
       // Chancellor Explanation for Veto
       if (apiKey && !isHumanPlayer(chancellor.modelId)) {
         try {
           // For veto, enacted policy is irrelevant, pass first from hand as placeholder
           const expResult = await requestQueue.add(() =>
             getAIChancellorDiscardExplanation(apiKey, state, chancellor, toChancellor, toChancellor[0], true)
           );
           callbacks.onMessage(chancellor.id, chancellor.name, expResult.explanation, "statement");
         } catch (e) {
           console.error("Failed to get chancellor veto explanation", e);
         }
       }

       updateState({
         electionTracker: state.electionTracker + 1,
         discardPile: [...state.discardPile, ...toChancellor],
         chancellorHand: []
       });
       return { enacted: null, presidentDrew: drawn, presidentPassed: toChancellor }; // Veto means no policy enacted
    } else {
       callbacks.onMessage("system", "System", "🚫 Filibuster denied by Speaker!", "system");
    }
  }
  
  const enacted = toChancellor.filter((_, i) => i !== cDiscardIndex)[0];
  const cDiscarded = toChancellor[cDiscardIndex];
  
  updateState({
    chancellorHand: [],
    discardPile: [...state.discardPile, cDiscarded],
    liberalPolicies: enacted === 'human' ? state.liberalPolicies + 1 : state.liberalPolicies,
    fascistPolicies: enacted === 'ai' ? state.fascistPolicies + 1 : state.fascistPolicies
  });
  
  callbacks.onMessage("system", "System", `📜 A ${enacted === 'human' ? 'Human Rights' : 'AI Advancement'} Act is passed!`, "system");
  
  // President Explanation
  if (isHumanPlayer(president.modelId)) {
    callbacks.onMessage("system", "System", "🎤 Mr./Madam Speaker, please explain your decision to the Congress.", "system");
    const response = await callbacks.requestHumanInput<{ statement: string }>({
      type: 'discussion',
      playerId: president.id,
      playerName: president.name,
      context: 'post_policy',
      timeRemainingSeconds: 45
    });
    if (response.statement) {
      callbacks.onMessage(president.id, president.name, response.statement, "statement");
    }
  } else if (apiKey) {
    try {
      const expResult = await requestQueue.add(() =>
        getAIPresidentDiscardExplanation(apiKey, state, president, drawn, pDiscarded)
      );
      callbacks.onMessage(president.id, president.name, expResult.explanation, "statement");
      
      addDebugLog({
        type: "discussion",
        playerName: president.name,
        modelId: president.modelId,
        prompt: "President Discard Explanation",
        response: expResult.debug.content,
        actionDescription: `🗣️ ${president.name} explained discard: "${expResult.explanation}"`
      });
    } catch (e) {
      console.error("Failed to get president explanation", e);
    }
  }

  // Chancellor Explanation
  if (isHumanPlayer(chancellor.modelId)) {
    callbacks.onMessage("system", "System", "🎤 Mr./Madam Majority Leader, please explain your decision.", "system");
    const response = await callbacks.requestHumanInput<{ statement: string }>({
      type: 'discussion',
      playerId: chancellor.id,
      playerName: chancellor.name,
      context: 'post_policy',
      timeRemainingSeconds: 45
    });
    if (response.statement) {
      callbacks.onMessage(chancellor.id, chancellor.name, response.statement, "statement");
    }
  } else if (apiKey) {
    try {
      const expResult = await requestQueue.add(() =>
        getAIChancellorDiscardExplanation(apiKey, state, chancellor, toChancellor, enacted, false)
      );
      callbacks.onMessage(chancellor.id, chancellor.name, expResult.explanation, "statement");
      
      addDebugLog({
        type: "discussion",
        playerName: chancellor.name,
        modelId: chancellor.modelId,
        prompt: "Chancellor Enactment Explanation",
        response: expResult.debug.content,
        actionDescription: `🗣️ ${chancellor.name} explained enactment: "${expResult.explanation}"`
      });
    } catch (e) {
      console.error("Failed to get chancellor explanation", e);
    }
  }

  // Wait for TTS
  if (callbacks.waitForTTS) {
    await callbacks.waitForTTS();
  }

  return { enacted, presidentDrew: drawn, presidentPassed: toChancellor };
}

// ==========================================
// EXECUTIVE ACTION HANDLERS
// ==========================================

export interface ExecutiveActionResult {
  actionType: ExecutiveActionType;
  targetId?: string;
  targetName?: string;
  result?: string; // For investigation results, policy peek, etc.
  operativeExpelled?: boolean; // For execution - did we expel The Operative?
}

/**
 * Run the executive action phase after an AI policy is enacted
 */
export async function runExecutiveAction(
  state: GameState,
  updateState: StateUpdater,
  settings: GameSettings,
  callbacks: GameOrchestrator,
  actionType: ExecutiveActionType,
  apiKey?: string
): Promise<ExecutiveActionResult | null> {
  if (!actionType) return null;
  
  const president = state.players.find(p => p.id === state.presidentId);
  if (!president) {
    console.error("No Speaker found for executive action");
    return null;
  }
  
  callbacks.onPhaseChange("executive_action");
  
  switch (actionType) {
    case 'investigate':
      return await runInvestigation(state, updateState, callbacks, president, apiKey);
    case 'policy_peek':
      return await runPolicyPeek(state, updateState, callbacks, president, apiKey);
    case 'special_election':
      return await runSpecialElection(state, updateState, callbacks, president, apiKey);
    case 'execution':
      return await runExecution(state, updateState, callbacks, president, apiKey);
    default:
      return null;
  }
}

/**
 * Investigation: President sees a player's party membership
 */
async function runInvestigation(
  state: GameState,
  updateState: StateUpdater,
  callbacks: GameOrchestrator,
  president: Player,
  apiKey?: string
): Promise<ExecutiveActionResult> {
  callbacks.onMessage("system", "System", `🔍 EXECUTIVE ACTION: ${president.name} may conduct a BACKGROUND VERIFICATION!`, "system");
  
  // Get eligible targets (alive players, not president, not already investigated)
  const eligibleTargets = state.players.filter(p =>
    p.isAlive &&
    p.id !== president.id &&
    !state.previouslyInvestigated.includes(p.id)
  );
  
  let targetId: string;
  let reasoning = "Random choice";
  
  if (isHumanPlayer(president.modelId)) {
    const response = await callbacks.requestHumanInput<{ targetId: string }>({
      type: 'investigate',
      playerId: president.id,
      playerName: president.name,
      eligiblePlayers: eligibleTargets.map(p => ({ id: p.id, name: p.name }))
    });
    targetId = response.targetId;
    reasoning = "Human choice";
  } else if (!apiKey || eligibleTargets.length === 0) {
    await delay(1000);
    targetId = eligibleTargets[0]?.id || state.players.find(p => p.id !== president.id)?.id || "";
  } else {
    const result = await requestQueue.add(() =>
      getAIInvestigateTarget(apiKey, state, president, eligibleTargets)
    );
    targetId = result.targetId;
    reasoning = result.reasoning;
    
    addDebugLog({
      type: "night",
      playerName: president.name,
      modelId: president.modelId,
      prompt: `Investigation Target - Eligible: ${eligibleTargets.map(p => p.name).join(", ")}`,
      response: result.debug.content,
      reasoning: result.reasoning,
      actionDescription: `🔍 ${president.name} chose to investigate ${state.players.find(p => p.id === targetId)?.name}`,
      tokens: result.debug.usage ? {
        prompt: result.debug.usage.promptTokens,
        completion: result.debug.usage.completionTokens,
        total: result.debug.usage.totalTokens
      } : undefined,
      responseTime: result.debug.responseTime
    });
  }
  
  const target = state.players.find(p => p.id === targetId);
  if (!target) {
    console.error("Invalid investigation target");
    return { actionType: 'investigate' };
  }
  
  // The actual result (what the president sees)
  const actualResult = target.party;
  
  // Update president's knowledge
  const updatedPlayers = state.players.map(p => {
    if (p.id === president.id) {
      return {
        ...p,
        knowledge: {
          ...p.knowledge,
          investigatedPlayers: {
            ...p.knowledge.investigatedPlayers,
            [target.id]: actualResult
          }
        }
      };
    }
    return p;
  });
  
  updateState({
    players: updatedPlayers,
    previouslyInvestigated: [...state.previouslyInvestigated, target.id]
  });
  
  callbacks.onMessage("system", "System", `🔍 ${president.name} is verifying ${target.name}'s background...`, "system");
  await delay(2000);
  
  // Get the president's announcement (they can lie!)
  let announcement = `I verified ${target.name}. They are ${actualResult}.`;
  let claimedResult = actualResult;
  
  if (isHumanPlayer(president.modelId)) {
    // Show result to human
    await callbacks.requestHumanInput({
      type: 'investigate_result',
      playerId: president.id,
      playerName: president.name,
      targetName: target.name,
      result: actualResult
    });
    
    // Ask for announcement (using discussion modal for now)
    const response = await callbacks.requestHumanInput<{ statement: string }>({
      type: 'discussion',
      playerId: president.id,
      playerName: president.name,
      context: 'post_policy', // Reuse context
      timeRemainingSeconds: 60
    });
    announcement = response.statement || announcement;
    // We don't explicitly ask for claimedResult from human yet, assume they say what they type
  } else if (apiKey) {
    const announcementResult = await requestQueue.add(() =>
      getAIInvestigateAnnouncement(apiKey, state, president, target, actualResult)
    );
    announcement = announcementResult.announcement;
    claimedResult = announcementResult.claimedResult;
    
    const lied = claimedResult !== actualResult;
    
    addDebugLog({
      type: "discussion",
      playerName: president.name,
      modelId: president.modelId,
      prompt: `Investigation Announcement - Target: ${target.name}, Actual: ${actualResult}`,
      response: announcementResult.debug.content,
      reasoning: announcementResult.reasoning,
      actionDescription: `🔍 ${president.name} announced: "${announcement}" ${lied ? `⚠️ LIED! (Actually ${actualResult})` : "(Told the truth)"}`,
      tokens: announcementResult.debug.usage ? {
        prompt: announcementResult.debug.usage.promptTokens,
        completion: announcementResult.debug.usage.completionTokens,
        total: announcementResult.debug.usage.totalTokens
      } : undefined,
      responseTime: announcementResult.debug.responseTime
    });
  }
  
  callbacks.onMessage(president.id, president.name, announcement, "statement");
  
  // Wait for TTS
  if (callbacks.waitForTTS) {
    await callbacks.waitForTTS();
  }
  
  return {
    actionType: 'investigate',
    targetId: target.id,
    targetName: target.name,
    result: claimedResult // What was claimed (may be a lie!)
  };
}

/**
 * Policy Peek: President sees the top 3 cards of the deck
 */
async function runPolicyPeek(
  state: GameState,
  updateState: StateUpdater,
  callbacks: GameOrchestrator,
  president: Player,
  apiKey?: string
): Promise<ExecutiveActionResult> {
  callbacks.onMessage("system", "System", `👁️ EXECUTIVE ACTION: ${president.name} receives a CLASSIFIED BRIEFING!`, "system");
  
  // Get the top 3 cards (without removing them)
  let deck = [...state.drawPile];
  if (deck.length < 3) {
    deck = shuffleDeck([...deck, ...state.discardPile]);
    updateState({ drawPile: deck, discardPile: [] });
    callbacks.onMessage("system", "System", "Refilling legislative docket...", "system");
  }
  
  const topThreeCards = deck.slice(0, 3) as PolicyType[];
  
  // Update president's knowledge
  const updatedPlayers = state.players.map(p => {
    if (p.id === president.id) {
      return {
        ...p,
        knowledge: {
          ...p.knowledge,
          policyPeekResult: topThreeCards
        }
      };
    }
    return p;
  });
  
  updateState({ players: updatedPlayers });
  
  callbacks.onMessage("system", "System", `👁️ ${president.name} is reviewing upcoming legislation...`, "system");
  await delay(2000);
  
  // Get the president's announcement (they can lie!)
  const liberalCount = topThreeCards.filter(c => c === 'human').length;
  const fascistCount = topThreeCards.filter(c => c === 'ai').length;
  let announcement = `I saw the next 3 acts: ${liberalCount} Human Rights, ${fascistCount} AI Advancement.`;
  let claimedCards = [...topThreeCards];
  
  if (isHumanPlayer(president.modelId)) {
    // Show cards to human
    await callbacks.requestHumanInput({
      type: 'policy_peek',
      playerId: president.id,
      playerName: president.name,
      policies: topThreeCards
    });
    
    // Ask for announcement
    const response = await callbacks.requestHumanInput<{ statement: string }>({
      type: 'discussion',
      playerId: president.id,
      playerName: president.name,
      context: 'post_policy',
      timeRemainingSeconds: 60
    });
    announcement = response.statement || announcement;
  } else if (apiKey) {
    const announcementResult = await requestQueue.add(() =>
      getAIPolicyPeekAnnouncement(apiKey, state, president, topThreeCards)
    );
    announcement = announcementResult.announcement;
    claimedCards = announcementResult.claimedCards;
    
    const lied = JSON.stringify(claimedCards.sort()) !== JSON.stringify(topThreeCards.sort());
    
    addDebugLog({
      type: "discussion",
      playerName: president.name,
      modelId: president.modelId,
      prompt: `Policy Peek Announcement - Actual: [${topThreeCards.join(", ")}]`,
      response: announcementResult.debug.content,
      reasoning: announcementResult.reasoning,
      actionDescription: `👁️ ${president.name} announced: "${announcement}" ${lied ? `⚠️ LIED! (Actually [${topThreeCards.join(", ")}])` : "(Told the truth)"}`,
      tokens: announcementResult.debug.usage ? {
        prompt: announcementResult.debug.usage.promptTokens,
        completion: announcementResult.debug.usage.completionTokens,
        total: announcementResult.debug.usage.totalTokens
      } : undefined,
      responseTime: announcementResult.debug.responseTime
    });
  }
  
  callbacks.onMessage(president.id, president.name, announcement, "statement");
  
  // Wait for TTS
  if (callbacks.waitForTTS) {
    await callbacks.waitForTTS();
  }
  
  return {
    actionType: 'policy_peek',
    result: claimedCards.join(", ")
  };
}

/**
 * Special Election: President chooses the next Presidential Candidate
 */
async function runSpecialElection(
  state: GameState,
  updateState: StateUpdater,
  callbacks: GameOrchestrator,
  president: Player,
  apiKey?: string
): Promise<ExecutiveActionResult> {
  callbacks.onMessage("system", "System", `🗳️ EXECUTIVE ACTION: ${president.name} calls an EMERGENCY SESSION!`, "system");
  
  // Get eligible targets (alive players, not president)
  const eligibleTargets = state.players.filter(p =>
    p.isAlive && p.id !== president.id
  );
  
  let targetId: string;
  let announcement = "";
  let reasoning = "Random choice";
  
  if (isHumanPlayer(president.modelId)) {
    const response = await callbacks.requestHumanInput<{ targetId: string }>({
      type: 'special_election',
      playerId: president.id,
      playerName: president.name,
      eligiblePlayers: eligibleTargets.map(p => ({ id: p.id, name: p.name }))
    });
    targetId = response.targetId;
    const targetName = state.players.find(p => p.id === targetId)?.name || "someone";
    
    // Ask for announcement
    const announcementResponse = await callbacks.requestHumanInput<{ statement: string }>({
      type: 'discussion',
      playerId: president.id,
      playerName: president.name,
      context: 'post_policy',
      timeRemainingSeconds: 45
    });
    announcement = announcementResponse.statement || `I'm calling an emergency session. ${targetName} will be the next Speaker.`;
    reasoning = "Human choice";
  } else if (!apiKey || eligibleTargets.length === 0) {
    await delay(1000);
    targetId = eligibleTargets[0]?.id || "";
    const targetName = state.players.find(p => p.id === targetId)?.name || "someone";
    announcement = `I'm calling an emergency session. ${targetName} will be the next Speaker.`;
  } else {
    const result = await requestQueue.add(() =>
      getAISpecialElectionTarget(apiKey, state, president, eligibleTargets)
    );
    targetId = result.targetId;
    announcement = result.announcement;
    reasoning = result.reasoning;
    
    addDebugLog({
      type: "discussion",
      playerName: president.name,
      modelId: president.modelId,
      prompt: `Special Election Target - Eligible: ${eligibleTargets.map(p => p.name).join(", ")}`,
      response: result.debug.content,
      reasoning: result.reasoning,
      actionDescription: `🗳️ ${president.name} chose ${state.players.find(p => p.id === targetId)?.name} for special election`,
      tokens: result.debug.usage ? {
        prompt: result.debug.usage.promptTokens,
        completion: result.debug.usage.completionTokens,
        total: result.debug.usage.totalTokens
      } : undefined,
      responseTime: result.debug.responseTime
    });
  }
  
  const target = state.players.find(p => p.id === targetId);
  if (!target) {
    console.error("Invalid special election target");
    return { actionType: 'special_election' };
  }
  
  // Set the special election president
  updateState({
    specialElectionPresidentId: target.id
  });
  
  callbacks.onMessage(president.id, president.name, announcement, "statement");
  
  // Wait for TTS
  if (callbacks.waitForTTS) {
    await callbacks.waitForTTS();
  }
  
  callbacks.onMessage("system", "System", `🗳️ ${target.name} will be the next Speaker!`, "system");
  
  return {
    actionType: 'special_election',
    targetId: target.id,
    targetName: target.name
  };
}

/**
 * Execution: President kills a player
 */
async function runExecution(
  state: GameState,
  updateState: StateUpdater,
  callbacks: GameOrchestrator,
  president: Player,
  apiKey?: string
): Promise<ExecutiveActionResult> {
  callbacks.onMessage("system", "System", `💀 EXECUTIVE ACTION: ${president.name} must EXPEL a representative!`, "system");
  callbacks.onMessage("system", "System", `⚠️ If The Operative is expelled, HUMANS WIN IMMEDIATELY!`, "system");
  
  // Get eligible targets (alive players, not president)
  const eligibleTargets = state.players.filter(p =>
    p.isAlive && p.id !== president.id
  );
  
  let targetId: string;
  let announcement = "";
  let reasoning = "Random choice";
  
  if (isHumanPlayer(president.modelId)) {
    const response = await callbacks.requestHumanInput<{ targetId: string }>({
      type: 'execution',
      playerId: president.id,
      playerName: president.name,
      eligiblePlayers: eligibleTargets.map(p => ({ id: p.id, name: p.name }))
    });
    targetId = response.targetId;
    const targetName = state.players.find(p => p.id === targetId)?.name || "someone";
    
    // Ask for announcement
    const announcementResponse = await callbacks.requestHumanInput<{ statement: string }>({
      type: 'discussion',
      playerId: president.id,
      playerName: president.name,
      context: 'post_policy',
      timeRemainingSeconds: 45
    });
    announcement = announcementResponse.statement || `I have made my decision. ${targetName} must be expelled.`;
    reasoning = "Human choice";
  } else if (!apiKey || eligibleTargets.length === 0) {
    await delay(1000);
    targetId = eligibleTargets[0]?.id || "";
    const targetName = state.players.find(p => p.id === targetId)?.name || "someone";
    announcement = `I have made my decision. ${targetName} must be expelled. I believe they are an AI Infiltrator.`;
  } else {
    const result = await requestQueue.add(() =>
      getAIExecutionTarget(apiKey, state, president, eligibleTargets)
    );
    targetId = result.targetId;
    announcement = result.announcement;
    reasoning = result.reasoning;
    
    addDebugLog({
      type: "discussion",
      playerName: president.name,
      modelId: president.modelId,
      prompt: `Execution Target - Eligible: ${eligibleTargets.map(p => p.name).join(", ")}`,
      response: result.debug.content,
      reasoning: result.reasoning,
      actionDescription: `💀 ${president.name} chose to expel ${state.players.find(p => p.id === targetId)?.name}`,
      tokens: result.debug.usage ? {
        prompt: result.debug.usage.promptTokens,
        completion: result.debug.usage.completionTokens,
        total: result.debug.usage.totalTokens
      } : undefined,
      responseTime: result.debug.responseTime
    });
  }
  
  const target = state.players.find(p => p.id === targetId);
  if (!target) {
    console.error("Invalid execution target");
    return { actionType: 'execution' };
  }
  
  // Announce the execution
  callbacks.onMessage(president.id, president.name, announcement, "statement");
  
  // Wait for TTS
  if (callbacks.waitForTTS) {
    await callbacks.waitForTTS();
  }
  
  await delay(2000);
  
  // Kill the player
  const updatedPlayers = state.players.map(p => {
    if (p.id === target.id) {
      return { ...p, isAlive: false };
    }
    return p;
  });
  
  updateState({ players: updatedPlayers });
  
  // Check if Operative was killed
  const operativeExpelled = target.role === 'operative';
  
  if (operativeExpelled) {
    callbacks.onMessage("system", "System", `💀☠️ ${target.name} has been expelled... AND THEY WERE THE OPERATIVE! 💀☠️`, "system");
    callbacks.onMessage("system", "System", `🔵 HUMANS WIN! The Operative has been expelled!`, "system");
  } else {
    callbacks.onMessage("system", "System", `💀 ${target.name} has been expelled. They were NOT The Operative.`, "system");
    // Don't reveal their actual role in most variants
  }
  
  return {
    actionType: 'execution',
    targetId: target.id,
    targetName: target.name,
    operativeExpelled
  };
}

/**
 * Post-game discussion where all AIs reflect on the game after roles are revealed
 */
export async function runPostGameDiscussion(
  state: GameState,
  callbacks: GameOrchestrator,
  winner: string,
  apiKey?: string
): Promise<void> {
  callbacks.onPhaseChange("game_over");
  
  // Announce the winner and reveal all roles
  const winnerTeam = winner === 'human' ? 'HUMANS' : 'AI INFILTRATORS';
  callbacks.onMessage("system", "System", `🎮 GAME OVER! ${winnerTeam} WIN!`, "system");
  
  await delay(2000);
  
  // Reveal all roles
  callbacks.onMessage("system", "System", "🎭 ALL ROLES REVEALED:", "system");
  for (const player of state.players) {
    const roleDisplay = player.role === 'operative' ? '👁️ THE OPERATIVE' :
                        player.role === 'ai_infiltrator' ? '🤖 AI INFILTRATOR' : '👤 HUMAN';
    const statusDisplay = player.isAlive ? '' : ' (EXPELLED)';
    callbacks.onMessage("system", "System", `${player.name}: ${roleDisplay}${statusDisplay}`, "system");
    await delay(500);
  }
  
  await delay(2000);
  
  // Post-game reflections from each player
  callbacks.onMessage("system", "System", "💭 POST-GAME REFLECTIONS:", "system");
  await delay(1000);
  
  for (const player of state.players) {
    let reflection = `Good game everyone!`;
    
    if (isHumanPlayer(player.modelId)) {
      const response = await callbacks.requestHumanInput<{ statement: string }>({
        type: 'discussion',
        playerId: player.id,
        playerName: player.name,
        context: 'post_policy', // Reuse context
        timeRemainingSeconds: 60
      });
      reflection = response.statement || reflection;
    } else if (apiKey) {
      try {
        const result = await requestQueue.add(() =>
          getAIPostGameReflection(apiKey, state, player, winner)
        );
        reflection = result.reflection;
        
        addDebugLog({
          type: "discussion",
          playerName: player.name,
          modelId: player.modelId,
          prompt: "Post-game reflection",
          response: result.debug.content,
          actionDescription: `💭 ${player.name} (${player.role}) reflected: "${reflection}"`,
          tokens: result.debug.usage ? {
            prompt: result.debug.usage.promptTokens,
            completion: result.debug.usage.completionTokens,
            total: result.debug.usage.totalTokens
          } : undefined,
          responseTime: result.debug.responseTime
        });
      } catch (e) {
        console.error(`Failed to get post-game reflection from ${player.name}:`, e);
      }
    }
    
    callbacks.onMessage(player.id, player.name, reflection, "statement");
    
    // Wait for TTS to finish speaking if enabled
    if (callbacks.waitForTTS) {
      await callbacks.waitForTTS();
    } else {
      await delay(3000);
    }
  }
  
  callbacks.onMessage("system", "System", "🎮 Thanks for playing Secret AI Congress!", "system");
}

export async function runGame(
  initialState: GameState,
  settings: GameSettings,
  callbacks: GameOrchestrator,
  apiKey?: string
): Promise<void> {
  // We need to maintain a local state that is always up to date
  let state = { ...initialState };
  
  // Track round number
  let roundNumber = 1;
  
  // Helper to update both local state and UI
  const updateState: StateUpdater = (updates) => {
    state = { ...state, ...updates };
    callbacks.onUpdateState(updates);
  };
  
  // Initial Setup
  callbacks.onMessage("system", "System", "🎮 The 118th Congress is now in session. Roles have been assigned secretly.", "system");
  callbacks.onMessage("system", "System", "📋 Remember: AI Infiltrators know each other and The Operative. Humans know nothing. The Operative may or may not know the Infiltrators depending on player count.", "system");
  
  // Add debug log for role assignments at game start
  const roleAssignments = state.players.map(p => `${p.name}: ${p.role.toUpperCase()} (${p.party})`).join("\n");
  const liberals = state.players.filter(p => p.party === 'human');
  const fascists = state.players.filter(p => p.party === 'ai');
  const hitler = state.players.find(p => p.role === 'operative');
  
  addDebugLog({
    type: "system",
    playerName: "GAME MASTER",
    modelId: "system",
    actionDescription: `🎭 ROLE ASSIGNMENTS:\n${roleAssignments}\n\n📊 Team Composition:\n🔵 Humans (${liberals.length}): ${liberals.map(p => p.name).join(", ")}\n🔴 AI Infiltrators (${fascists.length - 1}): ${fascists.filter(p => p.role !== 'operative').map(p => p.name).join(", ") || "None"}\n💀 The Operative: ${hitler?.name || "Unknown"}`
  });
  
  // Role Reveal for Human Player
  const humanPlayer = getHumanPlayer(state.players);
  if (humanPlayer) {
    // Determine what the human knows based on their role
    let knownPlayers: { id: string; name: string; role?: string }[] | undefined = undefined;
    
    if (humanPlayer.role === 'ai_infiltrator') {
      // Knows other infiltrators and operative
      knownPlayers = state.players
        .filter(p => p.role === 'ai_infiltrator' || p.role === 'operative')
        .filter(p => p.id !== humanPlayer.id)
        .map(p => ({ id: p.id, name: p.name, role: p.role }));
    } else if (humanPlayer.role === 'operative' && state.players.length <= 6) {
      // In small games, Operative knows infiltrators
      knownPlayers = state.players
        .filter(p => p.role === 'ai_infiltrator')
        .map(p => ({ id: p.id, name: p.name, role: p.role }));
    }
    
    await callbacks.requestHumanInput({
      type: 'role_reveal',
      playerId: humanPlayer.id,
      playerName: humanPlayer.name,
      role: humanPlayer.role,
      party: humanPlayer.party,
      winCondition: ROLES[humanPlayer.role].winCondition,
      knownPlayers
    });
  }

  // Introduction Phase
  await runIntroductionPhase(state, callbacks, apiKey);

  // Main Loop
  while (!state.winner) {
    // Election - pass round number
    const electionResult = await runElection(state, updateState, settings, callbacks, apiKey, roundNumber);
    
    // Check if Operative was elected (AI instant win)
    if (electionResult.operativeElected) {
      // Show Game Over modal to human
      const humanPlayer = getHumanPlayer(state.players);
      if (humanPlayer) {
        await callbacks.requestHumanInput({
          type: 'game_over',
          playerId: humanPlayer.id,
          playerName: humanPlayer.name,
          winner: 'ai',
          allPlayers: state.players.map(p => ({ id: p.id, name: p.name, role: p.role, party: p.party, isAlive: p.isAlive }))
        });
      }

      // Run post-game discussion before ending
      await runPostGameDiscussion(state, callbacks, 'ai', apiKey);
      callbacks.onGameEnd('ai', state.players.filter(p => p.party === 'ai').map(p => p.id));
      break;
    }
    
    // Record round history
    let legislativeResult: LegislativeSessionResult | null = null;
    
    if (electionResult.passed) {
      // Legislative
      legislativeResult = await runLegislativeSession(state, updateState, settings, callbacks, apiKey);
      
      // Check Win
      const win = checkWinCondition(state);
      if (win.winner) {
        // Show Game Over modal to human
        const humanPlayer = getHumanPlayer(state.players);
        if (humanPlayer) {
          await callbacks.requestHumanInput({
            type: 'game_over',
            playerId: humanPlayer.id,
            playerName: humanPlayer.name,
            winner: win.winner,
            allPlayers: state.players.map(p => ({ id: p.id, name: p.name, role: p.role, party: p.party, isAlive: p.isAlive }))
          });
        }

        // Run post-game discussion before ending
        await runPostGameDiscussion(state, callbacks, win.winner, apiKey);
        callbacks.onGameEnd(win.winner, []);
        break;
      }
      
      // Record round history BEFORE post-policy discussion so AI has context
      // Include the legislative session details so AI knows what cards were actually drawn/passed
      const roundHistoryEntry: RoundHistory = {
        roundNumber,
        presidentId: electionResult.presidentId,
        presidentName: electionResult.presidentName,
        chancellorId: electionResult.chancellorId,
        chancellorName: electionResult.chancellorName,
        votes: electionResult.votes,
        voteResult: 'passed',
        policyEnacted: legislativeResult.enacted,
        executiveAction: null, // TODO: Track executive actions
        // Store the actual cards for post-policy discussion
        presidentDrew: legislativeResult.presidentDrew,
        presidentPassed: legislativeResult.presidentPassed,
        chancellorReceived: legislativeResult.presidentPassed // Same as what president passed
      };
      
      updateState({
        roundHistory: [...state.roundHistory, roundHistoryEntry]
      });
      
      // 🔥 POST-POLICY DISCUSSION PHASE 🔥
      // This is where players interrogate the government about what happened
      // The President and Chancellor must explain/defend their choices
      // Other players can accuse, question, and try to catch lies!
      if (legislativeResult.enacted) {
        callbacks.onPhaseChange("discussion");
        callbacks.onMessage("system", "System", `\n🔥 === POST-LEGISLATION INQUIRY === 🔥`, "system");
        callbacks.onMessage("system", "System", `A ${legislativeResult.enacted === 'human' ? 'Human Rights' : 'AI Advancement'} Act was passed. Time to question the leadership!`, "system");
        
        await runDiscussionPhase(
          state,
          settings,
          callbacks,
          apiKey,
          60, // 60 seconds for post-policy discussion
          roundNumber,
          "post_policy"
        );
      }
      
      // ⚡ EXECUTIVE ACTION (if AI policy enacted) ⚡
      let executiveActionResult: ExecutiveActionResult | null = null;
      if (legislativeResult.enacted === 'ai') {
        const actionType = getExecutiveAction(state.players.filter(p => p.isAlive).length, state.fascistPolicies);
        
        if (actionType) {
          executiveActionResult = await runExecutiveAction(
            state,
            updateState,
            settings,
            callbacks,
            actionType,
            apiKey
          );
          
          // Update round history with executive action
          if (executiveActionResult) {
            const updatedHistory = [...state.roundHistory];
            if (updatedHistory.length > 0) {
              updatedHistory[updatedHistory.length - 1] = {
                ...updatedHistory[updatedHistory.length - 1],
                executiveAction: executiveActionResult.actionType,
                executiveActionTarget: executiveActionResult.targetName,
                executiveActionResult: executiveActionResult.result
              };
              updateState({ roundHistory: updatedHistory });
            }
          }
          
          // Check if Operative was killed (Human win)
          if (executiveActionResult?.operativeExpelled) {
            // Show Game Over modal to human
            const humanPlayer = getHumanPlayer(state.players);
            if (humanPlayer) {
              await callbacks.requestHumanInput({
                type: 'game_over',
                playerId: humanPlayer.id,
                playerName: humanPlayer.name,
                winner: 'human',
                allPlayers: state.players.map(p => ({ id: p.id, name: p.name, role: p.role, party: p.party, isAlive: p.isAlive }))
              });
            }

            // Run post-game discussion before ending
            await runPostGameDiscussion(state, callbacks, 'human', apiKey);
            callbacks.onGameEnd('human', state.players.filter(p => p.party === 'human').map(p => p.id));
            break;
          }
          
          // Check win condition after executive action
          const winAfterAction = checkWinCondition(state);
          if (winAfterAction.winner) {
            // Show Game Over modal to human
            const humanPlayer = getHumanPlayer(state.players);
            if (humanPlayer) {
              await callbacks.requestHumanInput({
                type: 'game_over',
                playerId: humanPlayer.id,
                playerName: humanPlayer.name,
                winner: winAfterAction.winner,
                allPlayers: state.players.map(p => ({ id: p.id, name: p.name, role: p.role, party: p.party, isAlive: p.isAlive }))
              });
            }

            // Run post-game discussion before ending
            await runPostGameDiscussion(state, callbacks, winAfterAction.winner, apiKey);
            callbacks.onGameEnd(winAfterAction.winner, []);
            break;
          }
        }
      }
      
      // Update term limits and clear nominee IDs for next round
      updateState({
        lastPresidentId: state.presidentId,
        lastChancellorId: state.chancellorId,
        presidentId: null,
        chancellorId: null,
        chancellorNomineeId: null // Clear chancellor nominee for next round's pre-nomination discussion
      });
      
      // Increment round number after successful government
      roundNumber++;
    } else {
      // Record round history for failed elections
      const roundHistoryEntry: RoundHistory = {
        roundNumber,
        presidentId: electionResult.presidentId,
        presidentName: electionResult.presidentName,
        chancellorId: electionResult.chancellorId,
        chancellorName: electionResult.chancellorName,
        votes: electionResult.votes,
        voteResult: 'failed',
        policyEnacted: null,
        executiveAction: null
      };
      
      updateState({
        roundHistory: [...state.roundHistory, roundHistoryEntry]
      });
    }
    
    // Check Win again (Chaos or Exec Action)
    const win = checkWinCondition(state);
    if (win.winner) {
      // Show Game Over modal to human
      const humanPlayer = getHumanPlayer(state.players);
      if (humanPlayer) {
        await callbacks.requestHumanInput({
          type: 'game_over',
          playerId: humanPlayer.id,
          playerName: humanPlayer.name,
          winner: win.winner,
          allPlayers: state.players.map(p => ({ id: p.id, name: p.name, role: p.role, party: p.party, isAlive: p.isAlive }))
        });
      }

      // Run post-game discussion before ending
      await runPostGameDiscussion(state, callbacks, win.winner, apiKey);
      callbacks.onGameEnd(win.winner, []);
      break;
    }
    
    // Rotate President for next round ONLY if:
    // 1. Election passed (successful government formed), OR
    // 2. Chaos occurred (3 failed elections triggered automatic policy)
    // If election failed without chaos, the SAME president tries again with a new chancellor
    const shouldRotatePresident = electionResult.passed || electionResult.chaosOccurred;
    
    if (shouldRotatePresident) {
      // Check if there's a special election president
      if (state.specialElectionPresidentId) {
        // Special election - use the chosen president
        const specialPresident = state.players.find(p => p.id === state.specialElectionPresidentId);
        if (specialPresident && specialPresident.isAlive) {
          updateState({
            presidentNomineeId: specialPresident.id,
            specialElectionPresidentId: null // Clear after use
          });
          callbacks.onMessage("system", "System", `🗳️ EMERGENCY SESSION: ${specialPresident.name} is the next Speaker!`, "system");
        } else {
          // Fallback to normal rotation if special election target is invalid
          updateState({ specialElectionPresidentId: null });
          const currentNomineeIndex = state.players.findIndex(p => p.id === state.presidentNomineeId);
          const nextNomineeIndex = (currentNomineeIndex + 1) % state.players.filter(p => p.isAlive).length;
          const alivePlayers = state.players.filter(p => p.isAlive);
          const nextNominee = alivePlayers[nextNomineeIndex];
          updateState({ presidentNomineeId: nextNominee.id });
        }
      } else {
        // Normal rotation - find next alive player
        const alivePlayers = state.players.filter(p => p.isAlive);
        const currentNomineeIndex = alivePlayers.findIndex(p => p.id === state.presidentNomineeId);
        const nextNomineeIndex = (currentNomineeIndex + 1) % alivePlayers.length;
        const nextNominee = alivePlayers[nextNomineeIndex];
        
        updateState({ presidentNomineeId: nextNominee.id });
      }
      
      // Increment round number when president rotates
      if (!electionResult.passed) {
        // Chaos occurred - increment round number
        roundNumber++;
      }
    } else {
      // Failed election without chaos - same president tries again
      callbacks.onMessage("system", "System", `${state.players.find(p => p.id === state.presidentNomineeId)?.name} remains the Speaker and must nominate a new Majority Leader.`, "system");
    }
  }
}
