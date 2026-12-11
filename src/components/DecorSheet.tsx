'use client';

import { useId, useState } from 'react';
import { FloorArt, FurnitureArt, PropArt, RugArt, THUMB_VIEW, WallArt, WallDecoArt } from '@/components/decor-art';
import {
  ELEMENT_LABEL, ITEMS, TABS, chargeHint, isCharged,
  type DecorItem, type DecorState, type DecorTab, type PropSlot,
} from '@/lib/decor';
import type { Element } from '@/lib/saju';
import { COIN_PACKS, CURRENCY_ICON, GEM_PACKS, REWARD, isOwned, price, type Wallet } from '@/lib/wallet';

interface Props {
  decor: DecorState;
  onChange: (next: DecorState) => void;
  onClose: () => void;
  lacking: Element;
  color: string;
  scroll: string[];
  wallet: Wallet;
  /** 아직 안 산 아이템을 눌렀을 때: 사고 나면 place()로 방에 놓아요 */
  onLocked: (item: DecorItem, place: () => void) => void;
  /** 아이템 고르기 화면 / 코인 충전 / 보석 충전 */
  view: DecorView;
  onView: (v: DecorView) => void;
  /** 충전 꾸러미를 눌렀을 때 (결제는 아직 준비 중) */
  onPay: () => void;
}

export type DecorView = 'items' | 'coin' | 'gem';

const won = (n: number) => `${n.toLocaleString('ko-KR')}원`;
const num = (n: number) => n.toLocaleString('ko-KR');

const SLOT_LABEL: Record<PropSlot, string> = { sill: '창턱', floorProp: '바닥' };

