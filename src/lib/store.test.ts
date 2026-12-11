import { describe, expect, it } from 'vitest';
import { fromServer, loadState } from './store';

describe('서버 지갑 → 화면 지갑', () => {
  it('숫자·아이템·쿠폰·연 항목을 그대로 옮겨요', () => {
    const w = fromServer({
      coins: 120, gems: 9, streak: 3, last_check_in: '2026-12-11', fortune_day: null,
      owned: ['tatami'], unlocked: ['ny2027.field.love'],
      coupons: [{ id: '7', kind: 'field', used_for: 'ny2027.field.love' }, { id: '9', kind: 'overall', used_for: null }],
    });
    expect(w).toEqual({
      coins: 120, gems: 9, streak: 3, lastCheckIn: '2026-12-11', fortuneDay: null,
      owned: ['tatami'], unlocked: ['ny2027.field.love'],
      coupons: [{ id: '7', kind: 'field', usedFor: 'ny2027.field.love' }, { id: '9', kind: 'overall', usedFor: null }],
    });
  });
});

describe('로그인 안 했을 때', () => {
  it('기기에 저장하고 처음이면 시작 선물 표시', async () => {
    const st = await loadState();
    expect(st.server).toBe(false);
    expect(st.wallet.coins).toBe(100);
  });
});
