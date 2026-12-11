/* 게임별 작은 기호 아이콘 (선 굵기 2, 24×24) */
import type { GameId } from './logic';

const P: Record<GameId, JSX.Element> = {
  sort: <><circle cx="9" cy="12" r="6" /><circle cx="15" cy="12" r="6" /></>,
  lamp: <><path d="M9 18h6M10 21h4" /><path d="M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z" /></>,
  nim: <><circle cx="6" cy="15" r="3" /><circle cx="12" cy="9" r="3" /><circle cx="18" cy="15" r="3" /></>,
  hanoi: <><path d="M4 20h16M12 4v16" /><rect x="8" y="9" width="8" height="3" rx="1" /><rect x="6" y="13" width="12" height="3" rx="1" /></>,
  bits: <><rect x="3" y="5" width="7" height="14" rx="1.5" /><rect x="14" y="5" width="7" height="14" rx="1.5" /><path d="M6.5 10v4M17.5 10.5a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3z" /></>,
  stroke: <><path d="M5 20V10l7-6 7 6v10H5l14-10M5 10l14 10" /></>,
  route: <><circle cx="5" cy="18" r="2.2" /><circle cx="12" cy="7" r="2.2" /><circle cx="19" cy="16" r="2.2" /><path d="M6.3 16.2 10.8 9M13.4 8.8l4.4 5.4" /></>,
  color: <><circle cx="6" cy="17" r="3" /><circle cx="18" cy="17" r="3" /><circle cx="12" cy="6" r="3" /><path d="M9 17h6M7.5 14.4 10.5 8.6M16.5 14.4 13.5 8.6" /></>,
  machine: <><circle cx="6" cy="12" r="3.5" /><circle cx="18" cy="12" r="3.5" /><circle cx="18" cy="12" r="1.6" /><path d="M9.5 12h5M12.8 10.2l1.8 1.8-1.8 1.8" /></>,
};

export function GameIcon({ id, size = 24 }: { id: GameId; size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>{P[id]}</svg>;
}
