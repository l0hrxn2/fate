'use client';

/* eslint-disable @next/next/no-img-element */
import { useEffect, useId, useState } from 'react';
import { Sky } from '@/components/Sky';
import { FloorArt, FurnitureArt, INK, PlacedProp, RugArt, WallArt, WallDecoArt } from '@/components/decor-art';
import type { DecorState } from '@/lib/decor';
import type { YinYangMood } from '@/lib/saju';

// 방 그림은 390×430 좌표로 그려요. 화면 폭에 맞춰 같은 비율로 늘어나요.
const W = 390;
const H = 430;
const pct = (v: number, of: number) => `${(v / of) * 100}%`;

// 창문 자리 (아치 위쪽이 둥근 창)
const WIN = { x: 120, y: 20, w: 150, h: 130 };

/** 지금 한국 시각의 시계 바늘 각도와 날짜 */
function clockAngles(now: Date) {
  const k = new Date(now.getTime() + 9 * 3600e3);
  const m = k.getUTCMinutes();
  const h = (k.getUTCHours() % 12) + m / 60;
  return { hour: h * 30, minute: m * 6, month: k.getUTCMonth() + 1, day: k.getUTCDate() };
}

export interface RoomProps {
  mood: YinYangMood;
  color: string;
  sitSrc: string;
  alt: string;
  decor: DecorState;
  /** 사주 족자에 쓸 네 기둥(시·일·월·년 순서, 각 두 글자) */
  scroll: string[];
  /** 캐릭터 말풍선 (key가 바뀌면 다시 떠요) */
  bubble?: { text: string; key: number } | null;
}

export function Room({ mood, color, sitSrc, alt, decor, scroll, bubble }: RoomProps) {
  const uid = `room${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(id);
  }, []);
  const { hour, minute, month, day } = clockAngles(now);

  // 눈 깜박임: 3~6초마다 0.15초 감았다 떠요. 가끔 두 번 연달아 깜박여요.
  const [blink, setBlink] = useState(false);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const close = (then: () => void) => {
      setBlink(true);
      timer = setTimeout(() => { setBlink(false); then(); }, 150);
    };
    const schedule = () => {
      timer = setTimeout(() => {
        const twice = Math.random() < 0.25;
        close(() => {
          if (twice) timer = setTimeout(() => close(schedule), 180);
          else schedule();
        });
      }, 3000 + Math.random() * 3000);
    };
    schedule();
    return () => clearTimeout(timer);
  }, []);
  const blinkSrc = sitSrc.replace(/\.webp$/, '-blink.webp');

  return (
    <section className="room" style={{ borderRadius: 'var(--radius-lg)', border: '3px solid var(--line)', overflow: 'hidden', background: '#f6e3c8' }}>
      {/* 높이를 폭 기준으로 고정해요 (aspect-ratio는 아이폰 사파리에서 높이가 어긋나요) */}
      <div style={{ position: 'relative', width: '100%', height: 0, paddingBottom: `${(H / W) * 100}%` }}>
      {/* 벽, 바닥, 가구 */}
      <svg viewBox={`0 0 ${W} ${H}`} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }} aria-hidden>
        <WallArt id={decor.wall} uid={uid} />
        <FloorArt id={decor.floor} uid={uid} />
        <rect y="262" width={W} height="14" fill="#c9915f" stroke={INK} strokeWidth="3" />
        <WallDecoArt id={decor.wallDeco} scroll={scroll} month={month} day={day} />
        <FurnitureArt id={decor.furniture} />
        {/* 벽시계: 지금 시각을 가리켜요 */}
        <circle cx="335" cy="80" r="24" fill="#fff8ec" stroke={INK} strokeWidth="3" />
        <line x1="335" y1="80" x2="335" y2="67" stroke={INK} strokeWidth="3.5" strokeLinecap="round" transform={`rotate(${hour} 335 80)`} />
        <line x1="335" y1="80" x2="335" y2="62" stroke={INK} strokeWidth="2.5" strokeLinecap="round" transform={`rotate(${minute} 335 80)`} />
        <circle cx="335" cy="80" r="2.5" fill={INK} />
        {/* 오른쪽 바닥 소품 자리 */}
        {decor.floorProp && <PlacedProp id={decor.floorProp} slot="floorProp" />}
        {/* 러그 */}
        <RugArt id={decor.rug} color={color} />
        {/* 캐릭터 그림자: 바닥에 붙어 앉은 느낌 */}
        <ellipse cx="195" cy="369" rx="50" ry="8" fill="#3a2a24" opacity="0.18" />
      </svg>

      {/* 창밖 하늘: 음양 분위기에 맞춰 낮·밤·노을 */}
      <div style={{ position: 'absolute', left: pct(WIN.x, W), top: pct(WIN.y, H), width: pct(WIN.w, W), height: pct(WIN.h, H), borderRadius: `50% 50% 0 0 / ${(75 / WIN.h) * 100}% ${(75 / WIN.h) * 100}% 0 0`, overflow: 'hidden' }}>
        <Sky mood={mood} compact />
      </div>

      {/* 창틀 */}
      <svg viewBox={`0 0 ${W} ${H}`} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }} aria-hidden>
        <path d="M120 150 V95 A75 75 0 0 1 270 95 V150 Z" fill="none" stroke="#8d5a3b" strokeWidth="9" />
        <line x1="195" y1="22" x2="195" y2="150" stroke="#8d5a3b" strokeWidth="6" />
        <rect x="110" y="150" width="170" height="12" rx="4" fill="#a66d45" stroke={INK} strokeWidth="3" />
        {/* 창턱 소품 자리 */}
        {decor.sill && <PlacedProp id={decor.sill} slot="sill" />}
      </svg>

      {/* 러그 위에 앉은 캐릭터: 눈 감은 그림을 겹쳐 두고 깜박일 때만 보여요 */}
      <div style={{ position: 'absolute', left: '50%', bottom: pct(44, H), width: pct(210, W), aspectRatio: '1', transform: 'translateX(-50%)' }}>
        <img src={sitSrc} alt={alt} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }} />
        <img src={blinkSrc} alt="" aria-hidden style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', visibility: blink ? 'visible' : 'hidden' }} />
      </div>

      {/* 캐릭터 말풍선 */}
      {bubble && <div key={bubble.key} className="room-bubble" style={{ top: pct(190, H) }}>{bubble.text}</div>}
      </div>
    </section>
  );
}
