'use client';

import { useState } from 'react';
import type { Charm } from '@/lib/api';
import { CHARM_COINS, CHARM_DAILY_MAX, charmHeadline, charmTime } from '@/lib/friends';

/** 홈: 친구들이 붙여 주고 간 행운 부적 (확인 안 한 것) */
export function CharmCard({ charms, onThanks }: { charms: Charm[]; onThanks: () => void }) {
  const [open, setOpen] = useState(false);
  const { shown, rest } = charmHeadline(charms.map((c) => c.name));
  const total = charms.reduce((s, c) => s + c.coins, 0);
  // 하루 한도 때문에 코인이 덜 붙은 부적이 있어요
  const capped = charms.some((c) => c.coins < CHARM_COINS);
  return (
    <section style={{ padding: '16px 14px 0' }}>
      <div className="card charm-card" role="status">
        <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
          <span style={{ fontSize: 28, lineHeight: 1 }} aria-hidden>🧧</span>
          <div style={{ minWidth: 0, flex: 1 }}>
            <b style={{ fontSize: 15, lineHeight: 1.5, wordBreak: 'keep-all' }}>
              {shown}
              {rest > 0 && (
                <>
                  {' '}
                  <button type="button" className="charm-more" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
                    외 {rest}명
                  </button>
                </>
              )}
              이 행운 부적을 붙여 주고 갔어요{total > 0 && <> <span style={{ whiteSpace: 'nowrap' }}>+🪙{total}</span></>}
            </b>
            <div style={{ fontSize: 13, color: 'var(--text-soft)', fontWeight: 700, marginTop: 2 }}>오늘 하루 무사히</div>
            {capped && (
              <div style={{ fontSize: 12, color: 'var(--text-soft)', marginTop: 2 }}>부적 코인은 하루 {CHARM_DAILY_MAX}개까지 받을 수 있어요</div>
            )}
            {open && (
              <ul className="charm-list">
                {charms.map((c) => (
                  <li key={c.id}>🧧 {c.name}님 · {charmTime(c.at)}</li>
                ))}
              </ul>
            )}
          </div>
        </div>
        <button type="button" className="btn small" style={{ marginTop: 12 }} onClick={onThanks}>고마워요</button>
      </div>
    </section>
  );
}
