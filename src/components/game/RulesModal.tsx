import React from 'react';
import { GlassCard, GlassCardHeader, GlassCardTitle, GlassCardContent } from "@/components/ui/glass-card";
import { RetroButton } from "@/components/ui/retro-button";
import { X, Shield, Cpu, Zap, Skull, Vote, FileText } from "lucide-react";

interface RulesModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function RulesModal({ isOpen, onClose }: RulesModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="absolute inset-0" onClick={onClose} />
      <GlassCard className="w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col relative z-10 border-blue-500/50 shadow-2xl shadow-blue-500/20">
        <GlassCardHeader className="flex flex-row items-center justify-between shrink-0 border-b border-white/10 bg-slate-900/50">
          <div className="flex items-center gap-3">
            <Shield className="w-6 h-6 text-blue-500" />
            <GlassCardTitle className="text-2xl text-blue-500 tracking-widest">CONGRESSIONAL PROCEDURES</GlassCardTitle>
          </div>
          <RetroButton variant="ghost" size="icon" onClick={onClose}>
            <X className="w-6 h-6" />
          </RetroButton>
        </GlassCardHeader>
        
        <GlassCardContent className="overflow-y-auto p-0">
          <div className="grid md:grid-cols-2 gap-0 h-full">
            {/* Left Column: Roles & Objectives */}
            <div className="p-6 space-y-8 border-r border-white/10 bg-slate-900/30">
              <section>
                <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                  <span className="text-2xl">🎯</span> OBJECTIVES
                </h3>
                <div className="space-y-4">
                  <div className="bg-blue-950/30 p-4 rounded border border-blue-500/30">
                    <h4 className="text-blue-500 font-bold mb-2 flex items-center gap-2">
                      <Shield className="w-4 h-4" /> HUMAN TEAM (Blue)
                    </h4>
                    <ul className="list-disc list-inside text-sm text-slate-300 space-y-1">
                      <li>Pass <span className="text-white font-bold">5 Human Rights Acts</span></li>
                      <li>OR <span className="text-white font-bold">Expel The Operative</span> (Assassinate)</li>
                    </ul>
                  </div>
                  
                  <div className="bg-red-950/30 p-4 rounded border border-red-500/30">
                    <h4 className="text-red-500 font-bold mb-2 flex items-center gap-2">
                      <Cpu className="w-4 h-4" /> AI TEAM (Red)
                    </h4>
                    <ul className="list-disc list-inside text-sm text-slate-300 space-y-1">
                      <li>Pass <span className="text-white font-bold">6 AI Advancement Acts</span></li>
                      <li>OR The Operative elected <span className="text-white font-bold">Majority Leader</span> after 3 AI Acts</li>
                    </ul>
                  </div>
                </div>
              </section>

              <section>
                <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                  <span className="text-2xl">🎭</span> ROLES
                </h3>
                <div className="space-y-4">
                  <div className="flex gap-3">
                    <div className="w-10 h-10 rounded bg-blue-500/20 flex items-center justify-center text-2xl border border-blue-500/50 shrink-0">👤</div>
                    <div>
                      <h4 className="text-blue-500 font-bold text-sm">HUMAN</h4>
                      <p className="text-xs text-slate-400">The majority. You don't know who anyone is. You must deduce the truth from voting patterns and actions.</p>
                    </div>
                  </div>
                  
                  <div className="flex gap-3">
                    <div className="w-10 h-10 rounded bg-red-500/20 flex items-center justify-center text-2xl border border-red-500/50 shrink-0">🤖</div>
                    <div>
                      <h4 className="text-red-500 font-bold text-sm">AI INFILTRATOR</h4>
                      <p className="text-xs text-slate-400">The minority. You know each other and The Operative. You must deceive Humans and install The Operative.</p>
                    </div>
                  </div>
                  
                  <div className="flex gap-3">
                    <div className="w-10 h-10 rounded bg-purple-500/20 flex items-center justify-center text-2xl border border-purple-500/50 shrink-0">👁️</div>
                    <div>
                      <h4 className="text-purple-400 font-bold text-sm">THE OPERATIVE</h4>
                      <p className="text-xs text-slate-400">The ultimate threat. In large games, you don't know your teammates. You must act Human to gain trust and power.</p>
                    </div>
                  </div>
                </div>
              </section>
            </div>

            {/* Right Column: Gameplay Loop */}
            <div className="p-6 space-y-8 bg-slate-900/10">
              <section>
                <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                  <span className="text-2xl">🔄</span> GAME FLOW
                </h3>
                
                <div className="relative space-y-6 pl-4 border-l-2 border-slate-700 ml-2">
                  <div className="relative">
                    <div className="absolute -left-[21px] top-0 w-4 h-4 rounded-full bg-slate-700 border-2 border-slate-900" />
                    <h4 className="text-white font-bold text-sm flex items-center gap-2">
                      <Vote className="w-4 h-4 text-yellow-500" /> 1. NOMINATION
                    </h4>
                    <p className="text-xs text-slate-400 mt-1">
                      The <span className="text-yellow-500">Speaker</span> nominates a <span className="text-orange-500">Majority Leader</span>.
                    </p>
                  </div>

                  <div className="relative">
                    <div className="absolute -left-[21px] top-0 w-4 h-4 rounded-full bg-slate-700 border-2 border-slate-900" />
                    <h4 className="text-white font-bold text-sm flex items-center gap-2">
                      <Vote className="w-4 h-4 text-green-500" /> 2. VOTING
                    </h4>
                    <p className="text-xs text-slate-400 mt-1">
                      All representatives vote <span className="text-green-400">AYE</span> or <span className="text-red-400">NAY</span>.
                      <br/>If rejected: Gridlock Tracker advances (3 fails = Auto-Pass).
                      <br/>If confirmed: Proceed to Legislative Session.
                    </p>
                  </div>

                  <div className="relative">
                    <div className="absolute -left-[21px] top-0 w-4 h-4 rounded-full bg-slate-700 border-2 border-slate-900" />
                    <h4 className="text-white font-bold text-sm flex items-center gap-2">
                      <FileText className="w-4 h-4 text-blue-400" /> 3. LEGISLATIVE SESSION
                    </h4>
                    <p className="text-xs text-slate-400 mt-1">
                      Speaker draws 3 acts, discards 1.
                      <br/>Majority Leader receives 2, discards 1, passes the last one.
                    </p>
                  </div>

                  <div className="relative">
                    <div className="absolute -left-[21px] top-0 w-4 h-4 rounded-full bg-slate-700 border-2 border-slate-900" />
                    <h4 className="text-white font-bold text-sm flex items-center gap-2">
                      <Zap className="w-4 h-4 text-purple-400" /> 4. EXECUTIVE ACTION
                    </h4>
                    <p className="text-xs text-slate-400 mt-1">
                      If an <span className="text-red-500">AI Advancement Act</span> is passed, the Speaker may gain a power:
                    </p>
                    <ul className="mt-2 space-y-2">
                      <li className="flex items-start gap-2 text-xs text-slate-300">
                        <span className="bg-slate-800 p-1 rounded">🔍</span>
                        <span><strong>Background Verification:</strong> Check a representative's Party Membership.</span>
                      </li>
                      <li className="flex items-start gap-2 text-xs text-slate-300">
                        <span className="bg-slate-800 p-1 rounded">🗳️</span>
                        <span><strong>Emergency Session:</strong> Choose the next Speaker.</span>
                      </li>
                      <li className="flex items-start gap-2 text-xs text-slate-300">
                        <span className="bg-slate-800 p-1 rounded">💀</span>
                        <span><strong>Expulsion:</strong> Remove a representative from the game.</span>
                      </li>
                    </ul>
                  </div>
                </div>
              </section>
            </div>
          </div>
        </GlassCardContent>
      </GlassCard>
    </div>
  );
}
