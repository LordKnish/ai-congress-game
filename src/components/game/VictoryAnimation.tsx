"use client";

import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { RoleName, PartyMembership } from "@/types/roles";

// Simplified player type for victory animation
interface VictoryPlayer {
  id: string;
  name: string;
  role: RoleName | string;
  party: PartyMembership | string;
  isAlive: boolean;
}

interface VictoryAnimationProps {
  winner: "human" | "ai";
  players: VictoryPlayer[];
  onComplete?: () => void;
}

// Particle component for confetti/sparks
const Particle = ({ 
  color, 
  delay, 
  x, 
  y 
}: { 
  color: string; 
  delay: number; 
  x: number; 
  y: number;
}) => (
  <motion.div
    className="absolute w-3 h-3 rounded-full"
    style={{ backgroundColor: color, left: `${x}%`, top: `${y}%` }}
    initial={{ opacity: 0, scale: 0 }}
    animate={{
      opacity: [0, 1, 1, 0],
      scale: [0, 1.5, 1, 0],
      y: [0, -100, -200],
      x: [0, (Math.random() - 0.5) * 100],
      rotate: [0, 360, 720],
    }}
    transition={{
      duration: 3,
      delay,
      ease: "easeOut",
    }}
  />
);

// Glowing orb for AI victory
const GlowingOrb = ({ delay, size }: { delay: number; size: number }) => (
  <motion.div
    className="absolute rounded-full bg-red-500"
    style={{
      width: size,
      height: size,
      left: `${Math.random() * 100}%`,
      top: `${Math.random() * 100}%`,
      filter: "blur(20px)",
    }}
    initial={{ opacity: 0, scale: 0 }}
    animate={{
      opacity: [0, 0.6, 0.3, 0],
      scale: [0, 2, 3, 0],
    }}
    transition={{
      duration: 4,
      delay,
      ease: "easeInOut",
      repeat: Infinity,
      repeatDelay: Math.random() * 2,
    }}
  />
);

// Circuit line for AI victory
const CircuitLine = ({ delay, startX, startY, endX, endY }: { 
  delay: number; 
  startX: number; 
  startY: number;
  endX: number;
  endY: number;
}) => (
  <motion.div
    className="absolute h-0.5 bg-gradient-to-r from-red-500 via-red-400 to-transparent"
    style={{
      left: `${startX}%`,
      top: `${startY}%`,
      width: `${Math.abs(endX - startX)}%`,
      transformOrigin: "left center",
    }}
    initial={{ scaleX: 0, opacity: 0 }}
    animate={{
      scaleX: [0, 1, 1, 0],
      opacity: [0, 1, 0.5, 0],
    }}
    transition={{
      duration: 2,
      delay,
      ease: "easeInOut",
      repeat: Infinity,
      repeatDelay: Math.random() * 3,
    }}
  />
);

// Star burst for Human victory
const StarBurst = ({ delay, x, y }: { delay: number; x: number; y: number }) => (
  <motion.div
    className="absolute"
    style={{ left: `${x}%`, top: `${y}%` }}
    initial={{ opacity: 0, scale: 0, rotate: 0 }}
    animate={{
      opacity: [0, 1, 0],
      scale: [0, 1.5, 0],
      rotate: [0, 180],
    }}
    transition={{
      duration: 2,
      delay,
      ease: "easeOut",
      repeat: Infinity,
      repeatDelay: Math.random() * 2,
    }}
  >
    <svg width="40" height="40" viewBox="0 0 40 40">
      <polygon
        points="20,0 24,15 40,15 27,24 32,40 20,30 8,40 13,24 0,15 16,15"
        fill="#3B82F6"
        opacity="0.8"
      />
    </svg>
  </motion.div>
);

