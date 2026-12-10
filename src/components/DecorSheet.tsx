'use client';

import { useId, useState } from 'react';
import { FloorArt, FurnitureArt, PropArt, RugArt, THUMB_VIEW, WallArt, WallDecoArt } from '@/components/decor-art';
import {
  ELEMENT_LABEL, ITEMS, TABS, chargeHint, isCharged,
  type DecorItem, type DecorState, type DecorTab, type PropSlot,
} from '@/lib/decor';
import type { Element } from '@/lib/saju';
import { CURRENCY_ICON, isOwned, price, type Wallet } from '@/lib/wallet';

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
}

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

export function DecorSheet({ decor, onChange, onClose, lacking, color, scroll, wallet, onLocked }: Props) {
  const [tab, setTab] = useState<DecorTab>('floor');
  const [slot, setSlot] = useState<PropSlot>('floorProp');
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

  const cards: (DecorItem | null)[] = tab === 'prop' ? [null, ...ITEMS.prop] : ITEMS[tab];

  return (
    <div className="decor-sheet" role="dialog" aria-label="방 꾸미기">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 16px 4px' }}>
        <b style={{ fontSize: 17 }}>방 꾸미기</b>
        <button type="button" className="decor-done" onClick={onClose}>완료</button>
      </div>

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
    </div>
  );
}
