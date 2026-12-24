import { notFound } from 'next/navigation';
import TournamentDetail from '@/rendering/lunarArena/TournamentDetail';
import { tournaments } from '@/rendering/lunarArena/arenaData';

export default async function TournamentPage({ params }) {
  const { id } = await params;
  const tournament = tournaments.find((item) => item.id === id);
  if (!tournament) notFound();
  return <TournamentDetail tournament={tournament} />;
}
