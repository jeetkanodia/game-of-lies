import { GameRoom } from "@/components/game-room";
import type { Metadata } from "next";

type Props = { params: Promise<{ code: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { code } = await params;
  return {
    title: `Room ${code.toUpperCase()} · Game of Lies`,
  };
}

export default async function GamePage({ params }: Props) {
  const { code } = await params;
  return <GameRoom roomCode={code} />;
}
