
"use client";

import React from "react";
import { cn } from "@/lib/utils";

interface SpeakingIndicatorProps {
  isSpeaking: boolean;
  className?: string;
}

export function SpeakingIndicator({ isSpeaking, className }: SpeakingIndicatorProps) {
  if (!isSpeaking) return null;

  return (
    <div className={cn("flex items-center justify-center gap-1 h-4", className)}>
      <div className="w-1 h-2 bg-yellow-400 rounded-full animate-[pulse_0.6s_ease-in-out_infinite]" />
      <div className="w-1 h-3 bg-yellow-400 rounded-full animate-[pulse_0.6s_ease-in-out_0.2s_infinite]" />
      <div className="w-1 h-2 bg-yellow-400 rounded-full animate-[pulse_0.6s_ease-in-out_0.4s_infinite]" />
    </div>
  );
}
