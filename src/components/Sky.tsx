import type { YinYangMood } from '@/lib/saju';

const STARS = [
  [12, 10], [28, 22], [46, 8], [64, 18], [82, 30], [8, 38], [38, 34], [72, 6], [90, 14], [54, 40],
];

/** 음양 분위기에 따른 하늘: 양기 우세는 낮, 음기 우세는 밤, 균형은 노을 */
export function Sky({ mood, compact = false }: { mood: YinYangMood; compact?: boolean }) {
  return (
    <div className={`sky ${mood}${compact ? ' compact' : ''}`} aria-hidden>
      {mood !== 'yin' && <div className="sun" />}
      {mood !== 'yang' && <div className="moon" />}
      {mood === 'yin' &&
        STARS.map(([x, y], i) => (
          <div key={i} className="star" style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${i * 0.3}s` }} />
        ))}
      {mood === 'yang' && (
        <>
          <div className="cloud" style={{ width: 90, top: '18%', left: '10%' }} />
          <div className="cloud" style={{ width: 70, top: '30%', left: '62%', animationDuration: '55s' }} />
        </>
      )}
      {!compact && <div className="hill" />}
    </div>
  );
}
