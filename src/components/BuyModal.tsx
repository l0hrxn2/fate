'use client';

import { Thumb } from '@/components/DecorSheet';
import { ITEMS, TABS, type DecorItem, type DecorTab } from '@/lib/decor';
import { CURRENCY_ICON, REWARD, price, type Wallet } from '@/lib/wallet';

export const tabOf = (item: DecorItem) => TABS.find((t) => ITEMS[t.key].some((i) => i.id === item.id))!.key;

/* ───────── 살까요? 확인창 ───────── */

interface BuyProps {
  item: DecorItem;
  wallet: Wallet;
  color: string;
  scroll: string[];
  onConfirm: () => void;
  onCancel: () => void;
  /** 모자란 화폐 충전 화면으로 */
  onCharge: (currency: 'coin' | 'gem') => void;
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
            <div className="modal-actions">
              <button type="button" className="btn small secondary" onClick={onCancel}>닫기</button>
              <button type="button" className="btn small" onClick={() => onCharge('coin')}>코인 충전</button>
            </div>
          </>
        ) : (
          <>
            <p className="modal-text">
              보석이 <b>{short}개</b> 부족해요.<br />
              <span style={{ color: 'var(--text-soft)' }}>{REWARD.streakDays}일 연속 출석하면 💎{REWARD.streakGems}를 받을 수 있어요.</span>
            </p>
            <div className="modal-actions">
              <button type="button" className="btn small secondary" onClick={onCancel}>닫기</button>
              <button type="button" className="btn small" onClick={() => onCharge('gem')}>보석 충전</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
