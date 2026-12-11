'use client';

import type { CSSProperties } from 'react';

export type NavKey = 'home' | 'reading' | 'dress' | 'friends' | 'profile';

const NAV: { key: NavKey; label: string; icon: string }[] = [
  { key: 'home', label: '홈', icon: '🏠' },
  { key: 'reading', label: '사주풀이', icon: '🔮' },
  { key: 'dress', label: '꾸미기', icon: '👕' },
  { key: 'friends', label: '친구', icon: '🤝' },
  { key: 'profile', label: '프로필', icon: '👤' },
];

/** 홈·사주풀이·프로필이 같이 쓰는 아래 메뉴 */
export function BottomNav({ active, onSelect }: { active: NavKey; onSelect: (key: NavKey) => void }) {
  return (
    <nav style={{ position: 'fixed', bottom: 0, left: '50%', transform: 'translateX(-50%)', width: '100%', maxWidth: 440, background: 'var(--surface)', borderTop: '3px solid var(--line)', display: 'grid', gridTemplateColumns: `repeat(${NAV.length}, 1fr)`, padding: '8px 4px 14px', zIndex: 30 }}>
      {NAV.map((n) => {
        const style: CSSProperties = { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2, border: 0, background: 'none', cursor: 'pointer', opacity: n.key === active ? 1 : 0.7, color: 'var(--text)' };
        return (
          <button key={n.key} type="button" style={style} aria-current={n.key === active ? 'page' : undefined} onClick={() => onSelect(n.key)}>
            <span style={{ fontSize: 22 }}>{n.icon}</span>
            <span style={{ fontSize: 12, fontWeight: 800 }}>{n.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