export function Thumb({ tab, id, color, scroll }: { tab: DecorTab; id: string | null; color: string; scroll: string[] }) {
  const uid = `t${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const k = new Date(Date.now() + 9 * 3600e3);
  let art = null;
  if (tab === 'wall') art = <WallArt id={id!} uid={uid} />;
  else if (tab === 'floor') art = <FloorArt id={id!} uid={uid} />;
  else if (tab === 'furniture') art = <FurnitureArt id={id!} />;
  else if (tab === 'rug') art = <RugArt id={id!} color={color} />;
  else if (tab === 'wallDeco') art = <WallDecoArt id={id!} scroll={scroll} month={k.getUTCMonth() + 1} day={k.getUTCDate()} />;
  else if (id) art = <PropArt id={id} />;
  return (
    <svg viewBox={THUMB_VIEW[tab]} style={{ width: '100%', aspectRatio: '1', display: 'block' }} aria-hidden>
      {art ?? <text x="30" y="36" textAnchor="middle" fontSize="11" fontWeight="800" fill="#b3a59b">비우기</text>}
    </svg>
  );
}

export function DecorSheet({ decor, onChange, onClose, lacking, color, scroll, wallet, onLocked, view, onView, onPay }: Props) {
  const [tab, setTab] = useState<DecorTab>('floor');
  const [slot, setSlot] = useState<PropSlot>('floorProp');
  // 상점처럼 안 산 것만 볼 수 있어요
  const [onlyNew, setOnlyNew] = useState(false);
  const charged = isCharged(decor, lacking);
  const lack = ELEMENT_LABEL[lacking];

  const selected = (item: DecorItem | null) => {
    if (tab === 'prop') return decor[slot] === (item?.id ?? null);
    return item !== null && decor[tab] === item.id;
  };
  const place = (item: DecorItem | null) => {
    if (tab === 'prop') {
      // 같은 소품이 다른 자리에 있으면 그 자리는 비워요
      const other: PropSlot = slot === 'sill' ? 'floorProp' : 'sill';
      const id = item?.id ?? null;
      onChange({ ...decor, [slot]: id, [other]: id !== null && decor[other] === id ? null : decor[other] });
    } else if (item) {
      onChange({ ...decor, [tab]: item.id });
    }
  };
  const choose = (item: DecorItem | null) => {
    if (item && !isOwned(wallet, item)) onLocked(item, () => place(item));
    else place(item);
  };

  const all: (DecorItem | null)[] = tab === 'prop' ? [null, ...ITEMS.prop] : ITEMS[tab];
  const cards = onlyNew ? all.filter((i): i is DecorItem => i !== null && !isOwned(wallet, i)) : all;

  return (
    <div className="decor-sheet" role="dialog" aria-label="방 꾸미기">
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '14px 16px 4px' }}>
        {view === 'items' ? (
          <b style={{ fontSize: 17, marginRight: 'auto' }}>방 꾸미기</b>
        ) : (
          <button type="button" onClick={() => onView('items')} aria-label="꾸미기로 돌아가기"
            style={{ marginRight: 'auto', background: 'none', border: 0, padding: '4px 2px', fontSize: 17, fontWeight: 900, color: 'var(--text)', cursor: 'pointer' }}>
            ← 꾸미기
          </button>
        )}
        <button type="button" className="wallet-pill" aria-label={`코인 ${wallet.coins}개, 충전하기`} onClick={() => onView('coin')}>
          🪙 {num(wallet.coins)} <b>+</b>
        </button>
        <button type="button" className="wallet-pill gem" aria-label={`보석 ${wallet.gems}개, 충전하기`} onClick={() => onView('gem')}>
          💎 {num(wallet.gems)} <b>+</b>
        </button>
        <button type="button" className="decor-done" onClick={onClose}>완료</button>
      </div>

      {view !== 'items' ? (
        <div className="decor-body" style={{ paddingTop: 8 }}>
          <div className="decor-filter charge-kind">
            <button type="button" className={view === 'coin' ? 'on' : ''} aria-pressed={view === 'coin'} onClick={() => onView('coin')}>🪙 코인</button>
            <button type="button" className={view === 'gem' ? 'on' : ''} aria-pressed={view === 'gem'} onClick={() => onView('gem')}>💎 보석</button>
          </div>
          <div className="gem-packs">
            {(view === 'coin' ? COIN_PACKS : GEM_PACKS).map((p) => {
              const icon = view === 'coin' ? '🪙' : '💎';
              return (
                <button key={p.amount} type="button" className={`gem-pack ${view}`} onClick={onPay}>
                  <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 2 }}>
                    <span style={{ fontSize: 18, fontWeight: 900 }}>
                      {icon} {num(p.amount)}{p.bonus > 0 && <span className="pack-bonus"> + 보너스 {num(p.bonus)}</span>}
                      {p.popular && <span className="pack-popular">⭐인기</span>}
                    </span>
                    {p.bonus > 0 && <span style={{ fontSize: 12, fontWeight: 800, color: 'var(--text-soft)' }}>총 {icon}{num(p.amount + p.bonus)} 받아요</span>}
                  </span>
                  <span className="gem-won">{won(p.won)}</span>
                </button>
              );
            })}
          </div>
          <p style={{ margin: '10px 2px 0', fontSize: 12, color: 'var(--text-soft)' }}>
            {view === 'coin' ? '코인으로 바닥, 벽지, 가구, 러그, 벽장식을 살 수 있어요.' : '보석으로 기운 소품을 살 수 있어요.'}
          </p>
          <p className="decor-hint" style={{ marginTop: 10 }}>
            📅 연속 출석 <b>{wallet.streak}/{REWARD.streakDays}일</b> · {REWARD.streakDays}일 채우면 💎{REWARD.streakGems}를 받아요
          </p>
        </div>
      ) : (
      <>
      <div className="decor-tabs" role="tablist">
        {TABS.map((t) => (
          <button key={t.key} type="button" role="tab" aria-selected={tab === t.key} className={tab === t.key ? 'on' : ''} onClick={() => setTab(t.key)}>
            {t.key === 'prop' && '⚡'}{t.label}
          </button>
        ))}
      </div>

      <div className="decor-body">
        {tab === 'prop' && (
          <>
            <p className="decor-hint">
              {charged ? `✅ ${lack.icon}${lack.name} 기운 충전 완료! 다른 소품도 놓아 보세요.` : chargeHint(lacking)}
            </p>
            <div className="decor-slots">
              <span>놓을 자리</span>
              {(['sill', 'floorProp'] as PropSlot[]).map((s) => (
                <button key={s} type="button" className={slot === s ? 'on' : ''} aria-pressed={slot === s} onClick={() => setSlot(s)}>{SLOT_LABEL[s]}</button>
              ))}
            </div>
          </>
        )}
        <div className="decor-filter">
          {([[false, '전체'], [true, '안 산 것만']] as const).map(([v, l]) => (
            <button key={l} type="button" className={onlyNew === v ? 'on' : ''} aria-pressed={onlyNew === v} onClick={() => setOnlyNew(v)}>{l}</button>
          ))}
        </div>
        {cards.length === 0 && <p style={{ margin: '4px 2px', fontSize: 13, color: 'var(--text-soft)' }}>이 탭은 다 모았어요! ✨</p>}
        <div className="decor-grid">
          {cards.map((item) => {
            const on = selected(item);
            const mine = item?.element === lacking;
            const cost = item && !isOwned(wallet, item) ? price(item) : null;
            return (
              <button key={item?.id ?? 'none'} type="button" className={`decor-card${on ? ' on' : ''}`} aria-pressed={on} onClick={() => choose(item)}>
                {mine && <span className={`decor-badge${charged ? ' done' : ''}`}>{charged ? '✅ 충전 완료' : '⚡ 기운 충전'}</span>}
                <Thumb tab={tab} id={item?.id ?? null} color={color} scroll={scroll} />
                <span className="decor-name">
                  {item?.element && <span aria-label={ELEMENT_LABEL[item.element].name}>{ELEMENT_LABEL[item.element].icon} </span>}
                  {item?.name ?? '비우기'}
                </span>
                {cost && <span className={`decor-price ${cost.currency}`}>🔒 {CURRENCY_ICON[cost.currency]}{cost.amount}</span>}
              </button>
            );
          })}
        </div>
      </div>
      </>
      )}
    </div>
  );
}
