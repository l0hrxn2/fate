// 방 꾸미기 아이템 그림 (임시 도형). 방 그림과 같은 390×430 좌표로 그려요.
// 나중에 그림 파일로 바꿀 때는 이 파일의 해당 아이템만 바꾸면 돼요.
import type { ReactNode } from 'react';
import type { DecorTab } from '@/lib/decor';

export const INK = '#3a2a24';
export const ROOM_W = 390;
export const ROOM_H = 430;

/** 벽지: 벽 전체 (0,0)–(390,275) */
export function WallArt({ id, uid }: { id: string; uid: string }) {
  const p = `${uid}-wall`;
  if (id === 'hanji') {
    return (
      <g>
        <defs>
          <pattern id={p} width="36" height="36" patternUnits="userSpaceOnUse">
            <rect width="36" height="36" fill="#f7efe0" />
            <path d="M0 0.5 H36 M0.5 0 V36" stroke="#e6d5b8" strokeWidth="2" />
            <circle cx="12" cy="20" r="1" fill="#eadcc4" />
            <circle cx="26" cy="9" r="0.8" fill="#eadcc4" />
          </pattern>
        </defs>
        <rect width={ROOM_W} height="275" fill={`url(#${p})`} />
      </g>
    );
  }
  if (id === 'stars') {
    return (
      <g>
        <defs>
          <pattern id={p} width="46" height="46" patternUnits="userSpaceOnUse">
            <rect width="46" height="46" fill="#e2eaf4" />
            <path d="M12 6 L14 11 L19 13 L14 15 L12 20 L10 15 L5 13 L10 11Z" fill="#fff" />
            <circle cx="34" cy="32" r="2.2" fill="#c3d3ea" />
            <circle cx="36" cy="10" r="1.3" fill="#fff" />
          </pattern>
        </defs>
        <rect width={ROOM_W} height="275" fill={`url(#${p})`} />
      </g>
    );
  }
  return (
    <g>
      <defs>
        <pattern id={p} width="28" height="10" patternUnits="userSpaceOnUse">
          <rect width="28" height="10" fill="#f6e3c8" />
          <rect width="14" height="10" fill="#f3dcbd" />
        </pattern>
      </defs>
      <rect width={ROOM_W} height="275" fill={`url(#${p})`} />
    </g>
  );
}

/** 바닥: (0,276) 아래 전체 */
export function FloorArt({ id, uid }: { id: string; uid: string }) {
  const p = `${uid}-floor`;
  if (id === 'tatami') {
    return (
      <g>
        <defs>
          <pattern id={p} width="8" height="6" patternUnits="userSpaceOnUse">
            <rect width="8" height="6" fill="#d8d096" />
            <line x1="0" y1="5.5" x2="8" y2="5.5" stroke="#c7bf82" strokeWidth="1" />
          </pattern>
        </defs>
        <rect y="276" width={ROOM_W} height="160" fill={`url(#${p})`} />
        <g stroke="#6b8a4e" strokeWidth="4">
          <line x1="0" y1="353" x2={ROOM_W} y2="353" />
          {[130, 260].map((x) => <line key={x} x1={x} y1="276" x2={x} y2="353" />)}
          {[65, 195, 325].map((x) => <line key={x} x1={x} y1="353" x2={x} y2="436" />)}
        </g>
      </g>
    );
  }
  if (id === 'checker') {
    return (
      <g>
        <defs>
          <pattern id={p} width="40" height="40" patternUnits="userSpaceOnUse">
            <rect width="40" height="40" fill="#fff4ea" />
            <rect width="20" height="20" fill="#f2d3c6" />
            <rect x="20" y="20" width="20" height="20" fill="#f2d3c6" />
          </pattern>
        </defs>
        <rect y="276" width={ROOM_W} height="160" fill={`url(#${p})`} />
      </g>
    );
  }
  return (
    <g>
      <rect y="276" width={ROOM_W} height="160" fill="#d9a878" />
      <g stroke="#c08d5e" strokeWidth="2">
        <line x1="0" y1="316" x2={ROOM_W} y2="316" />
        <line x1="0" y1="358" x2={ROOM_W} y2="358" />
        <line x1="0" y1="400" x2={ROOM_W} y2="400" />
      </g>
    </g>
  );
}

