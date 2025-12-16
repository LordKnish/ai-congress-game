export interface DebugLog {
  id: string;
  timestamp: Date;
  type: "night" | "discussion" | "vote" | "system";
  playerName: string;
  modelId: string;
  prompt?: string;
  response?: string;
  reasoning?: string; // New field for AI reasoning
  actionDescription?: string; // Human readable description of the action taken
  tokens?: {
    prompt: number;
    completion: number;
    total: number;
  };
  responseTime?: number;
}

// Global debug log store
export const debugLogs: DebugLog[] = [];

export function addDebugLog(log: Omit<DebugLog, "id" | "timestamp">) {
  debugLogs.push({
    ...log,
    id: `log_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    timestamp: new Date(),
  });
}

export function clearDebugLogs() {
  debugLogs.length = 0;
}

export function getDebugLogs() {
  return debugLogs;
}