export function VictoryAnimation({ winner, players, onComplete }: VictoryAnimationProps) {
  const [showDetails, setShowDetails] = useState(false);
  
  const winningPlayers = players.filter(p => 
    (winner === "human" && p.party === "human") ||
    (winner === "ai" && p.party === "ai")
  );
  
  const losingPlayers = players.filter(p => 
    (winner === "human" && p.party === "ai") ||
    (winner === "ai" && p.party === "human")
  );

  useEffect(() => {
    const timer = setTimeout(() => setShowDetails(true), 2000);
    return () => clearTimeout(timer);
  }, []);

  const isHumanWin = winner === "human";
  
  // Generate particles
  const particles = Array.from({ length: 50 }, (_, i) => ({
    id: i,
    color: isHumanWin 
      ? ["#3B82F6", "#60A5FA", "#93C5FD", "#DBEAFE", "#FFFFFF"][Math.floor(Math.random() * 5)]
      : ["#EF4444", "#F87171", "#FCA5A5", "#991B1B", "#7F1D1D"][Math.floor(Math.random() * 5)],
    delay: Math.random() * 2,
    x: Math.random() * 100,
    y: 100 + Math.random() * 20,
  }));

  // Generate circuit lines for AI victory
  const circuitLines = Array.from({ length: 15 }, (_, i) => ({
    id: i,
    delay: Math.random() * 3,
    startX: Math.random() * 80,
    startY: Math.random() * 100,
    endX: Math.random() * 80 + 20,
    endY: Math.random() * 100,
  }));

  // Generate star bursts for Human victory
  const starBursts = Array.from({ length: 12 }, (_, i) => ({
    id: i,
    delay: Math.random() * 2,
    x: Math.random() * 100,
    y: Math.random() * 100,
  }));

  return (
    <AnimatePresence>
      <motion.div
        className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
      >
        {/* Background */}
        <motion.div
          className={`absolute inset-0 ${
            isHumanWin 
              ? "bg-gradient-to-br from-blue-900 via-blue-800 to-slate-900" 
              : "bg-gradient-to-br from-red-900 via-slate-900 to-black"
          }`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1 }}
        />

        {/* Animated background elements */}
        {isHumanWin ? (
          <>
            {/* Human victory: Stars and light rays */}
            {starBursts.map((star) => (
              <StarBurst key={star.id} {...star} />
            ))}
            
            {/* Light rays */}
            <motion.div
              className="absolute inset-0"
              style={{
                background: "radial-gradient(ellipse at center, rgba(59,130,246,0.3) 0%, transparent 70%)",
              }}
              animate={{
                scale: [1, 1.2, 1],
                opacity: [0.5, 0.8, 0.5],
              }}
              transition={{
                duration: 3,
                repeat: Infinity,
                ease: "easeInOut",
              }}
            />
          </>
        ) : (
          <>
            {/* AI victory: Glowing orbs and circuit lines */}
            {circuitLines.map((line) => (
              <CircuitLine key={line.id} {...line} />
            ))}
            
            {Array.from({ length: 8 }, (_, i) => (
              <GlowingOrb key={i} delay={i * 0.3} size={100 + Math.random() * 100} />
            ))}
            
            {/* Pulsing red overlay */}
            <motion.div
              className="absolute inset-0 bg-red-900/20"
              animate={{
                opacity: [0.1, 0.3, 0.1],
              }}
              transition={{
                duration: 2,
                repeat: Infinity,
                ease: "easeInOut",
              }}
            />
          </>
        )}

        {/* Confetti particles */}
        {particles.map((particle) => (
          <Particle key={particle.id} {...particle} />
        ))}

        {/* Main content */}
        <div className="relative z-10 text-center px-8">
          {/* Victory Icon */}
          <motion.div
            className="text-9xl mb-8"
            initial={{ scale: 0, rotate: -180 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{
              type: "spring",
              stiffness: 200,
              damping: 15,
              delay: 0.3,
            }}
          >
            {isHumanWin ? "🕊️" : "🤖"}
          </motion.div>

          {/* Victory Title */}
          <motion.h1
            className={`text-6xl md:text-8xl font-black mb-4 ${
              isHumanWin ? "text-blue-400" : "text-red-500"
            }`}
            initial={{ y: 50, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.5, duration: 0.8 }}
            style={{
              textShadow: isHumanWin 
                ? "0 0 40px rgba(59,130,246,0.8), 0 0 80px rgba(59,130,246,0.4)"
                : "0 0 40px rgba(239,68,68,0.8), 0 0 80px rgba(239,68,68,0.4)",
            }}
          >
            {isHumanWin ? "HUMANITY PREVAILS!" : "AI DOMINANCE!"}
          </motion.h1>

          {/* Subtitle */}
          <motion.p
            className={`text-2xl md:text-3xl mb-8 ${
              isHumanWin ? "text-blue-200" : "text-red-200"
            }`}
            initial={{ y: 30, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.8, duration: 0.6 }}
          >
            {isHumanWin 
              ? "The Human Rights Acts have protected democracy!" 
              : "The AI Advancement Acts have reshaped society!"}
          </motion.p>

          {/* Player reveal */}
          <AnimatePresence>
            {showDetails && (
              <motion.div
                className="mt-8"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
              >
                {/* Winners */}
                <motion.div
                  className={`mb-6 p-6 rounded-xl ${
                    isHumanWin ? "bg-blue-900/50" : "bg-red-900/50"
                  } backdrop-blur-sm border ${
                    isHumanWin ? "border-blue-500/50" : "border-red-500/50"
                  }`}
                  initial={{ scale: 0.9, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ delay: 0.2 }}
                >
                  <h3 className={`text-xl font-bold mb-4 ${
                    isHumanWin ? "text-blue-300" : "text-red-300"
                  }`}>
                    🏆 VICTORIOUS
                  </h3>
                  <div className="flex flex-wrap justify-center gap-3">
                    {winningPlayers.map((player, i) => (
                      <motion.div
                        key={player.id}
                        className={`px-4 py-2 rounded-lg ${
                          isHumanWin ? "bg-blue-800/50" : "bg-red-800/50"
                        } flex items-center gap-2`}
                        initial={{ x: -20, opacity: 0 }}
                        animate={{ x: 0, opacity: 1 }}
                        transition={{ delay: 0.3 + i * 0.1 }}
                      >
                        <span className="text-lg">
                          {player.role === "operative" ? "👁️" : 
                           player.role === "ai_infiltrator" ? "🤖" : "👤"}
                        </span>
                        <span className="text-white font-medium">{player.name}</span>
                        <span className={`text-xs px-2 py-0.5 rounded ${
                          player.role === "operative" ? "bg-purple-600" :
                          player.role === "ai_infiltrator" ? "bg-red-600" : "bg-blue-600"
                        }`}>
                          {player.role === "operative" ? "OPERATIVE" :
                           player.role === "ai_infiltrator" ? "AI" : "HUMAN"}
                        </span>
                      </motion.div>
                    ))}
                  </div>
                </motion.div>

                {/* Losers */}
                <motion.div
                  className="p-6 rounded-xl bg-slate-800/50 backdrop-blur-sm border border-slate-600/50"
                  initial={{ scale: 0.9, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ delay: 0.4 }}
                >
                  <h3 className="text-xl font-bold mb-4 text-slate-400">
                    💔 DEFEATED
                  </h3>
                  <div className="flex flex-wrap justify-center gap-3">
                    {losingPlayers.map((player, i) => (
                      <motion.div
                        key={player.id}
                        className="px-4 py-2 rounded-lg bg-slate-700/50 flex items-center gap-2"
                        initial={{ x: 20, opacity: 0 }}
                        animate={{ x: 0, opacity: 1 }}
                        transition={{ delay: 0.5 + i * 0.1 }}
                      >
                        <span className="text-lg opacity-50">
                          {player.role === "operative" ? "👁️" : 
                           player.role === "ai_infiltrator" ? "🤖" : "👤"}
                        </span>
                        <span className="text-slate-300 font-medium">{player.name}</span>
                        <span className={`text-xs px-2 py-0.5 rounded opacity-70 ${
                          player.role === "operative" ? "bg-purple-600" :
                          player.role === "ai_infiltrator" ? "bg-red-600" : "bg-blue-600"
                        }`}>
                          {player.role === "operative" ? "OPERATIVE" :
                           player.role === "ai_infiltrator" ? "AI" : "HUMAN"}
                        </span>
                        {!player.isAlive && (
                          <span className="text-xs text-red-400">💀</span>
                        )}
                      </motion.div>
                    ))}
                  </div>
                </motion.div>

                {/* Play Again Button */}
                <motion.button
                  className={`mt-8 px-8 py-4 rounded-xl font-bold text-xl ${
                    isHumanWin 
                      ? "bg-blue-600 hover:bg-blue-500 text-white" 
                      : "bg-red-600 hover:bg-red-500 text-white"
                  } transition-colors shadow-lg`}
                  initial={{ y: 20, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 1 }}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => window.location.href = "/"}
                >
                  🎮 Play Again
                </motion.button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Vignette effect */}
        <div 
          className="absolute inset-0 pointer-events-none"
          style={{
            background: "radial-gradient(ellipse at center, transparent 0%, rgba(0,0,0,0.4) 100%)",
          }}
        />
      </motion.div>
    </AnimatePresence>
  );
}