/** 가구: 왼쪽 자리 (바닥선 y=275) */
export function FurnitureArt({ id }: { id: string }) {
  if (id === 'yakjang') {
    const cols = [18, 41, 64];
    const rows = [176, 200, 224, 248];
    return (
      <g>
        <rect x="12" y="166" width="78" height="104" rx="4" fill="#a8683f" stroke={INK} strokeWidth="3" />
        <g stroke={INK} strokeWidth="2" fill="#c98a5a">
          {rows.map((y) => cols.map((x) => <rect key={`${x}-${y}`} x={x} y={y} width="20" height="20" rx="2" />))}
        </g>
        <g fill="#e9c46a" stroke={INK} strokeWidth="1.2">
          {rows.map((y) => cols.map((x) => <circle key={`${x}-${y}`} cx={x + 10} cy={y + 10} r="2.6" />))}
        </g>
        <rect x="16" y="270" width="8" height="5" fill={INK} />
        <rect x="78" y="270" width="8" height="5" fill={INK} />
      </g>
    );
  }
  if (id === 'teatable') {
    return (
      <g>
        {/* 찻주전자와 찻잔 */}
        <path d="M24 214 Q24 200 38 200 Q52 200 52 214 Q52 232 38 234 Q24 232 24 214Z" fill="#eef0e6" stroke={INK} strokeWidth="2.5" />
        <path d="M52 210 Q62 206 64 198" fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" />
        <path d="M24 208 Q15 212 21 222" fill="none" stroke={INK} strokeWidth="2.5" />
        <ellipse cx="38" cy="200" rx="7" ry="2.5" fill="#81b29a" stroke={INK} strokeWidth="2" />
        <circle cx="38" cy="196" r="2.5" fill="#81b29a" stroke={INK} strokeWidth="1.5" />
        <path d="M62 224 h12 l-2 10 h-8z" fill="#eef0e6" stroke={INK} strokeWidth="2" />
        <path d="M78 224 h12 l-2 10 h-8z" fill="#eef0e6" stroke={INK} strokeWidth="2" />
        <rect x="8" y="234" width="88" height="10" rx="3" fill="#9c5b35" stroke={INK} strokeWidth="3" />
        <rect x="16" y="244" width="9" height="31" fill="#8a4e2c" stroke={INK} strokeWidth="2.5" />
        <rect x="79" y="244" width="9" height="31" fill="#8a4e2c" stroke={INK} strokeWidth="2.5" />
      </g>
    );
  }
  return (
    <g>
      <rect x="16" y="150" width="70" height="125" rx="6" fill="#b97b4c" stroke={INK} strokeWidth="3" />
      <line x1="16" y1="192" x2="86" y2="192" stroke={INK} strokeWidth="3" />
      <line x1="16" y1="234" x2="86" y2="234" stroke={INK} strokeWidth="3" />
      <g stroke={INK} strokeWidth="2">
        <rect x="24" y="160" width="10" height="32" fill="#e07a5f" />
        <rect x="36" y="164" width="9" height="28" fill="#81b29a" />
        <rect x="47" y="158" width="11" height="34" fill="#f2cc8f" />
        <rect x="26" y="204" width="12" height="30" fill="#6d9dc5" />
        <rect x="40" y="208" width="9" height="26" fill="#e07a5f" />
      </g>
    </g>
  );
}

/** 러그: 캐릭터 아래 (가운데 195,366). 캐릭터가 러그 한가운데 앉도록 맞췄어요 */
export function RugArt({ id, color }: { id: string; color: string }) {
  if (id === 'taeguk') {
    return (
      <g>
        <ellipse cx="195" cy="366" rx="152" ry="35" fill="#f4ece0" stroke={INK} strokeWidth="2.5" />
        <g transform="translate(195 366) scale(1 0.225)">
          <path d="M-138 0 A138 138 0 0 1 138 0 A69 69 0 0 1 0 0 A69 69 0 0 0 -138 0Z" fill="#d1495b" />
          <path d="M-138 0 A138 138 0 0 0 138 0 A69 69 0 0 1 0 0 A69 69 0 0 0 -138 0Z" fill="#3d6fb6" />
        </g>
      </g>
    );
  }
  if (id === 'square') {
    return (
      <g>
        <path d="M72 336 H318 L350 398 H40Z" fill={color} fillOpacity="0.35" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
        <path d="M82 343 H308 L334 391 H56Z" fill="none" stroke="#fff" strokeWidth="3" strokeDasharray="8 6" strokeLinejoin="round" />
      </g>
    );
  }
  return <ellipse cx="195" cy="366" rx="150" ry="34" fill={color} opacity="0.28" />;
}

