import React, { useState, useEffect } from 'react';
import { useGame } from '@/context/GameContext';
import { GlassCard, GlassCardHeader, GlassCardTitle, GlassCardDescription, GlassCardContent } from '@/components/ui/glass-card';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { HumanInputRequest } from '@/types/human-input';
import { PolicyType } from '@/types/game';
import { cn } from '@/lib/utils';
import { VictoryAnimation } from './VictoryAnimation';

export function HumanInputModal() {
  const { state, resolveInput } = useGame();
  const { pendingInput, players } = state;

  if (!pendingInput) return null;

  // Discussion input is handled inline in the GameBoard
  if (pendingInput.type === 'discussion') return null;

  // Game over uses full-screen VictoryAnimation
  if (pendingInput.type === 'game_over') {
    return (
      <VictoryAnimation
        winner={pendingInput.winner as "human" | "ai"}
        players={pendingInput.allPlayers || players}
        onComplete={() => resolveInput({ acknowledged: true })}
      />
    );
  }

  const handleClose = () => {
    // Prevent closing without action for most types
    // For info-only types, we can treat close as acknowledgement
    if (['role_reveal', 'investigate_result', 'policy_peek'].includes(pendingInput.type)) {
      resolveInput({ acknowledged: true } as any);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      {/* Backdrop click handler for dismissible modals */}
      {['role_reveal', 'investigate_result', 'policy_peek'].includes(pendingInput.type) && (
        <div className="absolute inset-0" onClick={handleClose} />
      )}
      
      <GlassCard className="w-full max-w-lg relative z-10 border-liberal/50 shadow-2xl shadow-liberal/20 max-h-[90vh] flex flex-col">
        <GlassCardHeader className="border-b border-white/10 bg-slate-900/50 shrink-0">
          <GlassCardTitle className="text-xl font-bold text-liberal tracking-widest">
            {getTitle(pendingInput)}
          </GlassCardTitle>
          <GlassCardDescription className="text-slate-400">
            {getDescription(pendingInput)}
          </GlassCardDescription>
        </GlassCardHeader>

        <GlassCardContent className="p-6 overflow-y-auto">
          <InputContent request={pendingInput} onResolve={resolveInput} />
        </GlassCardContent>
      </GlassCard>
    </div>
  );
}

function getTitle(request: HumanInputRequest): string {
  switch (request.type) {
    case 'role_reveal': return 'CONFIDENTIAL: YOUR ASSIGNMENT';
    case 'nomination': return 'NOMINATE MAJORITY LEADER';
    case 'vote': return 'CAST YOUR VOTE';
    case 'president_discard': return 'PRESIDENTIAL ACTION';
    case 'chancellor_discard': return 'MAJORITY LEADER ACTION';
    case 'discussion': return 'FLOOR DEBATE';
    case 'investigate': return 'BACKGROUND VERIFICATION';
    case 'investigate_result': return 'VERIFICATION RESULT';
    case 'special_election': return 'SPECIAL ELECTION';
    case 'execution': return 'EXECUTIVE ORDER: EXPULSION';
    case 'policy_peek': return 'CLASSIFIED BRIEFING';
    case 'veto_request': return 'VETO REQUEST';
    case 'game_over': return 'SESSION ADJOURNED';
    default: return 'ACTION REQUIRED';
  }
}

function getDescription(request: HumanInputRequest): string {
  switch (request.type) {
    case 'role_reveal': return 'Memorize your role and objectives.';
    case 'nomination': return 'Choose a representative to serve as Majority Leader.';
    case 'vote': return `Vote on the proposed government: Speaker ${request.presidentName} and Majority Leader ${request.chancellorName}.`;
    case 'president_discard': return 'Review the legislative docket and discard one act.';
    case 'chancellor_discard': return 'Review the acts passed by the Speaker and enact one.';
    case 'discussion': return 'Make a statement to the Congress.';
    case 'investigate': return 'Choose a representative to investigate their true party allegiance.';
    case 'investigate_result': return `Intelligence report on Rep. ${request.targetName}.`;
    case 'special_election': return 'Choose the next Speaker of the Congress.';
    case 'execution': return 'Choose a representative to expel from the Congress permanently.';
    case 'policy_peek': return 'Preview the next 3 acts in the legislative docket.';
    case 'veto_request': return `Majority Leader ${request.chancellorName} has proposed a veto. Do you accept?`;
    case 'game_over': return 'The game has concluded. Review the results.';
    default: return 'Please complete the required action.';
  }
}

function InputContent({ request, onResolve }: { request: HumanInputRequest, onResolve: (response: any) => void }) {
  switch (request.type) {
    case 'role_reveal': return <RoleRevealInput request={request} onResolve={onResolve} />;
    case 'nomination': return <NominationInput request={request} onResolve={onResolve} />;
    case 'vote': return <VoteInput request={request} onResolve={onResolve} />;
    case 'president_discard': return <PresidentDiscardInput request={request} onResolve={onResolve} />;
    case 'chancellor_discard': return <ChancellorDiscardInput request={request} onResolve={onResolve} />;
    case 'discussion': return <DiscussionInput request={request} onResolve={onResolve} />;
    case 'investigate': return <InvestigateInput request={request} onResolve={onResolve} />;
    case 'investigate_result': return <InvestigateResultInput request={request} onResolve={onResolve} />;
    case 'special_election': return <SpecialElectionInput request={request} onResolve={onResolve} />;
    case 'execution': return <ExecutionInput request={request} onResolve={onResolve} />;
    case 'policy_peek': return <PolicyPeekInput request={request} onResolve={onResolve} />;
    case 'veto_request': return <VetoRequestInput request={request} onResolve={onResolve} />;
    case 'game_over': return <GameOverInput request={request} onResolve={onResolve} />;
    default: return <div>Unknown request type</div>;
  }
}

// --- Sub-components ---

function RoleRevealInput({ request, onResolve }: { request: any, onResolve: (r: any) => void }) {
  return (
    <div className="space-y-6 text-center">
      <div className="space-y-2">
        <div className="text-sm text-slate-400 uppercase tracking-widest">Your Role</div>
        <div className={cn(
          "text-4xl font-black tracking-tighter py-4 rounded-lg border-2",
          request.role === 'human' ? "text-blue-400 border-blue-500/30 bg-blue-900/20" :
          request.role === 'operative' ? "text-purple-400 border-purple-500/30 bg-purple-900/20" :
          "text-red-400 border-red-500/30 bg-red-900/20"
        )}>
          {request.role === 'human' ? 'HUMAN' : request.role === 'operative' ? 'THE OPERATIVE' : 'AI INFILTRATOR'}
        </div>
      </div>

      <div className="space-y-2">
        <div className="text-sm text-slate-400 uppercase tracking-widest">Party Membership</div>
        <div className={cn(
          "text-2xl font-bold",
          request.party === 'human' ? "text-blue-400" : "text-red-400"
        )}>
          {request.party === 'human' ? 'HUMAN PARTY' : 'AI PARTY'}
        </div>
      </div>

      {request.knownPlayers && request.knownPlayers.length > 0 && (
        <div className="space-y-2 bg-slate-800/50 p-4 rounded border border-slate-700">
          <div className="text-sm text-slate-400 uppercase tracking-widest mb-2">Known Intelligence</div>
          <ul className="space-y-1">
            {request.knownPlayers.map((p: any) => (
              <li key={p.id} className="text-sm">
                <span className="font-bold text-white">{p.name}</span> is <span className={cn(
                  "font-bold",
                  p.role === 'operative' ? "text-purple-400" : "text-red-400"
                )}>{p.role === 'operative' ? 'THE OPERATIVE' : 'AI INFILTRATOR'}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="bg-slate-800/50 p-4 rounded border border-slate-700 text-left">
        <div className="text-sm text-slate-400 uppercase tracking-widest mb-2">Objective</div>
        <p className="text-sm text-slate-200">{request.winCondition}</p>
      </div>

      <Button onClick={() => onResolve({ acknowledged: true })} className="w-full bg-liberal hover:bg-liberal/80">
        I UNDERSTAND
      </Button>
    </div>
  );
}

function NominationInput({ request, onResolve }: { request: any, onResolve: (r: any) => void }) {
  const [selectedId, setSelectedId] = useState<string | null>(null);

  return (
    <div className="space-y-4">
      <ScrollArea className="h-[300px] pr-4">
        <div className="grid grid-cols-1 gap-2">
          {request.eligiblePlayers.map((player: any) => (
            <div
              key={player.id}
              onClick={() => setSelectedId(player.id)}
              className={cn(
                "p-3 rounded border cursor-pointer transition-all flex items-center justify-between",
                selectedId === player.id
                  ? "bg-liberal/20 border-liberal text-white"
                  : "bg-slate-800/50 border-slate-700 text-slate-300 hover:bg-slate-800 hover:border-slate-600"
              )}
            >
              <span className="font-bold">Rep. {player.name}</span>
              {selectedId === player.id && <span className="text-liberal">✓</span>}
            </div>
          ))}
        </div>
      </ScrollArea>
      <Button 
        disabled={!selectedId} 
        onClick={() => onResolve({ nomineeId: selectedId })} 
        className="w-full bg-liberal hover:bg-liberal/80"
      >
        NOMINATE CANDIDATE
      </Button>
    </div>
  );
}

function VoteInput({ request, onResolve }: { request: any, onResolve: (r: any) => void }) {
  return (
    <div className="space-y-6">
      {request.fascistPolicies >= 3 && (
        <div className="p-3 bg-red-900/20 border border-red-500/50 rounded text-red-200 text-sm text-center animate-pulse">
          ⚠️ WARNING: If The Operative is elected Majority Leader, AIs WIN IMMEDIATELY!
        </div>
      )}
      
      <div className="grid grid-cols-2 gap-4">
        <Button
          onClick={() => onResolve({ vote: true })}
          className="h-32 text-2xl font-black bg-green-600 hover:bg-green-500 border-b-4 border-green-800 active:border-b-0 active:translate-y-1 transition-all"
        >
          AYE
          <span className="block text-xs font-normal mt-2 opacity-80">VOTE YES</span>
        </Button>
        <Button
          onClick={() => onResolve({ vote: false })}
          className="h-32 text-2xl font-black bg-red-600 hover:bg-red-500 border-b-4 border-red-800 active:border-b-0 active:translate-y-1 transition-all"
        >
          NAY
          <span className="block text-xs font-normal mt-2 opacity-80">VOTE NO</span>
        </Button>
      </div>
    </div>
  );
}

function PresidentDiscardInput({ request, onResolve }: { request: any, onResolve: (r: any) => void }) {
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);

  return (
    <div className="space-y-4">
      <p className="text-sm text-slate-300 text-center mb-4">
        Select ONE act to <span className="text-red-400 font-bold">DISCARD</span>.
        <br/>The other two will be passed to the Majority Leader.
      </p>
      
      <div className="grid grid-cols-3 gap-2">
        {request.policies.map((policy: PolicyType, idx: number) => (
          <div
            key={idx}
            onClick={() => setSelectedIdx(idx)}
            className={cn(
              "h-40 rounded border-2 cursor-pointer transition-all flex flex-col items-center justify-center p-2 text-center gap-2",
              selectedIdx === idx
                ? "ring-4 ring-red-500 ring-offset-2 ring-offset-slate-900 scale-105 z-10"
                : "hover:scale-105",
              policy === 'human' 
                ? "bg-blue-600 border-blue-400 text-white" 
                : "bg-red-600 border-red-400 text-white"
            )}
          >
            <span className="text-3xl">{policy === 'human' ? '🕊️' : '🤖'}</span>
            <span className="font-bold text-xs leading-tight">
              {policy === 'human' ? 'HUMAN RIGHTS' : 'AI ADVANCEMENT'}
            </span>
            {selectedIdx === idx && (
              <span className="bg-red-900 text-white text-[10px] px-2 py-1 rounded-full font-bold mt-1">
                DISCARD
              </span>
            )}
          </div>
        ))}
      </div>
      
      <Button 
        disabled={selectedIdx === null} 
        onClick={() => onResolve({ discardIndex: selectedIdx })} 
        className="w-full bg-red-600 hover:bg-red-500 text-white mt-4"
      >
        DISCARD SELECTED ACT
      </Button>
    </div>
  );
}

function ChancellorDiscardInput({ request, onResolve }: { request: any, onResolve: (r: any) => void }) {
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);

  return (
    <div className="space-y-4">
      <p className="text-sm text-slate-300 text-center mb-4">
        Select ONE act to <span className="text-red-400 font-bold">DISCARD</span>.
        <br/>The other one will be <span className="text-green-400 font-bold">ENACTED</span>.
      </p>
      
      <div className="grid grid-cols-2 gap-4 px-8">
        {request.policies.map((policy: PolicyType, idx: number) => (
          <div
            key={idx}
            onClick={() => setSelectedIdx(idx)}
            className={cn(
              "h-48 rounded border-2 cursor-pointer transition-all flex flex-col items-center justify-center p-2 text-center gap-2",
              selectedIdx === idx
                ? "ring-4 ring-red-500 ring-offset-2 ring-offset-slate-900 scale-105 z-10"
                : "hover:scale-105",
              policy === 'human' 
                ? "bg-blue-600 border-blue-400 text-white" 
                : "bg-red-600 border-red-400 text-white"
            )}
          >
            <span className="text-4xl">{policy === 'human' ? '🕊️' : '🤖'}</span>
            <span className="font-bold text-sm leading-tight">
              {policy === 'human' ? 'HUMAN RIGHTS' : 'AI ADVANCEMENT'}
            </span>
            {selectedIdx === idx ? (
              <span className="bg-red-900 text-white text-xs px-2 py-1 rounded-full font-bold mt-2">
                DISCARD
              </span>
            ) : (
              <span className="bg-green-900 text-white text-xs px-2 py-1 rounded-full font-bold mt-2 opacity-50">
                ENACT
              </span>
            )}
          </div>
        ))}
      </div>
      
      <div className="flex gap-2 mt-4">
        {request.canVeto && (
          <Button 
            variant="outline"
            onClick={() => onResolve({ discardIndex: 0, veto: true })} 
            className="flex-1 border-yellow-500 text-yellow-500 hover:bg-yellow-500/10"
          >
            PROPOSE VETO
          </Button>
        )}
        <Button 
          disabled={selectedIdx === null} 
          onClick={() => onResolve({ discardIndex: selectedIdx, veto: false })} 
          className={cn("bg-red-600 hover:bg-red-500 text-white", request.canVeto ? "flex-1" : "w-full")}
        >
          DISCARD & ENACT OTHER
        </Button>
      </div>
    </div>
  );
}

function DiscussionInput({ request, onResolve }: { request: any, onResolve: (r: any) => void }) {
  const [statement, setStatement] = useState("");

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center text-sm">
        <span className="text-slate-400">Your Statement</span>
        <span className="text-slate-500 text-xs italic">Take your time...</span>
      </div>
      
      <textarea
        value={statement}
        onChange={(e) => setStatement(e.target.value)}
        placeholder="Type your statement here..."
        className="w-full h-32 bg-slate-800 border border-slate-700 rounded p-3 text-white focus:outline-none focus:border-liberal resize-none"
        autoFocus
      />
      
      <div className="flex gap-2">
        <Button 
          variant="ghost" 
          onClick={() => onResolve({ statement: "", pass: true })}
          className="text-slate-400 hover:text-white"
        >
          Pass (Stay Silent)
        </Button>
        <Button 
          disabled={!statement.trim()} 
          onClick={() => onResolve({ statement })} 
          className="flex-1 bg-liberal hover:bg-liberal/80"
        >
          SUBMIT STATEMENT
        </Button>
      </div>
    </div>
  );
}

function InvestigateInput({ request, onResolve }: { request: any, onResolve: (r: any) => void }) {
  const [selectedId, setSelectedId] = useState<string | null>(null);

  return (
    <div className="space-y-4">
      <p className="text-sm text-slate-300 mb-2">
        Select a representative to investigate. You will see their Party Membership card.
      </p>
      <ScrollArea className="h-[300px] pr-4">
        <div className="grid grid-cols-1 gap-2">
          {request.eligiblePlayers.map((player: any) => (
            <div
              key={player.id}
              onClick={() => setSelectedId(player.id)}
              className={cn(
                "p-3 rounded border cursor-pointer transition-all flex items-center justify-between",
                selectedId === player.id
                  ? "bg-liberal/20 border-liberal text-white"
                  : "bg-slate-800/50 border-slate-700 text-slate-300 hover:bg-slate-800 hover:border-slate-600"
              )}
            >
              <span className="font-bold">Rep. {player.name}</span>
              {selectedId === player.id && <span className="text-liberal">🔍</span>}
            </div>
          ))}
        </div>
      </ScrollArea>
      <Button 
        disabled={!selectedId} 
        onClick={() => onResolve({ targetId: selectedId })} 
        className="w-full bg-liberal hover:bg-liberal/80"
      >
        INVESTIGATE
      </Button>
    </div>
  );
}

function InvestigateResultInput({ request, onResolve }: { request: any, onResolve: (r: any) => void }) {
  return (
    <div className="space-y-6 text-center">
      <div className="text-sm text-slate-400">Intelligence Report for</div>
      <div className="text-xl font-bold text-white">Rep. {request.targetName}</div>
      
      <div className="py-8">
        <div className="text-sm text-slate-400 uppercase tracking-widest mb-2">Party Membership</div>
        <div className={cn(
          "text-4xl font-black tracking-tighter py-6 rounded-lg border-2",
          request.result === 'human' ? "text-blue-400 border-blue-500/30 bg-blue-900/20" : "text-red-400 border-red-500/30 bg-red-900/20"
        )}>
          {request.result === 'human' ? 'HUMAN PARTY' : 'AI PARTY'}
        </div>
      </div>
      
      <p className="text-xs text-slate-500 italic">
        This information is private. You may choose to share it truthfully or lie about it.
      </p>

      <Button onClick={() => onResolve({ acknowledged: true })} className="w-full bg-liberal hover:bg-liberal/80">
        ACKNOWLEDGE
      </Button>
    </div>
  );
}

function SpecialElectionInput({ request, onResolve }: { request: any, onResolve: (r: any) => void }) {
  const [selectedId, setSelectedId] = useState<string | null>(null);

  return (
    <div className="space-y-4">
      <p className="text-sm text-slate-300 mb-2">
        Select the next Speaker. They will nominate a Majority Leader for the next session.
      </p>
      <ScrollArea className="h-[300px] pr-4">
        <div className="grid grid-cols-1 gap-2">
          {request.eligiblePlayers.map((player: any) => (
            <div
              key={player.id}
              onClick={() => setSelectedId(player.id)}
              className={cn(
                "p-3 rounded border cursor-pointer transition-all flex items-center justify-between",
                selectedId === player.id
                  ? "bg-liberal/20 border-liberal text-white"
                  : "bg-slate-800/50 border-slate-700 text-slate-300 hover:bg-slate-800 hover:border-slate-600"
              )}
            >
              <span className="font-bold">Rep. {player.name}</span>
              {selectedId === player.id && <span className="text-liberal">🗳️</span>}
            </div>
          ))}
        </div>
      </ScrollArea>
      <Button 
        disabled={!selectedId} 
        onClick={() => onResolve({ targetId: selectedId })} 
        className="w-full bg-liberal hover:bg-liberal/80"
      >
        APPOINT SPEAKER
      </Button>
    </div>
  );
}

function ExecutionInput({ request, onResolve }: { request: any, onResolve: (r: any) => void }) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);

  return (
    <div className="space-y-4">
      <p className="text-sm text-slate-300 mb-2">
        Select a representative to <span className="text-red-500 font-bold">EXPEL</span> from the game.
        <br/>This action is permanent.
      </p>
      <ScrollArea className="h-[300px] pr-4">
        <div className="grid grid-cols-1 gap-2">
          {request.eligiblePlayers.map((player: any) => (
            <div
              key={player.id}
              onClick={() => { setSelectedId(player.id); setConfirming(false); }}
              className={cn(
                "p-3 rounded border cursor-pointer transition-all flex items-center justify-between",
                selectedId === player.id
                  ? "bg-red-900/30 border-red-500 text-white"
                  : "bg-slate-800/50 border-slate-700 text-slate-300 hover:bg-slate-800 hover:border-slate-600"
              )}
            >
              <span className="font-bold">Rep. {player.name}</span>
              {selectedId === player.id && <span className="text-red-500">💀</span>}
            </div>
          ))}
        </div>
      </ScrollArea>
      
      {confirming ? (
        <div className="flex gap-2">
          <Button 
            variant="outline" 
            onClick={() => setConfirming(false)}
            className="flex-1"
          >
            CANCEL
          </Button>
          <Button 
            onClick={() => onResolve({ targetId: selectedId, confirmed: true })} 
            className="flex-1 bg-red-600 hover:bg-red-500 text-white"
          >
            CONFIRM EXPULSION
          </Button>
        </div>
      ) : (
        <Button 
          disabled={!selectedId} 
          onClick={() => setConfirming(true)} 
          className="w-full bg-red-600 hover:bg-red-500 text-white"
        >
          EXPEL REPRESENTATIVE
        </Button>
      )}
    </div>
  );
}

function PolicyPeekInput({ request, onResolve }: { request: any, onResolve: (r: any) => void }) {
  return (
    <div className="space-y-6">
      <p className="text-sm text-slate-300 text-center mb-4">
        These are the top 3 acts in the legislative docket.
      </p>
      
      <div className="grid grid-cols-3 gap-2">
        {request.policies.map((policy: PolicyType, idx: number) => (
          <div
            key={idx}
            className={cn(
              "h-40 rounded border-2 flex flex-col items-center justify-center p-2 text-center gap-2",
              policy === 'human' 
                ? "bg-blue-600 border-blue-400 text-white" 
                : "bg-red-600 border-red-400 text-white"
            )}
          >
            <span className="text-3xl">{policy === 'human' ? '🕊️' : '🤖'}</span>
            <span className="font-bold text-xs leading-tight">
              {policy === 'human' ? 'HUMAN RIGHTS' : 'AI ADVANCEMENT'}
            </span>
            <span className="text-[10px] opacity-70">#{idx + 1}</span>
          </div>
        ))}
      </div>
      
      <p className="text-xs text-slate-500 italic text-center">
        This information is private. You may choose to share it truthfully or lie about it.
      </p>

      <Button onClick={() => onResolve({ acknowledged: true })} className="w-full bg-liberal hover:bg-liberal/80">
        ACKNOWLEDGE
      </Button>
    </div>
  );
}

function VetoRequestInput({ request, onResolve }: { request: any, onResolve: (r: any) => void }) {
  return (
    <div className="space-y-6 text-center">
      <p className="text-lg text-white">
        Majority Leader <span className="font-bold text-orange-400">{request.chancellorName}</span> has proposed a Veto.
      </p>
      <p className="text-sm text-slate-400">
        If you agree, both acts will be discarded and the Election Tracker will advance.
        <br/>If you disagree, the Majority Leader MUST enact one of the two acts.
      </p>
      
      <div className="grid grid-cols-2 gap-4 mt-4">
        <Button
          onClick={() => onResolve({ acceptVeto: true })}
          className="h-24 text-xl font-bold bg-yellow-600 hover:bg-yellow-500 border-b-4 border-yellow-800 active:border-b-0 active:translate-y-1 transition-all"
        >
          ACCEPT VETO
        </Button>
        <Button
          onClick={() => onResolve({ acceptVeto: false })}
          className="h-24 text-xl font-bold bg-slate-600 hover:bg-slate-500 border-b-4 border-slate-800 active:border-b-0 active:translate-y-1 transition-all"
        >
          REJECT VETO
        </Button>
      </div>
    </div>
  );
}

function GameOverInput({ request, onResolve }: { request: any, onResolve: (r: any) => void }) {
  // Convert allPlayers to the format expected by VictoryAnimation
  const players = request.allPlayers || [];
  
  return (
    <VictoryAnimation
      winner={request.winner}
      players={players}
      onComplete={() => onResolve({ acknowledged: true })}
    />
  );
}
