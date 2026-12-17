import { Shield } from 'lucide-react';
import { getLeague } from '../lib/progression';

export default function LeagueBadge({ rating = 1000, showRating = false, size = 'sm' }) {
  const league = getLeague(rating);

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border font-hud font-bold uppercase tracking-wider ${
        league.badgeClass
      } ${size === 'md' ? 'px-2.5 py-1 text-xs' : 'px-2 py-0.5 text-[11px]'}`}
    >
      <Shield className={size === 'md' ? 'h-3.5 w-3.5' : 'h-3 w-3'} />
      <span>{league.name}</span>
      {showRating && <span className="font-mono opacity-90">· {rating}</span>}
    </span>
  );
}