/** 벽장식: 왼쪽 벽 (책장 위) */
export function WallDecoArt({ id, scroll, month, day }: { id: string; scroll: string[]; month: number; day: number }) {
  if (id === 'scroll') {
    const xs = [33, 45, 57, 69];
    return (
      <g>
        <path d="M38 44 L51 32 L64 44" fill="none" stroke={INK} strokeWidth="1.5" />
        <rect x="20" y="42" width="62" height="6" rx="3" fill="#7a4a2e" stroke={INK} strokeWidth="2" />
        <rect x="24" y="48" width="54" height="86" fill="#f5ecd6" stroke={INK} strokeWidth="2.5" />
        <rect x="27" y="52" width="48" height="78" fill="none" stroke="#c9a36b" strokeWidth="1.5" />
        <g fontFamily="serif" fontWeight="700" fontSize="9.5" fill={INK} textAnchor="middle">
          {scroll.slice(0, 4).map((col, i) => (
            <g key={i}>
              <text x={xs[i]} y="76">{col[0]}</text>
              <text x={xs[i]} y="95">{col[1]}</text>
            </g>
          ))}
        </g>
        <rect x="63" y="113" width="8" height="8" fill="#c0392b" />
        <rect x="20" y="134" width="62" height="7" rx="3.5" fill="#7a4a2e" stroke={INK} strokeWidth="2" />
      </g>
    );
  }
  if (id === 'calendar') {
    return (
      <g>
        <circle cx="51" cy="62" r="3" fill={INK} />
        <rect x="24" y="66" width="54" height="62" rx="4" fill="#fffaf0" stroke={INK} strokeWidth="3" />
        <path d="M24 70 a4 4 0 0 1 4 -4 h46 a4 4 0 0 1 4 4 v12 h-54z" fill="#e07a5f" stroke={INK} strokeWidth="3" />
        <text x="51" y="79" textAnchor="middle" fontSize="10" fontWeight="800" fill="#fff">{month}월</text>
        <text x="51" y="116" textAnchor="middle" fontSize="27" fontWeight="900" fill={INK}>{day}</text>
      </g>
    );
  }
  return (
    <g>
      <rect x="22" y="70" width="58" height="48" rx="4" fill="#fff8ec" stroke={INK} strokeWidth="3" />
      <path d="M30 110 L46 88 L58 102 L64 94 L74 110Z" fill="#81b29a" />
    </g>
  );
}

