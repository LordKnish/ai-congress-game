"use client";

import React, { useRef, useEffect, useState, useMemo } from "react";
import { useGame } from "@/context/GameContext";
import { useTTS } from "@/context/TTSContext";
import { SpeakingIndicator } from "@/components/tts/SpeakingIndicator";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Switch } from "@/components/ui/switch";
import { ROLES, getTeamColor } from "@/types/roles";
import { cn } from "@/lib/utils";
import { RoundHistory } from "@/types/game";
import { hasHumanPlayer, isHumanPlayer, getHumanPlayer } from "@/types/human-input";
import { MessageSquarePlus } from "lucide-react";

export function GameBoard() {
  const { state, requestToSpeak, resolveInput } = useGame();
  const {
    phase, players, messages, discussionTimer, pendingInput,
    liberalPolicies, fascistPolicies, electionTracker,
    presidentId, chancellorId, presidentNomineeId, chancellorNomineeId,
    winner, roundHistory
  } = state;

  // Build arrays of enacted policies with their government info
  const liberalPolicyInfo = useMemo(() => {
    const info: { presidentName: string; chancellorName: string | null; roundNumber: number }[] = [];
    roundHistory.forEach((round: RoundHistory) => {
      if (round.policyEnacted === 'human') {
        info.push({
          presidentName: round.presidentName,
          chancellorName: round.chancellorName,
          roundNumber: round.roundNumber
        });
      }
    });
    return info;
  }, [roundHistory]);

  const fascistPolicyInfo = useMemo(() => {
    const info: { presidentName: string; chancellorName: string | null; roundNumber: number }[] = [];
    roundHistory.forEach((round: RoundHistory) => {
      if (round.policyEnacted === 'ai') {
        info.push({
          presidentName: round.presidentName,
          chancellorName: round.chancellorName,
          roundNumber: round.roundNumber
        });
      }
    });
    return info;
  }, [roundHistory]);
  
  const { speak, state: ttsState } = useTTS();
  const lastProcessedMessageIdRef = useRef<string | null>(null);

  // Auto-scroll state and ref
  const [autoScroll, setAutoScroll] = useState(true);
  const [speakRequested, setSpeakRequested] = useState(false);
  const [inputText, setInputText] = useState("");
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Handle TTS for new messages
  useEffect(() => {
    if (messages.length === 0) return;

    const lastMessage = messages[messages.length - 1];
    
    // Only speak if it's a new message and not a system message
    if (lastMessage.id !== lastProcessedMessageIdRef.current && lastMessage.type !== "system") {
      lastProcessedMessageIdRef.current = lastMessage.id;
      
      const player = players.find(p => p.id === lastMessage.playerId);
      if (player) {
        speak(
          lastMessage.content,
          player.id,
          player.modelId,
          player.role
        );
      }
    }
  }, [messages, players, speak]);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    if (autoScroll && messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, autoScroll]);

  // Reset speak requested when a human message appears (meaning they spoke)
  useEffect(() => {
    const lastMessage = messages[messages.length - 1];
    if (lastMessage && isHumanPlayer(players.find(p => p.id === lastMessage.playerId)?.modelId || "")) {
      setSpeakRequested(false);
    }
  }, [messages, players]);

  const handleRequestSpeak = () => {
    requestToSpeak();
    setSpeakRequested(true);
  };

  const handleSend = () => {
    if (pendingInput?.type === 'discussion') {
      resolveInput({ statement: inputText });
      setInputText("");
    }
  };

  const isDiscussionInput = pendingInput?.type === 'discussion';

  // Calculate human player role info for UI
  const humanPlayer = getHumanPlayer(players);
  const humanIsAI = humanPlayer?.party === 'ai';
  const humanIsOperative = humanPlayer?.role === 'operative';
  const playerCount = players.length;
  const operativeKnowsTeammates = playerCount <= 6;

  return (
    <div className="flex flex-col gap-4 flex-1 min-h-0">
      {/* Game Board Area */}
      <Card className="bg-slate-800/50 border-slate-700 shrink-0">
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="text-white">
              {phase === "election_nomination" && "🏛️ Nomination: Majority Leader Selection"}
              {phase === "election_voting" && "🗳️ Voting: Confirmation Vote"}
              {phase === "legislative_president" && "📜 Legislative: Speaker"}
              {phase === "legislative_chancellor" && "📜 Legislative: Majority Leader"}
              {phase === "executive_action" && "⚡ Executive Action"}
              {phase === "game_over" && "🏁 Session Adjourned"}
              {phase === "setup" && "⚙️ Initializing Congress..."}
              {phase === "introduction" && "🎤 Opening Session: Introductions"}
            </CardTitle>
            {winner && (
              <Badge variant={winner === "human" ? "default" : "destructive"}>
                {winner === "human" ? "🕊️ Humans Win!" : "☠️ AIs Win!"}
              </Badge>
            )}
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col gap-6">
            {/* Human Track */}
            <div className="bg-blue-900/30 p-4 rounded-lg border border-blue-800">
              <h3 className="text-blue-400 font-bold mb-2 text-center">Human Rights Acts</h3>
              <div className="flex gap-2 justify-center">
                {[...Array(5)].map((_, i) => {
                  const policyInfo = i < liberalPolicies ? liberalPolicyInfo[i] : null;
                  const tooltipText = policyInfo
                    ? `Session ${policyInfo.roundNumber}\nSpeaker: ${policyInfo.presidentName}\nMajority Leader: ${policyInfo.chancellorName || 'N/A'}`
                    : '';
                  return (
                    <div
                      key={i}
                      className={cn(
                        "w-16 h-24 rounded border-2 flex items-center justify-center text-2xl",
                        i < liberalPolicies
                          ? "bg-blue-600 border-blue-400 text-white cursor-pointer hover:bg-blue-500 transition-colors"
                          : "bg-slate-800 border-slate-600 text-slate-600"
                      )}
                      title={tooltipText}
                    >
                      {i < liberalPolicies ? "🕊️" : i + 1}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Machine Track */}
            <div className="bg-red-900/30 p-4 rounded-lg border border-red-800">
              <h3 className="text-red-400 font-bold mb-2 text-center">AI Advancement Acts</h3>
              <div className="flex gap-2 justify-center">
                {[...Array(6)].map((_, i) => {
                  const policyInfo = i < fascistPolicies ? fascistPolicyInfo[i] : null;
                  
                  // Get executive action for this slot based on player count
                  const playerCount = players.length;
                  let executiveAction = '';
                  let actionIcon = '';
                  if (playerCount <= 6) {
                    // 5-6 players
                    if (i === 2) { executiveAction = 'Classified Briefing'; actionIcon = '👁️'; }
                    else if (i === 3) { executiveAction = 'Expulsion'; actionIcon = '💀'; }
                    else if (i === 4) { executiveAction = 'Expulsion'; actionIcon = '💀'; }
                  } else {
                    // 7-10 players
                    if (i === 0) { executiveAction = 'Verification'; actionIcon = '🔍'; }
                    else if (i === 1) { executiveAction = 'Verification'; actionIcon = '🔍'; }
                    else if (i === 2) { executiveAction = 'Emergency Session'; actionIcon = '🗳️'; }
                    else if (i === 3) { executiveAction = 'Expulsion'; actionIcon = '💀'; }
                    else if (i === 4) { executiveAction = 'Expulsion'; actionIcon = '💀'; }
                  }
                  
                  // Build tooltip with policy info and executive action
                  let tooltipText = '';
                  if (policyInfo) {
                    tooltipText = `Session ${policyInfo.roundNumber}\nSpeaker: ${policyInfo.presidentName}\nMajority Leader: ${policyInfo.chancellorName || 'N/A'}`;
                    if (executiveAction) {
                      tooltipText += `\n\n⚡ Executive Action: ${executiveAction}`;
                    }
                  } else if (executiveAction) {
                    tooltipText = `⚡ Executive Action: ${executiveAction}`;
                  }
                  
                  return (
                    <div
                      key={i}
                      className={cn(
                        "w-16 h-24 rounded border-2 flex flex-col items-center justify-center relative",
                        i < fascistPolicies
                          ? "bg-red-600 border-red-400 text-white cursor-pointer hover:bg-red-500 transition-colors"
                          : "bg-slate-800 border-slate-600 text-slate-600"
                      )}
                      title={tooltipText}
                    >
                      <span className="text-2xl">{i < fascistPolicies ? "🤖" : i + 1}</span>
                      {/* Executive Action Icons */}
                      {executiveAction && (
                        <div className={cn(
                          "absolute bottom-1 text-[10px] flex flex-col items-center",
                          i < fascistPolicies ? "text-red-200" : "text-slate-500"
                        )}>
                          <span>{actionIcon}</span>
                        </div>
                      )}
                      {/* Operative Zone Warning */}
                      {i === 2 && (
                        <div className="absolute -top-2 -right-2 text-[10px] bg-yellow-600 text-yellow-100 px-1 rounded">
                          ⚠️
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
              {/* Operative Zone Warning */}
              {fascistPolicies >= 3 && (
                <div className="mt-2 text-center text-yellow-400 text-xs font-bold animate-pulse">
                  ⚠️ DANGER ZONE: If The Operative becomes Majority Leader, AIs WIN! ⚠️
                </div>
              )}
            </div>

            {/* Election Tracker */}
            <div className="flex items-center gap-2 justify-center">
              <span className="text-slate-400 text-sm">Gridlock Tracker:</span>
              {[...Array(4)].map((_, i) => (
                <div 
                  key={i}
                  className={cn(
                    "w-4 h-4 rounded-full border",
                    i === electionTracker ? "bg-yellow-500 border-yellow-300" : "bg-slate-700 border-slate-600"
                  )}
                />
              ))}
            </div>

            {/* Players Grid */}
            <div className="grid grid-cols-3 md:grid-cols-4 gap-4 mt-4">
              {players.map((player) => {
                const isPresident = player.id === presidentId || player.id === presidentNomineeId;
                const isChancellor = player.id === chancellorId || player.id === chancellorNomineeId;
                const isSpeaking = ttsState.isPlaying && ttsState.currentPlayerId === player.id;
                const isDead = !player.isAlive;
                
                // Determine if this player is a teammate of the human player (if human is AI)
                const isTeammate = humanIsAI && player.party === 'ai' && (
                  !humanIsOperative || operativeKnowsTeammates
                );

                // Build role tooltip text
                const isHumanGame = hasHumanPlayer(players);
                const isThisPlayerHuman = isHumanPlayer(player.modelId);
                const shouldShowRole = !isHumanGame || isThisPlayerHuman || phase === "game_over" || isTeammate;
                
                const roleDisplay = player.role === 'operative' ? 'The Operative' : player.role === 'ai_infiltrator' ? 'AI Infiltrator' : 'Human';
                const partyDisplay = player.party === 'ai' ? 'AI Party' : 'Human Party';
                const statusDisplay = isDead ? ' (EXPELLED)' : '';
                
                const roleTooltip = shouldShowRole
                  ? `Role: ${roleDisplay}\nParty: ${partyDisplay}${statusDisplay}`
                  : `Rep. ${player.name}${statusDisplay}`;
                
                return (
                  <div
                    key={player.id}
                    className={cn(
                      "p-2 rounded border-2 relative bg-slate-800 transition-all cursor-pointer",
                      isSpeaking ? "border-green-400 shadow-[0_0_10px_rgba(74,222,128,0.3)]" : "border-slate-600",
                      isDead && "border-red-900 bg-slate-900",
                      isThisPlayerHuman && "ring-2 ring-liberal ring-offset-2 ring-offset-slate-900"
                    )}
                    title={roleTooltip}
                  >
                    {/* Dead Player Overlay */}
                    {isDead && (
                      <div className="absolute inset-0 bg-black/60 rounded flex items-center justify-center z-10">
                        <div className="text-center">
                          <span className="text-4xl">💀</span>
                          <div className="text-red-400 text-xs font-bold mt-1">EXPELLED</div>
                        </div>
                      </div>
                    )}
                    
                    <div className={cn("text-center", isDead && "opacity-50")}>
                      <div className="font-bold text-white truncate">
                        {isThisPlayerHuman ? "YOU" : `Rep. ${player.name}`}
                      </div>
                      <div className="text-xs text-slate-400 truncate">
                        {isThisPlayerHuman ? "Human Player" : player.modelId.split('/')[1]}
                      </div>
                    </div>
                    
                    {/* Role Reveal (Game Over or Dead - but hide dead roles if human game) */}
                    {(phase === "game_over" || (isDead && !isHumanGame) || isThisPlayerHuman || isTeammate) && (
                      <div className={cn(
                        "mt-1 text-xs font-bold text-center px-1 rounded",
                        player.role === 'human' ? "bg-blue-900 text-blue-200" :
                        player.role === 'operative' ? "bg-purple-900 text-purple-200" : "bg-red-900 text-red-200",
                        isDead && "relative z-20"
                      )}>
                        {player.role === 'operative' ? '👁️ OPERATIVE' : player.role === 'ai_infiltrator' ? '🤖 AI' : '👤 HUMAN'}
                      </div>
                    )}

                    {/* Status Badges */}
                    {!isDead && (
                      <div className="flex justify-center gap-1 mt-2">
                        {isPresident && <Badge variant="outline" className="bg-yellow-900/50 text-yellow-200 border-yellow-700 text-[10px] px-1">SPKR</Badge>}
                        {isChancellor && <Badge variant="outline" className="bg-orange-900/50 text-orange-200 border-orange-700 text-[10px] px-1">LDR</Badge>}
                      </div>
                    )}
                    
                    {isSpeaking && !isDead && (
                      <div className="absolute -top-2 -right-2">
                        <SpeakingIndicator isSpeaking={true} />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Discussion Log */}
      <Card className="bg-slate-800/50 border-slate-700 flex-1 min-h-0 flex flex-col">
        <CardHeader className="pb-2 shrink-0">
          <div className="flex items-center justify-between">
            <CardTitle className="text-white text-lg">💬 Congressional Record</CardTitle>
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-400">Auto-scroll</span>
              <Switch
                checked={autoScroll}
                onCheckedChange={setAutoScroll}
                className="data-[state=checked]:bg-blue-600"
              />
            </div>
          </div>
        </CardHeader>
        <CardContent className="flex-1 min-h-0 overflow-hidden pb-4">
          <ScrollArea className="h-full pr-4" ref={scrollAreaRef}>
            <div className="space-y-2">
              {messages.map((message) => {
                const humanPlayer = getHumanPlayer(players);
                const mentionsHuman = humanPlayer && message.content.includes(humanPlayer.name) && message.playerId !== humanPlayer.id;
                
                return (
                  <div
                    key={message.id}
                    className={cn(
                      "p-2 rounded text-sm transition-colors",
                      message.type === "system"
                        ? "bg-slate-700/50 text-slate-400 italic border-l-2 border-slate-600"
                        : mentionsHuman
                          ? "bg-yellow-900/20 text-yellow-100 border-l-2 border-yellow-500 shadow-[inset_0_0_10px_rgba(234,179,8,0.1)]"
                          : "bg-slate-700/30 text-slate-200"
                    )}
                  >
                    {message.type !== "system" && (
                      <span className={cn(
                        "font-bold mr-2",
                        mentionsHuman ? "text-yellow-400" : "text-blue-400"
                      )}>
                        Rep. {message.playerName}:
                      </span>
                    )}
                    {mentionsHuman ? (
                      <span>
                        {message.content.split(humanPlayer!.name).map((part, i, arr) => (
                          <React.Fragment key={i}>
                            {part}
                            {i < arr.length - 1 && (
                              <span className="font-bold text-yellow-400 bg-yellow-900/40 px-1 rounded">
                                {humanPlayer!.name}
                              </span>
                            )}
                          </React.Fragment>
                        ))}
                      </span>
                    ) : (
                      message.content
                    )}
                  </div>
                );
              })}
              <div ref={messagesEndRef} />
            </div>
          </ScrollArea>
        </CardContent>
        {isDiscussionInput ? (
          <div className="p-3 border-t border-slate-700 bg-slate-900/50 animate-in slide-in-from-bottom-2 duration-300">
            <div className="flex flex-col gap-2">
              <div className="flex justify-between items-center text-xs text-slate-400">
                <span className="font-bold text-yellow-400 animate-pulse flex items-center gap-2">
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-yellow-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-yellow-500"></span>
                  </span>
                  IT'S YOUR TURN TO SPEAK!
                </span>
                <span>{pendingInput.timeRemainingSeconds}s remaining</span>
              </div>
              <textarea
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder="Type your statement..."
                className="w-full h-20 bg-slate-800 border border-slate-600 rounded p-2 text-white focus:outline-none focus:border-liberal resize-none text-sm"
                autoFocus
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    if (inputText.trim()) handleSend();
                  }
                }}
              />
              <div className="flex gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    resolveInput({ statement: "", pass: true });
                    setInputText("");
                  }}
                  className="text-slate-400 hover:text-white"
                >
                  Pass (Stay Silent)
                </Button>
                <Button
                  size="sm"
                  disabled={!inputText.trim()}
                  onClick={handleSend}
                  className="flex-1 bg-liberal hover:bg-liberal/80"
                >
                  SEND MESSAGE
                </Button>
              </div>
            </div>
          </div>
        ) : (
          hasHumanPlayer(players) && (phase === "election_nomination" || phase === "election_voting" || phase === "introduction") && (
            <div className="p-3 border-t border-slate-700 bg-slate-900/50">
              <Button
                onClick={handleRequestSpeak}
                disabled={speakRequested}
                className={cn(
                  "w-full gap-2 font-bold tracking-wide transition-all",
                  speakRequested
                    ? "bg-slate-700 text-slate-400 cursor-not-allowed"
                    : "bg-liberal hover:bg-liberal/80 text-white shadow-[0_0_15px_rgba(59,130,246,0.3)] hover:shadow-[0_0_20px_rgba(59,130,246,0.5)]"
                )}
              >
                <MessageSquarePlus className="w-4 h-4" />
                {speakRequested ? "REQUEST QUEUED..." : "REQUEST TO SPEAK"}
              </Button>
            </div>
          )
        )}
      </Card>
    </div>
  );
}
