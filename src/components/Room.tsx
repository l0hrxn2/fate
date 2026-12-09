'use client';

/* eslint-disable @next/next/no-img-element */
import { useEffect, useState } from 'react';
import { Sky } from '@/components/Sky';
import type { YinYangMood } from '@/lib/saju';

// 방 그림은 390×430 좌표로 그려요. 화면 폭에 맞춰 같은 비율로 늘어나요.
const W = 390;
const H = 430;
const pct = (v: number, of: number) => `${(v / of) * 100}%`;
const INK = '#3a2a24';

// 창문 자리 (아치 위쪽이 둥근 창)
const WIN = { x: 120, y: 20, w: 150, h: 130 };

/** 지금 한국 시각의 시계 바늘 각도 */
function clockAngles(now: Date) {
  const k = new Date(now.getTime() + 9 * 3600e3);
  const m = k.getUTCMinutes();
  const h = (k.getUTCHours() % 12) + m / 60;
  return { hour: h * 30, minute: m * 6 };
}

export function Room({ mood, color, sitSrc, alt }: { mood: YinYangMood; color: string; sitSrc: string; alt: string }) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(id);
  }, []);
  const { hour, minute } = clockAngles(now);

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
    <section style={{ position: 'relative', margin: '0 14px', aspectRatio: `${W} / ${H}`, borderRadius: 'var(--radius-lg)', border: '3px solid var(--line)', overflow: 'hidden', background: '#f6e3c8' }}>
      {/* 벽, 바닥, 가구 */}
      <svg viewBox={`0 0 ${W} ${H}`} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }} aria-hidden>
        <defs>
          <pattern id="room-stripe" width="28" height="10" patternUnits="userSpaceOnUse">
            <rect width="14" height="10" fill="#f3dcbd" />
          </pattern>
        </defs>
        <rect width={W} height="275" fill="url(#room-stripe)" />
        <rect y="262" width={W} height="14" fill="#c9915f" stroke={INK} strokeWidth="3" />
        {/* 나무 마루 */}
        <rect y="276" width={W} height="160" fill="#d9a878" />
        <g stroke="#c08d5e" strokeWidth="2">
          <line x1="0" y1="316" x2={W} y2="316" />
          <line x1="0" y1="358" x2={W} y2="358" />
          <line x1="0" y1="400" x2={W} y2="400" />
        </g>
        {/* 액자 */}
        <rect x="22" y="70" width="58" height="48" rx="4" fill="#fff8ec" stroke={INK} strokeWidth="3" />
        <path d="M30 110 L46 88 L58 102 L64 94 L74 110Z" fill="#81b29a" />
        {/* 책장 */}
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
        {/* 벽시계: 지금 시각을 가리켜요 */}
        <circle cx="335" cy="80" r="24" fill="#fff8ec" stroke={INK} strokeWidth="3" />
        <line x1="335" y1="80" x2="335" y2="67" stroke={INK} strokeWidth="3.5" strokeLinecap="round" transform={`rotate(${hour} 335 80)`} />
        <line x1="335" y1="80" x2="335" y2="62" stroke={INK} strokeWidth="2.5" strokeLinecap="round" transform={`rotate(${minute} 335 80)`} />
        <circle cx="335" cy="80" r="2.5" fill={INK} />
        {/* 화분 */}
        <path d="M320 275 L326 236 H366 L372 275Z" fill="#d07850" stroke={INK} strokeWidth="3" />
        <g fill="#6aa65a" stroke={INK} strokeWidth="3">
          <ellipse cx="333" cy="205" rx="13" ry="28" transform="rotate(-25 333 205)" />
          <ellipse cx="358" cy="203" rx="13" ry="28" transform="rotate(25 358 203)" />
          <ellipse cx="346" cy="190" rx="12" ry="32" />
        </g>
        {/* 러그와 방석 */}
        <ellipse cx="195" cy="380" rx="150" ry="34" fill={color} opacity="0.28" />
        <ellipse cx="195" cy="372" rx="78" ry="18" fill="#f2cc8f" stroke={INK} strokeWidth="3" />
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
      </svg>

      {/* 방석 위에 앉은 캐릭터: 눈 감은 그림을 겹쳐 두고 깜박일 때만 보여요 */}
      <div style={{ position: 'absolute', left: '50%', bottom: pct(44, H), width: pct(210, W), aspectRatio: '1', transform: 'translateX(-50%)' }}>
        <img src={sitSrc} alt={alt} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }} />
        <img src={blinkSrc} alt="" aria-hidden style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', visibility: blink ? 'visible' : 'hidden' }} />
      </div>
    </section>
  );
}
