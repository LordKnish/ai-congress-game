"use client";

import { useRouter } from "next/navigation";
import { HeroView } from "@/components/game/HeroView";
import { GameLayout } from "@/components/layout/GameLayout";

export default function Home() {
  const router = useRouter();

  return (
    <GameLayout showHeader={false}>
      <HeroView onEnter={() => router.push("/setup")} />
    </GameLayout>
  );
}
