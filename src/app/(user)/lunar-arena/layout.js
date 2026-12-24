import ArenaLayout from '@/rendering/lunarArena/ArenaLayout';

export const metadata = {
  title: 'Lunar Arena | Lunar Wolf',
  description: 'Browse trading tournaments, view standings, and manage your tournament wallet.',
};

export default function LunarArenaLayout({ children }) {
  return <ArenaLayout>{children}</ArenaLayout>;
}
