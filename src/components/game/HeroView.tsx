"use client";

import React, { useState, useEffect, useCallback } from "react";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";
import { RetroButton } from "@/components/ui/retro-button";
import { useSFX } from "@/context/SFXContext";

interface HeroViewProps {
  onEnter: () => void;
}

const TAGLINES = [
  "They walk among us.",
  "They vote among us.", 
  "Trust is a vulnerability.",
  "Democracy's last session.",
];

export function HeroView({ onEnter }: HeroViewProps) {
  const [taglineIndex, setTaglineIndex] = useState(0);
  const [hasInteracted, setHasInteracted] = useState(false);
  const { startBackgroundMusic, stopBackgroundMusic, state: sfxState } = useSFX();

  useEffect(() => {
    const interval = setInterval(() => {
      setTaglineIndex((i) => (i + 1) % TAGLINES.length);
    }, 3500);
    return () => clearInterval(interval);
  }, []);

  // Start background music on first user interaction (browser autoplay policy)
  const handleFirstInteraction = useCallback(() => {
    if (!hasInteracted) {
      setHasInteracted(true);
      startBackgroundMusic();
    }
  }, [hasInteracted, startBackgroundMusic]);

  // Stop background music when leaving hero view
  useEffect(() => {
    return () => {
      stopBackgroundMusic();
    };
  }, [stopBackgroundMusic]);

  // Handle enter with music stop
  const handleEnter = useCallback(() => {
    stopBackgroundMusic();
    onEnter();
  }, [stopBackgroundMusic, onEnter]);

  return (
    <div
      className="relative flex flex-col items-center justify-center h-full w-full cursor-pointer"
      onClick={handleFirstInteraction}
    >
      {/* Click to start music hint */}
      {!hasInteracted && sfxState.enabled && (
        <div className="absolute top-4 left-1/2 -translate-x-1/2 z-20 animate-pulse">
          <span className="text-xs font-mono text-slate-500 bg-slate-900/50 px-3 py-1 rounded-full border border-slate-700">
            🔊 Click anywhere to enable ambient audio
          </span>
        </div>
      )}
      
      {/* Content */}
      <div className="relative z-10 flex flex-col items-center text-center px-6 max-w-3xl">
        
        {/* Classification badge */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="mb-12"
        >
        </motion.div>

        {/* Year */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.8, delay: 0.4 }}
          className="mb-6"
        >
          <span className="text-sm font-mono text-slate-500 tracking-[0.3em]">
            WASHINGTON D.C. — 2047
          </span>
        </motion.div>

        {/* Logo */}
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.8, delay: 0.5 }}
          className="mb-6"
        >
          <Image
            src="/logo-transparent.png"
            alt="Secret AI Congress"
            width={150}
            height={150}
            className="rounded-2xl shadow-2xl shadow-blue-500/20"
            priority
          />
        </motion.div>

        {/* Main title */}
        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.6 }}
          className="text-5xl sm:text-6xl md:text-7xl lg:text-8xl font-black tracking-tight leading-[0.9] mb-6"
        >
          <span className="block text-white">SECRET</span>
          <span className="block mt-2 text-transparent bg-clip-text bg-gradient-to-r from-blue-400 via-blue-500 to-cyan-400">
            AI CONGRESS
          </span>
        </motion.h1>

        {/* Subtitle */}
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.8, delay: 0.8 }}
          className="text-lg md:text-xl text-slate-400 mb-4 max-w-lg"
        >
          Artificial intelligence has infiltrated the United States Congress.
          <span className="text-slate-500"> Identify the machines. Protect democracy.</span>
        </motion.p>

        {/* Rotating tagline */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1 }}
          className="h-8 mb-12"
        >
          <AnimatePresence mode="wait">
            <motion.p
              key={taglineIndex}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.4 }}
              className="text-base font-mono text-red-400/80 tracking-wide"
            >
              {TAGLINES[taglineIndex]}
            </motion.p>
          </AnimatePresence>
        </motion.div>

        {/* CTA Button */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 1.2 }}
        >
          <RetroButton
            size="lg"
            onClick={handleEnter}
            className="group relative px-12 py-6 text-lg font-semibold tracking-wider border-blue-500/50 text-blue-400 hover:border-blue-400 hover:text-blue-300 hover:bg-blue-500/10 transition-all duration-300"
          >
            <span className="relative z-10 flex items-center gap-3">
              ENTER SESSION
              <motion.span
                animate={{ x: [0, 4, 0] }}
                transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
              >
                →
              </motion.span>
            </span>
          </RetroButton>
        </motion.div>

        {/* Bottom info */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.6 }}
          className="mt-16 flex items-center gap-6 text-xs font-mono text-slate-600"
        >
          <div className="flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-blue-500/60" />
            <span>HUMANS</span>
          </div>
          <span className="text-slate-700">vs</span>
          <div className="flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-red-500/60" />
            <span>MACHINES</span>
          </div>
        </motion.div>
      </div>

      {/* Bottom fade */}
      <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-black to-transparent pointer-events-none" />
    </div>
  );
}