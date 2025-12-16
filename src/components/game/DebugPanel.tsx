"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useGame } from "@/context/GameContext";
import { ROLES } from "@/types/roles";
import { DebugLog, debugLogs, clearDebugLogs } from "@/lib/debug";
import { hasHumanPlayer } from "@/types/human-input";

export function DebugPanel() {
  const [isOpen, setIsOpen] = useState(false);
  const [selectedLog, setSelectedLog] = useState<DebugLog | null>(null);
  const { state: gameState } = useGame();

  // Hide debug panel if a human is playing
  if (hasHumanPlayer(gameState.players)) {
    return null;
  }

  if (!isOpen) {
    return (
      <Button
        variant="outline"
        size="sm"
        className="fixed bottom-4 right-4 z-50 bg-slate-800 border-slate-600"
        onClick={() => setIsOpen(true)}
      >
        🔧 Debug
      </Button>
    );
  }

  return (
    <div className="fixed bottom-4 right-4 z-50 w-[500px] max-h-[600px] flex flex-col">
      <Card className="bg-slate-900 border-slate-700 flex flex-col h-full">
        <CardHeader className="py-3 px-4 border-b border-slate-700 flex-shrink-0">
          <div className="flex items-center justify-between">
            <CardTitle className="text-white text-sm flex items-center gap-2">
              🔧 Debug Panel
              <Badge variant="secondary" className="text-xs">
                {debugLogs.length} logs
              </Badge>
            </CardTitle>
            <div className="flex gap-2">
              <Button
                variant="ghost"
                size="sm"
                className="h-6 px-2 text-xs"
                onClick={() => clearDebugLogs()}
              >
                Clear
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="h-6 px-2 text-xs"
                onClick={() => setIsOpen(false)}
              >
                ✕
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0 flex-1 overflow-hidden">
          <div className="flex h-[400px]">
            {/* Log List */}
            <div className="w-1/2 border-r border-slate-700">
              <ScrollArea className="h-full">
                <div className="p-2 space-y-1">
                  {debugLogs.length === 0 ? (
                    <p className="text-slate-500 text-xs p-2">No logs yet. Start a game to see AI interactions.</p>
                  ) : (
                    debugLogs.map((log) => (
                      <div
                        key={log.id}
                        onClick={() => setSelectedLog(log)}
                        className={`p-2 rounded cursor-pointer text-xs ${
                          selectedLog?.id === log.id
                            ? "bg-slate-700"
                            : "hover:bg-slate-800"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-white font-medium">
                            {log.playerName} ({log.modelId.split("/").pop()?.split(":")[0] || "AI"})
                          </span>
                          <Badge
                            variant="outline"
                            className="text-[10px] px-1"
                          >
                            {log.type}
                          </Badge>
                        </div>
                        <div className="text-slate-400 text-[10px] mt-1">
                          {log.tokens && `${log.tokens.total} tokens`}
                          {log.tokens && log.responseTime && ` • `}
                          {log.responseTime && `${log.responseTime}ms`}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </ScrollArea>
            </div>

            {/* Log Detail */}
            <div className="w-1/2">
              <ScrollArea className="h-full">
                {selectedLog ? (
                  <div className="p-3 space-y-3">
                    <div>
                      <h4 className="text-slate-400 text-[10px] uppercase mb-1">Player</h4>
                      <p className="text-white text-xs">{selectedLog.playerName}</p>
                    </div>
                    <div>
                      <h4 className="text-slate-400 text-[10px] uppercase mb-1">Model</h4>
                      <p className="text-white text-xs font-mono">{selectedLog.modelId}</p>
                    </div>
                    {selectedLog.tokens && (
                      <div>
                        <h4 className="text-slate-400 text-[10px] uppercase mb-1">Tokens</h4>
                        <p className="text-white text-xs">
                          Prompt: {selectedLog.tokens.prompt} | 
                          Completion: {selectedLog.tokens.completion} | 
                          Total: {selectedLog.tokens.total}
                        </p>
                      </div>
                    )}
                    {selectedLog.responseTime && (
                      <div>
                        <h4 className="text-slate-400 text-[10px] uppercase mb-1">Response Time</h4>
                        <p className="text-white text-xs">{selectedLog.responseTime}ms</p>
                      </div>
                    )}
                    {selectedLog.prompt && (
                      <div>
                        <h4 className="text-slate-400 text-[10px] uppercase mb-1">Prompt</h4>
                        <pre className="text-green-400 text-[10px] font-mono whitespace-pre-wrap bg-slate-800 p-2 rounded max-h-[150px] overflow-auto">
                          {selectedLog.prompt}
                        </pre>
                      </div>
                    )}
                    {selectedLog.actionDescription && (
                      <div>
                        <h4 className="text-slate-400 text-[10px] uppercase mb-1">Action Taken</h4>
                        <div className="text-yellow-400 text-xs font-medium bg-slate-800 p-2 rounded border border-yellow-900/30">
                          {selectedLog.actionDescription}
                        </div>
                      </div>
                    )}
                    {selectedLog.reasoning && (
                      <div>
                        <h4 className="text-slate-400 text-[10px] uppercase mb-1">Reasoning / Thinking</h4>
                        <pre className="text-purple-400 text-[10px] font-mono whitespace-pre-wrap bg-slate-800 p-2 rounded max-h-[150px] overflow-auto">
                          {selectedLog.reasoning}
                        </pre>
                      </div>
                    )}
                    {selectedLog.response && (
                      <div>
                        <h4 className="text-slate-400 text-[10px] uppercase mb-1">Raw Response</h4>
                        <pre className="text-blue-400 text-[10px] font-mono whitespace-pre-wrap bg-slate-800 p-2 rounded max-h-[150px] overflow-auto">
                          {selectedLog.response}
                        </pre>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="p-3 text-slate-500 text-xs">
                    Select a log entry to view details
                  </div>
                )}
              </ScrollArea>
            </div>
          </div>

          {/* Game State Summary */}
          <div className="border-t border-slate-700 p-3">
            <h4 className="text-slate-400 text-[10px] uppercase mb-2">Game State</h4>
            <div className="grid grid-cols-3 gap-2 text-xs">
              <div>
                <span className="text-slate-400">Phase:</span>{" "}
                <span className="text-white">{gameState.phase}</span>
              </div>
              <div>
                <span className="text-slate-400">Players:</span>{" "}
                <span className="text-white">{gameState.players.length}</span>
              </div>
              <div>
                <span className="text-slate-400">Winner:</span>{" "}
                <span className="text-white">{gameState.winner || "TBD"}</span>
              </div>
            </div>
            {gameState.players.length > 0 && (
              <div className="mt-2 space-y-1">
                <h5 className="text-slate-400 text-[10px] uppercase">Role Assignments</h5>
                <div className="flex flex-wrap gap-1">
                  {gameState.players.map((player) => (
                    <Badge
                      key={player.id}
                      variant={
                        player.role === "ai_infiltrator" || player.role === "operative"
                          ? "destructive"
                          : "default"
                      }
                      className="text-[10px]"
                    >
                      {player.name}: {player.role}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
