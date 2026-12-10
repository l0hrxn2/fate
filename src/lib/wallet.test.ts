import { describe, expect, it } from 'vitest';
import { ITEMS } from './decor';
import { PRICE, REWARD, buy, checkIn, claimFortune, isOwned, newWallet, sanitizeWallet } from './wallet';

// 한국 시간 기준 날짜를 만들어요 (정오)
const at = (d: string) => new Date(`${d}T12:00:00+09:00`);
const item = (id: string) => Object.values(ITEMS).flat().find((i) => i.id === id)!;

describe('지갑', () => {
  it('첫 방문: 시작 선물 + 출석, 같은 날은 한 번만', () => {
    const a = checkIn(newWallet(), at('2026-12-10'));
    expect(a.wallet.coins).toBe(REWARD.start + REWARD.checkIn);
    expect(a.wallet.streak).toBe(1);
    const b = checkIn(a.wallet, at('2026-12-10'));
    expect(b.coins).toBe(0);
    expect(b.wallet.coins).toBe(a.wallet.coins);
  });

  it('7일 연속 출석이면 보석, 다음 날은 1일부터', () => {
    let w = newWallet();
    let gems = 0;
    for (let d = 1; d <= 7; d++) {
      const r = checkIn(w, at(`2026-12-0${d}`));
      w = r.wallet;
      gems += r.gems;
    }
    expect(w.streak).toBe(7);
    expect(gems).toBe(REWARD.streakGems);
    expect(w.gems).toBe(REWARD.streakGems);
    expect(checkIn(w, at('2026-12-08')).wallet.streak).toBe(1);
  });

  it('하루 빠지면 연속 출석이 처음부터', () => {
    let w = checkIn(newWallet(), at('2026-12-01')).wallet;
    w = checkIn(w, at('2026-12-02')).wallet;
    w = checkIn(w, at('2026-12-04')).wallet;
    expect(w.streak).toBe(1);
  });

  it('운세 보상은 하루 1번', () => {
    const a = claimFortune(newWallet(), at('2026-12-10'));
    expect(a.coins).toBe(REWARD.fortune);
    expect(claimFortune(a.wallet, at('2026-12-10')).coins).toBe(0);
    expect(claimFortune(a.wallet, at('2026-12-11')).coins).toBe(REWARD.fortune);
  });

  it('사기: 코인·보석 차감, 모자라면 얼마나 모자란지', () => {
    const w = newWallet();
    expect(isOwned(w, item('wood'))).toBe(true);
    const a = buy(w, item('tatami'));
    expect(a.ok && a.wallet.coins).toBe(REWARD.start - PRICE.normal);
    expect(a.ok && isOwned(a.wallet, item('tatami'))).toBe(true);
    expect(buy(w, item('taeguk'))).toEqual({ ok: false, currency: 'coin', short: PRICE.special - REWARD.start });
    expect(buy(w, item('fishbowl'))).toEqual({ ok: false, currency: 'gem', short: PRICE.gem });
  });

  it('이미 방에 놓인 아이템은 가진 걸로', () => {
    expect(isOwned(newWallet(['tatami']), item('tatami'))).toBe(true);
  });

  it('깨진 저장값 고치기', () => {
    expect(sanitizeWallet('x')).toBeNull();
    expect(sanitizeWallet({ coins: -3, gems: 2.7, owned: ['a', 1], lastCheckIn: 'bad', streak: 99 }))
      .toEqual({ coins: 0, gems: 2, owned: ['a'], lastCheckIn: null, streak: 7, fortuneDay: null });
  });
});
