'use client';

import { useState } from 'react';
import { Thumb } from '@/components/DecorSheet';
import { ITEMS, TABS, type DecorItem, type DecorTab } from '@/lib/decor';
import type { Element } from '@/lib/saju';
import { CURRENCY_ICON, GEM_PACKS, REWARD, isOwned, price, type Wallet } from '@/lib/wallet';

export const tabOf = (item: DecorItem) => TABS.find((t) => ITEMS[t.key].some((i) => i.id === item.id))!.key;

const won = (n: number) => `${n.toLocaleString('ko-KR')}원`;

/* ───────── 상점 ───────── */

interface ShopProps {
  wallet: Wallet;
  lacking: Element;
  color: string;
  scroll: string[];
  onBuy: (item: DecorItem) => void;
  onClose: () => void;
  onPay: () => void;
  /** 처음 보여줄 화면 */
  view: 'items' | 'gems';
  onView: (v: 'items' | 'gems') => void;
}

export function ShopSheet({ wallet, lacking, color, scroll, onBuy, onClose, onPay, view, onView }: ShopProps) {
  return (
    <div className="decor-sheet" role="dialog" aria-label="상점">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 16px 4px' }}>
        <b style={{ fontSize: 17 }}>{view === 'gems' ? '💎 보석 충전' : '상점'}</b>
        <button type="button" className="decor-done" onClick={onClose}>완료</button>
      </div>

      <div className="shop-balance">
        <span>🪙 {wallet.coins}</span>
        <span>💎 {wallet.gems}</span>
        {view === 'items'
          ? <button type="button" className="shop-charge" onClick={() => onView('gems')}>💎 보석 충전</button>
          : <button type="button" className="shop-charge back" onClick={() => onView('items')}>← 아이템 보기</button>}
      </div>

      <div className="decor-body">
        <p className="decor-hint">
          📅 연속 출석 <b>{wallet.streak}/{REWARD.streakDays}일</b> · {REWARD.streakDays}일 채우면 💎{REWARD.streakGems}를 받아요
        </p>

        {view === 'gems' ? (
          <div className="gem-packs">
            {GEM_PACKS.map((p) => (
              <button key={p.gems} type="button" className="gem-pack" onClick={onPay}>
                <span style={{ fontSize: 18, fontWeight: 900 }}>💎 {p.gems}</span>
                <span className="gem-won">{won(p.won)}</span>
              </button>
            ))}
            <p style={{ margin: '4px 2px 0', fontSize: 12, color: 'var(--text-soft)' }}>보석으로 기운 소품을 살 수 있어요.</p>
          </div>
        ) : (
          TABS.map((t) => {
            const left = ITEMS[t.key].filter((i) => !isOwned(wallet, i));
            return (
              <section key={t.key} style={{ marginBottom: 16 }}>
                <h3 className="shop-heading">{t.key === 'prop' ? '⚡' : ''}{t.label}</h3>
                {left.length === 0 ? (
                  <p style={{ margin: 0, fontSize: 13, color: 'var(--text-soft)' }}>다 모았어요! ✨</p>
                ) : (
                  <div className="decor-grid">
                    {left.map((item) => {
                      const cost = price(item)!;
                      return (
                        <button key={item.id} type="button" className="decor-card" onClick={() => onBuy(item)}>
                          {item.element === lacking && <span className="decor-badge">⚡ 기운 충전</span>}
                          <Thumb tab={t.key} id={item.id} color={color} scroll={scroll} />
                          <span className="decor-name">{item.name}</span>
                          <span className={`decor-price ${cost.currency}`}>{CURRENCY_ICON[cost.currency]}{cost.amount}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </section>
            );
          })
        )}
      </div>
    </div>
  );
}

/* ───────── 살까요? 확인창 ───────── */

interface BuyProps {
  item: DecorItem;
  wallet: Wallet;
  color: string;
  scroll: string[];
  onConfirm: () => void;
  onCancel: () => void;
  onCharge: () => void;
}

export function BuyModal({ item, wallet, color, scroll, onConfirm, onCancel, onCharge }: BuyProps) {
  const cost = price(item)!;
  const have = cost.currency === 'coin' ? wallet.coins : wallet.gems;
  const short = cost.amount - have;
  const tab: DecorTab = tabOf(item);
  const icon = CURRENCY_ICON[cost.currency];
  return (
    <div className="modal-backdrop" onClick={onCancel}>
      <div className="modal card" role="alertdialog" aria-label={`${item.name} 사기`} onClick={(e) => e.stopPropagation()}>
        <div style={{ width: 110, margin: '0 auto' }}><Thumb tab={tab} id={item.id} color={color} scroll={scroll} /></div>
        <h3 style={{ margin: '10px 0 4px', fontSize: 18 }}>{item.name}</h3>
        {short <= 0 ? (
          <>
            <p className="modal-text">{icon}{cost.amount}으로 살까요?<br /><span style={{ color: 'var(--text-soft)' }}>사고 나면 {icon}{have - cost.amount} 남아요</span></p>
            <div className="modal-actions">
              <button type="button" className="btn small secondary" onClick={onCancel}>취소</button>
              <button type="button" className="btn small" onClick={onConfirm}>살게요</button>
            </div>
          </>
        ) : cost.currency === 'coin' ? (
          <>
            <p className="modal-text">
              코인이 <b>{short}개</b> 부족해요.<br />
              <span style={{ color: 'var(--text-soft)' }}>출석과 오늘의 운세로 하루 🪙{REWARD.checkIn + REWARD.fortune}까지 모을 수 있어요.</span>
            </p>
            <div className="modal-actions"><button type="button" className="btn small" onClick={onCancel}>확인</button></div>
          </>
        ) : (
          <>
            <p className="modal-text">
              보석이 <b>{short}개</b> 부족해요.<br />
              <span style={{ color: 'var(--text-soft)' }}>{REWARD.streakDays}일 연속 출석하면 💎{REWARD.streakGems}를 받을 수 있어요.</span>
            </p>
            <div className="modal-actions">
              <button type="button" className="btn small secondary" onClick={onCancel}>닫기</button>
              <button type="button" className="btn small" onClick={onCharge}>보석 충전</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
