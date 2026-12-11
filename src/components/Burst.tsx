/* 정답 축하 효과: 점과 선이 퍼지는 작은 폭죽. 움직임 줄이기 설정이면 CSS에서 숨김 */
const COLORS = ['#5b6cff', '#12a594', '#ffb224', '#f76b15', '#d6409f', '#0091ff'];

export function Burst({ count = 14 }: { count?: number }) {
  return (
    <span className="burst" aria-hidden>
      {Array.from({ length: count }, (_, i) => {
        const a = (i / count) * Math.PI * 2 + (i % 2 ? 0.2 : 0);
        const d = 56 + (i % 3) * 22;
        return (
          <i key={i} style={{
            '--x': `${Math.cos(a) * d}px`, '--y': `${Math.sin(a) * d}px`,
            background: COLORS[i % COLORS.length], width: i % 3 ? 8 : 12, height: i % 3 ? 8 : 12,
            animationDelay: `${(i % 4) * 25}ms`,
          } as React.CSSProperties} />
        );
      })}
    </span>
  );
}