/** 기운 소품: 60×60 칸 안에 그려요 (바닥 가운데 = 30,60) */
const PROPS: Record<string, ReactNode> = {
  plant: (
    <g stroke={INK} strokeWidth="2.5">
      <g fill="#6aa65a">
        <ellipse cx="21" cy="20" rx="8" ry="17" transform="rotate(-25 21 20)" />
        <ellipse cx="39" cy="19" rx="8" ry="17" transform="rotate(25 39 19)" />
        <ellipse cx="30" cy="12" rx="7.5" ry="20" />
      </g>
      <path d="M14 60 L18 36 H42 L46 60Z" fill="#d07850" />
    </g>
  ),
  bamboo: (
    <g stroke={INK} strokeWidth="2">
      <g fill="#7fb069">
        <rect x="21" y="10" width="5" height="36" rx="1" />
        <rect x="28" y="2" width="5" height="44" rx="1" />
        <rect x="35" y="14" width="5" height="32" rx="1" />
      </g>
      <path d="M21 26 h5 M28 18 h5 M28 32 h5 M35 28 h5" />
      <g fill="#5e9a4c">
        <ellipse cx="16" cy="12" rx="6" ry="2.6" transform="rotate(-30 16 12)" />
        <ellipse cx="40" cy="6" rx="6" ry="2.6" transform="rotate(25 40 6)" />
        <ellipse cx="45" cy="16" rx="5.5" ry="2.4" transform="rotate(10 45 16)" />
      </g>
      <rect x="15" y="44" width="30" height="16" rx="3" fill="#eef0e6" strokeWidth="2.5" />
    </g>
  ),
  orchid: (
    <g>
      <g fill="none" stroke="#5e9a4c" strokeWidth="3" strokeLinecap="round">
        <path d="M30 46 Q16 32 5 36" />
        <path d="M30 46 Q24 24 15 12" />
        <path d="M30 46 Q40 26 54 22" />
        <path d="M30 46 Q46 38 57 42" />
      </g>
      <path d="M30 46 Q34 24 44 12" fill="none" stroke="#7a9a5c" strokeWidth="1.5" />
      <g fill="#fff" stroke={INK} strokeWidth="1.2">
        <circle cx="44" cy="11" r="3.5" />
        <circle cx="49" cy="15" r="3" />
        <circle cx="40" cy="16" r="2.6" />
      </g>
      <g fill="#f4a6c0"><circle cx="44" cy="11" r="1.3" /><circle cx="49" cy="15" r="1.1" /></g>
      <rect x="17" y="45" width="26" height="15" rx="3" fill="#6d9dc5" stroke={INK} strokeWidth="2.5" />
    </g>
  ),
  candle: (
    <g>
      <circle cx="30" cy="16" r="14" fill="#ffd27a" opacity="0.3" />
      <path d="M30 6 Q38 17 30 24 Q22 17 30 6Z" fill="#ffb347" stroke={INK} strokeWidth="1.8" />
      <path d="M30 13 Q33 18 30 21 Q27 18 30 13Z" fill="#fff1a8" />
      <line x1="30" y1="24" x2="30" y2="28" stroke={INK} strokeWidth="1.8" />
      <rect x="23" y="28" width="14" height="27" rx="2" fill="#fff3e0" stroke={INK} strokeWidth="2.5" />
      <ellipse cx="30" cy="56" rx="17" ry="4.5" fill="#e9c46a" stroke={INK} strokeWidth="2.5" />
    </g>
  ),
  lantern: (
    <g stroke={INK}>
      <circle cx="30" cy="34" r="20" fill="#ffd27a" opacity="0.25" stroke="none" />
      <path d="M24 12 Q30 3 36 12" fill="none" strokeWidth="2" />
      <rect x="20" y="12" width="20" height="5" rx="1.5" fill="#7a4a2e" strokeWidth="2" />
      <rect x="18" y="17" width="24" height="18" fill="#d1495b" strokeWidth="2.5" />
      <rect x="18" y="35" width="24" height="13" fill="#3d6fb6" strokeWidth="2.5" />
      <rect x="20" y="48" width="20" height="5" rx="1.5" fill="#7a4a2e" strokeWidth="2" />
      <path d="M30 53 V60" strokeWidth="2" />
      <path d="M24 60 H36" strokeWidth="3" strokeLinecap="round" />
    </g>
  ),
  pottery: (
    <g stroke={INK} strokeWidth="2.5">
      <rect x="22" y="10" width="16" height="7" rx="2" fill="#c98656" />
      <path d="M23 17 Q8 24 9 38 Q10 54 22 57 H38 Q50 54 51 38 Q52 24 37 17Z" fill="#d9a066" />
      <path d="M11 34 Q30 40 49 34" fill="none" stroke="#a8683f" strokeWidth="2.5" />
      <rect x="22" y="56" width="16" height="4" rx="1" fill="#a8683f" />
    </g>
  ),
  stones: (
    <g stroke={INK} strokeWidth="2.5">
      <ellipse cx="30" cy="53" rx="21" ry="7" fill="#a5a58d" />
      <ellipse cx="30" cy="40" rx="16" ry="6.5" fill="#bcbca8" />
      <ellipse cx="31" cy="28" rx="11.5" ry="5.5" fill="#9a9a84" />
      <ellipse cx="30" cy="18" rx="7.5" ry="4.5" fill="#c8c8b4" />
    </g>
  ),
  bell: (
    <g stroke={INK} strokeWidth="2.5">
      <circle cx="30" cy="12" r="3.5" fill="none" />
      <path d="M18 47 Q17 18 30 16 Q43 18 42 47Z" fill="#e2c35a" />
      <path d="M22 26 Q30 22 38 26" fill="none" stroke="#b8962e" strokeWidth="2" />
      <rect x="14" y="45" width="32" height="6" rx="3" fill="#d1ae44" />
      <circle cx="30" cy="54" r="3" fill="#b8962e" />
      <ellipse cx="30" cy="58" rx="18" ry="3" fill="#c0392b" strokeWidth="2" />
    </g>
  ),
  coins: (
    <g stroke={INK} strokeWidth="2">
      {[54, 48, 42, 36].map((y) => <ellipse key={y} cx="22" cy={y} rx="13" ry="4.5" fill="#d4a640" />)}
      {[54, 48].map((y) => <ellipse key={y} cx="42" cy={y} rx="13" ry="4.5" fill="#d4a640" />)}
      <rect x="19" y="34.5" width="6" height="3" fill="#8a6a1c" strokeWidth="1" />
      <rect x="39" y="46.5" width="6" height="3" fill="#8a6a1c" strokeWidth="1" />
      <circle cx="44" cy="30" r="9" fill="#e2b84e" />
      <rect x="41" y="27" width="6" height="6" fill="#8a6a1c" strokeWidth="1" />
    </g>
  ),
  fishbowl: (
    <g stroke={INK} strokeWidth="2.5">
      <path d="M19 16 Q6 24 7 38 Q9 56 30 57 Q51 56 53 38 Q54 24 41 16Z" fill="#cfe9f6" />
      <path d="M10 30 Q30 34 50 30 Q53 38 51 44 Q46 55 30 55 Q14 55 9 44 Q7 38 10 30Z" fill="#8fd0ee" stroke="none" />
      <ellipse cx="30" cy="16" rx="12" ry="3.5" fill="#e8f6fc" />
      <path d="M22 41 Q30 34 37 41 Q30 47 22 41Z M37 41 L43 37 L43 45Z" fill="#f28c3c" strokeWidth="1.8" />
      <circle cx="26" cy="40" r="1" fill={INK} stroke="none" />
      <g fill="#fff" strokeWidth="1"><circle cx="38" cy="30" r="1.8" /><circle cx="41" cy="25" r="1.2" /></g>
      <rect x="20" y="56" width="20" height="4" rx="1.5" fill="#a8683f" strokeWidth="2" />
    </g>
  ),
  fountain: (
    <g stroke={INK} strokeWidth="2.5">
      <g fill="none" stroke="#5fb4e0" strokeWidth="2.5" strokeLinecap="round">
        <path d="M30 20 Q20 10 13 36" />
        <path d="M30 20 Q40 10 47 36" />
      </g>
      <circle cx="30" cy="13" r="2.5" fill="#8fd0ee" strokeWidth="1.5" />
      <rect x="26" y="20" width="8" height="22" fill="#b7c7d3" />
      <path d="M6 40 H54 L47 58 H13Z" fill="#9fb3c2" />
      <ellipse cx="30" cy="40" rx="24" ry="4.5" fill="#8fd0ee" />
    </g>
  ),
};

export function PropArt({ id }: { id: string }) {
  return <>{PROPS[id] ?? null}</>;
}

/** 소품 자리: 창턱(작게), 오른쪽 바닥(크게) */
export const PROP_SLOT = {
  sill: { x: 150, bottom: 150, scale: 0.75 },
  floorProp: { x: 346, bottom: 275, scale: 1.6 },
} as const;

export function PlacedProp({ id, slot }: { id: string; slot: keyof typeof PROP_SLOT }) {
  const s = PROP_SLOT[slot];
  return (
    <g transform={`translate(${s.x - 30 * s.scale} ${s.bottom - 60 * s.scale}) scale(${s.scale})`}>
      <PropArt id={id} />
    </g>
  );
}

/** 꾸미기 카드 안의 작은 그림: 아이템 자리만 잘라서 보여줘요 */
export const THUMB_VIEW: Record<DecorTab, string> = {
  wall: '0 0 110 110',
  floor: '0 276 150 150',
  furniture: '-16 140 134 140',
  rug: '36 322 318 88',
  wallDeco: '1 28 100 118',
  prop: '-4 -2 68 66',
};
