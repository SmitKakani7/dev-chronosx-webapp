import TournamentDetail from '@/rendering/lunarArena/TournamentDetail';

export default async function TournamentPage({ params }) {
  const { id } = await params;
  return <TournamentDetail tournamentId={decodeURIComponent(id)} />;
}
