
"use client";

import React, { useState } from "react";
import { GlassCard, GlassCardContent, GlassCardDescription, GlassCardHeader, GlassCardTitle } from "@/components/ui/glass-card";
import { RetroButton } from "@/components/ui/retro-button";
import { Switch } from "@/components/ui/switch";
import { Slider } from "@/components/ui/slider";
import { useSettings } from "@/context/SettingsContext";
import { useTTS } from "@/context/TTSContext";
import { Volume2, VolumeX, Play, Square } from "lucide-react";

export function TTSSettings() {
  const { state, setTtsApiKey, updateTtsSettings, saveToLocalStorage } = useSettings();
  const { tts } = state.settings;
  const apiKey = state.ttsApiKey;
  
  const { speak, stop, state: ttsState } = useTTS();
  const [isTesting, setIsTesting] = useState(false);

  const handleTestVoice = () => {
    if (ttsState.isPlaying) {
      stop();
      setIsTesting(false);
    } else {
      setIsTesting(true);
      speak(
        "Hello! Lets get this game going!",
        "test_player",
        "gpt-4o", // Use a default model for test
        "human" // Use a default role for test
      );
    }
  };

  return (
    <GlassCard className="lg:col-span-2">
      <GlassCardHeader>
        <div className="flex items-center justify-between">
          <div>
            <GlassCardTitle className="text-white flex items-center gap-2 font-mono uppercase tracking-wider text-lg">
              <Volume2 className="w-5 h-5" />
              Audio Uplink
            </GlassCardTitle>
            <GlassCardDescription className="text-xs">
              Text-to-Speech Module
            </GlassCardDescription>
          </div>
          <Switch
            checked={tts.enabled}
            onCheckedChange={(checked) => updateTtsSettings({ enabled: checked })}
            className="data-[state=checked]:bg-liberal"
          />
        </div>
      </GlassCardHeader>
      
      {tts.enabled && (
        <GlassCardContent className="space-y-6">
          {/* Provider Selection */}
          <div className="space-y-3">
            <label className="text-xs text-slate-400 font-mono uppercase">Provider</label>
            <div className="grid grid-cols-2 gap-2">
              <div
                className={`cursor-pointer rounded-sm border p-3 text-center transition-all ${
                  tts.provider === "elevenlabs"
                    ? "border-liberal bg-liberal/10 text-white"
                    : "border-slate-700 bg-slate-800/30 text-slate-400 hover:border-slate-500"
                }`}
                onClick={() => updateTtsSettings({ provider: "elevenlabs" })}
              >
                <div className="font-medium text-xs font-mono uppercase">ElevenLabs</div>
              </div>
              <div
                className={`cursor-pointer rounded-sm border p-3 text-center transition-all ${
                  tts.provider === "web-speech"
                    ? "border-liberal bg-liberal/10 text-white"
                    : "border-slate-700 bg-slate-800/30 text-slate-400 hover:border-slate-500"
                }`}
                onClick={() => updateTtsSettings({ provider: "web-speech" })}
              >
                <div className="font-medium text-xs font-mono uppercase">Web Speech API</div>
              </div>
            </div>
          </div>

          {/* API Key (Only for ElevenLabs) */}
          {tts.provider === "elevenlabs" && (
            <div className="space-y-2">
              <label className="text-xs text-slate-400 font-mono uppercase block">ElevenLabs Key</label>
              <div className="flex gap-2">
                <input
                  type="password"
                  placeholder="xi-..."
                  value={apiKey}
                  onChange={(e) => setTtsApiKey(e.target.value)}
                  className="flex-1 rounded-none border border-slate-600 bg-slate-900/50 px-3 py-2 text-white placeholder:text-slate-600 focus:border-liberal focus:outline-none focus:ring-1 focus:ring-liberal font-mono text-sm"
                />
                <RetroButton variant="outline" onClick={saveToLocalStorage}>
                  SAVE
                </RetroButton>
              </div>
              <p className="text-[10px] text-slate-500 font-mono">
                // REQUIRED FOR AUDIO OUTPUT
              </p>
            </div>
          )}

          {/* Volume & Speed */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-3">
              <div className="flex justify-between">
                <label className="text-xs text-slate-400 font-mono uppercase">Volume</label>
                <span className="text-xs text-liberal font-mono">{Math.round(tts.volume * 100)}%</span>
              </div>
              <Slider
                value={[tts.volume]}
                min={0}
                max={1}
                step={0.05}
                onValueChange={([value]) => updateTtsSettings({ volume: value })}
                className="[&>.relative>.absolute]:bg-liberal"
              />
            </div>

            <div className="space-y-3">
              <div className="flex justify-between">
                <label className="text-xs text-slate-400 font-mono uppercase">Playback Speed</label>
                <span className="text-xs text-liberal font-mono">{tts.playbackRate}x</span>
              </div>
              <div className="flex gap-2">
                {[0.75, 1, 1.25, 1.5].map((rate) => (
                  <RetroButton
                    key={rate}
                    variant={tts.playbackRate === rate ? "default" : "outline"}
                    size="sm"
                    onClick={() => updateTtsSettings({ playbackRate: rate })}
                    className="flex-1"
                  >
                    {rate}x
                  </RetroButton>
                ))}
              </div>
            </div>
          </div>

          {/* Voice Mode */}
          <div className="space-y-3">
            <label className="text-xs text-slate-400 font-mono uppercase">Voice Assignment Mode</label>
            <div className="grid grid-cols-3 gap-2">
              <div
                className={`cursor-pointer rounded-sm border p-3 text-center transition-all ${
                  tts.voiceMode === "model"
                    ? "border-liberal bg-liberal/10 text-white"
                    : "border-slate-700 bg-slate-800/30 text-slate-400 hover:border-slate-500"
                }`}
                onClick={() => updateTtsSettings({ voiceMode: "model" })}
              >
                <div className="font-medium text-xs font-mono uppercase">Per Model</div>
              </div>
              <div
                className={`cursor-pointer rounded-sm border p-3 text-center transition-all ${
                  tts.voiceMode === "role"
                    ? "border-liberal bg-liberal/10 text-white"
                    : "border-slate-700 bg-slate-800/30 text-slate-400 hover:border-slate-500"
                }`}
                onClick={() => updateTtsSettings({ voiceMode: "role" })}
              >
                <div className="font-medium text-xs font-mono uppercase">Per Role</div>
              </div>
              <div
                className={`cursor-pointer rounded-sm border p-3 text-center transition-all ${
                  tts.voiceMode === "random"
                    ? "border-liberal bg-liberal/10 text-white"
                    : "border-slate-700 bg-slate-800/30 text-slate-400 hover:border-slate-500"
                }`}
                onClick={() => updateTtsSettings({ voiceMode: "random" })}
              >
                <div className="font-medium text-xs font-mono uppercase">Random</div>
              </div>
            </div>
          </div>

          {/* Test Button */}
          <div className="pt-2">
            <RetroButton
              variant="secondary"
              className="w-full gap-2"
              onClick={handleTestVoice}
              disabled={tts.provider === "elevenlabs" && !apiKey}
            >
              {ttsState.isPlaying && isTesting ? (
                <>
                  <Square className="w-4 h-4" /> ABORT TEST
                </>
              ) : (
                <>
                  <Play className="w-4 h-4" /> INITIATE AUDIO TEST
                </>
              )}
            </RetroButton>
          </div>
        </GlassCardContent>
      )}
    </GlassCard>
  );
}
