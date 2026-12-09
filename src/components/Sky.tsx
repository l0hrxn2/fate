import type { CSSProperties } from 'react';
import type { YinYangMood } from '@/lib/saju';

// 음양 분위기에 따른 하늘 그림: 양기 우세는 낮, 음기 우세는 밤, 균형은 노을
// 그림은 4:5 비율이에요. 아래 좌표(%)는 그림 안에서 해·달·별이 있는 자리예요.

interface Glow { x: number; y: number; size: number; color: string }

const ART: Record<YinYangMood, { src: string; glows: Glow[]; stars: [number, number][] }> = {
  yang: {
    src: 'backgrounds/sky-yang.webp',
    glows: [{ x: 80.2, y: 26.3, size: 34, color: 'rgba(255, 236, 170, 0.75)' }],
    stars: [],
  },
  yin: {
    src: 'backgrounds/sky-yin.webp',
    glows: [{ x: 76.6, y: 21.3, size: 30, color: 'rgba(190, 245, 255, 0.55)' }],
    stars: [[32.1, 8.9], [85.6, 11.1], [4.9, 14.3], [81.8, 36.4], [31.8, 38.3]],
  },
  balanced: {
    src: 'backgrounds/sky-balanced.webp',
    glows: [
      { x: 77, y: 72.5, size: 40, color: 'rgba(255, 214, 140, 0.7)' },
      { x: 14.4, y: 29, size: 10, color: 'rgba(220, 240, 255, 0.6)' },
    ],
    stars: [],
  },
};

/** 천천히 흘러가는 반투명 구름: [위치(위에서 %), 폭(px), 한 바퀴 시간(초), 시작 지연(초)] */
const CLOUDS: Record<YinYangMood, [number, number, number, number][]> = {
  yang: [[7, 96, 60, -18], [20, 72, 75, -50]],
  yin: [],
  balanced: [[22, 90, 70, -30]],
};

/** 반딧불(밤): [왼쪽 %, 아래에서 %, 한 번 떠오르는 시간(초), 지연(초)] */
const FIREFLIES: [number, number, number, number][] = [
  [14, 10, 7, 0], [28, 22, 8.5, -2], [70, 14, 7.5, -4], [84, 26, 9, -1], [46, 6, 8, -5], [60, 30, 9.5, -3],
];

export function Sky({ mood, compact = false }: { mood: YinYangMood; compact?: boolean }) {
  const art = ART[mood];
  const clouds = compact ? CLOUDS[mood].slice(0, 1) : CLOUDS[mood];
  const flies = mood === 'yin' ? (compact ? FIREFLIES.slice(0, 2) : FIREFLIES) : [];

  return (
    <div className={`sky ${mood}${compact ? ' compact' : ''}`} aria-hidden>
      <div className="sky-art">
        <img src={art.src} alt="" draggable={false} />
        {art.glows.map((g, i) => (
          <span
            key={i}
            className="sky-glow"
            style={{ left: `${g.x}%`, top: `${g.y}%`, width: `${g.size}%`, '--glow': g.color, animationDelay: `${-i * 2}s` } as CSSProperties}
          />
        ))}
        {art.stars.map(([x, y], i) => (
          <span key={i} className="sky-star" style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${i * 1.3}s` }} />
        ))}
      </div>
      {clouds.map(([top, width, dur, delay], i) => (
        <span
          key={i}
          className="sky-cloud"
          style={{ top: `${top}%`, width: compact ? width * 0.6 : width, animationDuration: `${dur}s`, animationDelay: `${delay}s` }}
        />
      ))}
      {flies.map(([left, bottom, dur, delay], i) => (
        <span key={i} className="sky-firefly" style={{ left: `${left}%`, bottom: `${bottom}%`, animationDuration: `${dur}s`, animationDelay: `${delay}s` }} />
      ))}
    </div>
  );
}
