import { useEffect } from 'react';
import { trackView, type StatsPage } from '../stats';

/** Sayfa görüntülemesini sayaca bildirir (bkz. stats.ts). */
export function TrackView({ page }: { page: StatsPage }) {
  useEffect(() => trackView(page), [page]);
  return null;
}
