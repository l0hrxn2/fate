'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState, type CSSProperties, type ReactNode } from 'react';
import { BottomNav, type NavKey } from '@/components/BottomNav';
import { loadProfile, readProfile, type Profile, type Reading } from '@/lib/profile';
import {
  NY_PRICE, couponKindFor, freeCoupon, isUnlocked, nyFieldKey, nyPrice, type Coupon, type NyKey, type Wallet,
} from '@/lib/wallet';
import { SERVER_ERROR, doUnlockCoupon, doUnlockGems, loadState } from '@/lib/store';
import { LoadError } from '@/components/LoadError';
import { NEW_YEAR, analyzeYear } from '@/lib/newyear';
import { luckyElement, overallFlow } from '@/lib/newyear-overall';
import { fieldReadings, type FieldReading } from '@/lib/newyear-fields';
import { monthlyReadings, type MonthReading } from '@/lib/newyear-monthly';
import { LUCKY_ELEMENT } from '@/lib/newyear-text';
import { josa } from '@/lib/josa';

type Tab = 'month' | 'year' | 'coupon';
const TABS: { key: Tab; label: string }[] = [
  { key: 'month', label: '이달의 운세' },
  { key: 'year', label: `${NEW_YEAR} 신년운세` },
  { key: 'coupon', label: '내 쿠폰' },
];

const FIELD_ICON: Record<string, string> = { love: '💕', work: '💼', study: '📚', money: '💰', health: '🌿' };
const MARK_COLOR: Record<string, string> = { good: '#4f9d69', mid: '#c49a3a', bad: '#c8644f' };
const COUPON_TEXT: Record<Coupon['kind'], { name: string; use: string }> = {
  field: { name: '분야별 쿠폰', use: '분야별 운세(연애·일·공부·재물·건강) 중 하나를 무료로 열어요' },
  overall: { name: '전체 흐름 쿠폰', use: '올해 전체 흐름을 무료로 열어요' },
};

/** 한국 시간 기준 올해·이달 */
function nowKst() {
  const k = new Date(Date.now() + 9 * 3600e3);
  return { year: k.getUTCFullYear(), month: k.getUTCMonth() + 1 };
}

const stars = (n: number) => (
  <span aria-label={`별 5개 중 ${n}개`} style={{ color: '#f0a500', letterSpacing: 1 }}>
    {'★'.repeat(n)}<span style={{ color: '#ddd0c2' }}>{'★'.repeat(5 - n)}</span>
  </span>
);

const soft: CSSProperties = { color: 'var(--text-soft)', fontSize: 13, fontWeight: 700 };
const para: CSSProperties = { margin: 0, lineHeight: 1.75, color: '#5a4a44' };

/** 한 달 카드: 이달의 운세와 월별 상세가 같이 써요 */
function MonthCard({ r, title }: { r: MonthReading; title: string }) {
  return (
    <div className="card" style={{ padding: 16 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <b style={{ fontSize: 15 }}>{title}</b>
        <span style={{ marginLeft: 'auto', fontSize: 12, fontWeight: 900, color: '#fff', background: MARK_COLOR[r.band], borderRadius: 999, padding: '3px 10px' }}>{r.mark}</span>
      </div>
      <h3 style={{ margin: '8px 0 2px', fontSize: 18 }}>{r.headline}</h3>
      <div style={soft}>#{r.keywords.join(' #')}</div>
      <p style={{ ...para, marginTop: 10 }}>{r.body}</p>
      <div style={{ display: 'grid', gap: 6, marginTop: 12, fontSize: 14 }}>
        <div style={{ background: '#eef7ef', borderRadius: 10, padding: '8px 10px' }}>✅ <b>할 일</b> {r.todo}</div>
        <div style={{ background: '#fbeeea', borderRadius: 10, padding: '8px 10px' }}>⛔ <b>피할 일</b> {r.avoid}</div>
      </div>
    </div>
  );
}

/** 잠긴 항목: 앞부분만 흐리게 보여 주고 '열어 보기' */
function Locked({ title, sub, preview, onOpen, children, open }: {
  title: ReactNode; sub?: ReactNode; preview: string; open: boolean; onOpen: () => void; children: ReactNode;
}) {
  return (
    <div className="card" style={{ padding: 16 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        <b style={{ fontSize: 16 }}>{title}</b>
        {sub && <span style={{ marginLeft: 'auto' }}>{sub}</span>}
      </div>
      {open ? (
        <div style={{ marginTop: 10 }}>{children}</div>
      ) : (
        <div style={{ position: 'relative', marginTop: 10 }}>
          <p aria-hidden style={{ ...para, filter: 'blur(5px)', userSelect: 'none', maxHeight: 84, overflow: 'hidden' }}>{preview}</p>
          <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center' }}>
            <button type="button" className="btn small" style={{ width: 'auto', padding: '0 20px' }} onClick={onOpen}>🔒 열어 보기</button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function ReadingPage() {
  const router = useRouter();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [reading, setReading] = useState<Reading | null>(null);
  const [wallet, setWallet] = useState<Wallet | null>(null);
  const [tab, setTab] = useState<Tab>('month');
  const [asking, setAsking] = useState<{ key: NyKey; name: string } | null>(null);
  const [openField, setOpenField] = useState<string | null>(null);
  const [toast, setToast] = useState('');
  // true: 로그인 중이라 서버에 저장
  const [server, setServer] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);

  useEffect(() => {
    const p = loadProfile();
    if (!p) { router.replace('/'); return; }
    setProfile(p);
    setReading(readProfile(p.input));
    loadState().then((st) => { setServer(st.server); setWallet(st.wallet); }).catch(() => setLoadFailed(true));
  }, [router]);

  const now = nowKst();
  const year = useMemo(() => (profile ? analyzeYear(profile.input) : null), [profile]);
  const thisMonth = useMemo(() => {
    if (!profile) return null;
    const a = now.year === NEW_YEAR ? year! : analyzeYear(profile.input, undefined, now.year);
    return monthlyReadings(a)[now.month - 1];
  }, [profile, year, now.year, now.month]);

  if (loadFailed) return <LoadError />;
  if (!profile || !reading || !wallet || !year || !thisMonth) return null;
  const { type } = reading;
  const overall = overallFlow(year);
  const fields = fieldReadings(year);
  const months = monthlyReadings(year);
  const sorted = [...year.months].sort((x, y) => y.flow - x.flow || x.month - y.month);
  const best = sorted[0].month;
  const worst = sorted[11];

  const showToast = (text: string, ms = 1800) => {
    setToast(text);
    setTimeout(() => setToast((t) => (t === text ? '' : t)), ms);
  };
  const onNav = (key: NavKey) => {
    if (key === 'home') router.push('/home');
    else if (key === 'profile') router.push('/profile');
    else if (key === 'friends') showToast('친구는 준비 중이에요');
  };
  const ask = (key: NyKey, name: string) => setAsking({ key, name });
  const done = (w: Wallet, how: string) => {
    setWallet(w);
    showToast(`🔓 ${asking ? josa(asking.name, '을', '를') : ''} ${how} 열었어요`);
    if (asking?.key.startsWith('ny2027.field.')) setOpenField(asking.key.slice('ny2027.field.'.length));
    setAsking(null);
  };

  const unused = wallet.coupons.filter((c) => !c.usedFor);

  return (
    <div style={{ '--accent': type.color, minHeight: '100dvh', paddingBottom: 96 } as CSSProperties}>
      <header style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '18px 18px 6px' }}>
        <h1 style={{ margin: 0, fontSize: 22 }}>🔮 사주풀이</h1>
        <span style={{ display: 'flex', gap: 6 }}>
          <span className="tag">🎟️ {unused.length}</span>
          <span className="tag">💎 {wallet.gems}</span>
        </span>
      </header>

      {/* 위쪽 탭 */}
      <div role="tablist" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6, padding: '8px 14px 12px' }}>
        {TABS.map((t) => (
          <button key={t.key} type="button" role="tab" aria-selected={tab === t.key} onClick={() => setTab(t.key)}
            style={{ height: 40, borderRadius: 999, border: '2px solid var(--line)', fontWeight: 800, fontSize: 14, cursor: 'pointer',
              background: tab === t.key ? 'var(--line)' : 'var(--surface)', color: tab === t.key ? '#fff' : 'var(--text)' }}>
            {t.label}
          </button>
        ))}
      </div>

      <main style={{ padding: '0 14px', display: 'grid', gap: 14 }}>
        {/* ───── 이달의 운세 ───── */}
        {tab === 'month' && (
          <>
            <MonthCard r={thisMonth} title={`${now.year}년 ${now.month}월`} />
            <button type="button" className="card" onClick={() => setTab('year')}
              style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', textAlign: 'left', padding: '12px 14px' }}>
              <span style={{ fontSize: 22 }}>🐑</span>
              <span style={{ flex: 1 }}>
                <b style={{ display: 'block' }}>{NEW_YEAR} 신년운세</b>
                <span style={soft}>올해 한눈에 보기는 무료예요</span>
              </span>
              <span style={{ fontWeight: 800 }}>보기 ›</span>
            </button>
          </>
        )}

        {/* ───── 신년운세 ───── */}
        {tab === 'year' && (
          <>
            {/* 올해 한눈에 (무료) */}
            <div className="card" style={{ padding: 16 }}>
              <div style={soft}>{NEW_YEAR} 올해 한눈에 · 무료</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 10 }}>
                <div style={{ flex: 'none', width: 66, height: 66, borderRadius: '50%', border: '3px solid var(--line)', display: 'grid', placeItems: 'center', background: `conic-gradient(${type.color} ${year.score * 3.6}deg, #f1e7da 0)` }}>
                  <div style={{ width: 48, height: 48, borderRadius: '50%', background: '#fff', display: 'grid', placeItems: 'center', fontWeight: 900, fontSize: 18 }}>{year.score}</div>
                </div>
                <h2 style={{ margin: 0, fontSize: 19, lineHeight: 1.4 }}>{overall.sections[0].title}</h2>
              </div>
              {overall.sections[0].body.map((t) => <p key={t} style={{ ...para, marginTop: 10 }}>{t}</p>)}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginTop: 12, textAlign: 'center' }}>
                <div style={{ background: '#eef7ef', borderRadius: 12, padding: '8px 4px' }}>
                  <div style={soft}>가장 빛나는 달</div><b style={{ fontSize: 18 }}>{best}월</b>
                </div>
                <div style={{ background: '#fbeeea', borderRadius: 12, padding: '8px 4px' }}>
                  <div style={soft}>{worst.flow < 0 ? '가장 조심할 달' : '쉬어 가는 달'}</div><b style={{ fontSize: 18 }}>{worst.month}월</b>
                </div>
              </div>
              <p style={{ ...para, marginTop: 12, fontSize: 14, background: '#faf4ec', borderRadius: 12, padding: '10px 12px' }}>🍀 {LUCKY_ELEMENT[luckyElement(year)]}</p>
              <div style={{ marginTop: 12, display: 'grid', gap: 6 }}>
                <div style={{ fontWeight: 900, fontSize: 13 }}>분야별 별점</div>
                {fields.map((f) => (
                  <div key={f.key} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14 }}>
                    <span>{FIELD_ICON[f.key]}</span><b style={{ minWidth: 76 }}>{f.title}</b>{stars(f.stars)}
                  </div>
                ))}
              </div>
            </div>

            {/* 올해 전체 흐름 */}
            <Locked title="📖 올해 전체 흐름" sub={<Price wallet={wallet} k="ny2027.overall" />}
              preview={overall.sections[1].body.join(' ')} open={isUnlocked(wallet, 'ny2027.overall')}
              onOpen={() => ask('ny2027.overall', '올해 전체 흐름')}>
              <div style={{ display: 'grid', gap: 16 }}>
                {overall.sections.slice(1).map((s) => (
                  <section key={s.title}>
                    <h3 style={{ margin: '0 0 6px', fontSize: 16 }}>{s.title}</h3>
                    {s.body.map((t) => <p key={t} style={{ ...para, marginBottom: 8 }}>{t}</p>)}
                  </section>
                ))}
              </div>
            </Locked>

            {/* 분야별 운세 */}
            <div style={{ fontWeight: 900, margin: '4px 2px -6px' }}>분야별 운세</div>
            {fields.map((f) => (
              <FieldCard key={f.key} f={f} wallet={wallet} expanded={openField === f.key}
                onToggle={() => setOpenField(openField === f.key ? null : f.key)}
                onOpen={() => ask(nyFieldKey(f.key), f.title)} />
            ))}

            {/* 1~12월 월별 상세 */}
            <Locked title="🗓️ 1~12월 월별 상세" sub={<Price wallet={wallet} k="ny2027.monthly" />}
              preview={months[0].body} open={isUnlocked(wallet, 'ny2027.monthly')}
              onOpen={() => ask('ny2027.monthly', '월별 상세')}>
              <div style={{ display: 'grid', gap: 12 }}>
                {months.map((r) => <MonthCard key={r.month} r={r} title={`${r.month}월`} />)}
              </div>
            </Locked>
          </>
        )}

        {/* ───── 내 쿠폰 ───── */}
        {tab === 'coupon' && (
          <>
            <p style={{ ...soft, margin: '0 2px' }}>쿠폰은 {NEW_YEAR} 신년운세의 잠긴 항목을 무료로 열 때 써요.</p>
            {wallet.coupons.length === 0 && <div className="card" style={{ textAlign: 'center' }}>가진 쿠폰이 없어요</div>}
            {wallet.coupons.map((c) => {
              const used = c.usedFor ? usedName(c.usedFor, fields) : null;
              return (
                <div key={c.id} className="card" style={{ padding: 14, display: 'flex', gap: 12, alignItems: 'center', opacity: used ? 0.5 : 1 }}>
                  <span style={{ fontSize: 28 }}>🎟️</span>
                  <span style={{ flex: 1 }}>
                    <b style={{ display: 'block' }}>{COUPON_TEXT[c.kind].name}</b>
                    <span style={{ fontSize: 13, color: 'var(--text-soft)' }}>{used ? `${used}에 사용했어요` : COUPON_TEXT[c.kind].use}</span>
                  </span>
                  {!used && (
                    <button type="button" className="btn small" style={{ width: 'auto', padding: '0 14px' }} onClick={() => setTab('year')}>쓰러 가기</button>
                  )}
                </div>
              );
            })}
          </>
        )}
      </main>

      <BottomNav active="reading" onSelect={onNav} />
      {asking && (
        <UnlockModal wallet={wallet} k={asking.key} name={asking.name} onCancel={() => setAsking(null)}
          onCoupon={() => { doUnlockCoupon(wallet, asking.key, server).then((w) => { if (w) done(w, '쿠폰으로'); }).catch(() => showToast(SERVER_ERROR)); }}
          onGems={() => { doUnlockGems(wallet, asking.key, server).then((r) => { if (r.ok) done(r.wallet, '보석으로'); }).catch(() => showToast(SERVER_ERROR)); }}
          onCharge={() => { setAsking(null); showToast('결제는 준비 중이에요'); }} />
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}

/** 쓴 쿠폰이 어디에 쓰였는지 */
function usedName(key: string, fields: FieldReading[]) {
  if (key === 'ny2027.overall') return '올해 전체 흐름';
  const f = fields.find((x) => key === nyFieldKey(x.key));
  return f ? f.title : '신년운세';
}

/** 잠금 옆 가격표: 쿠폰이 있으면 쿠폰, 없으면 보석 */
function Price({ wallet, k }: { wallet: Wallet; k: NyKey }) {
  if (isUnlocked(wallet, k)) return <span style={{ fontSize: 12, fontWeight: 800, color: 'var(--text-soft)' }}>열림</span>;
  return (
    <span style={{ fontSize: 13, fontWeight: 900, color: '#8a6a1c' }}>
      {freeCoupon(wallet, k) ? '🎟️ 쿠폰 사용 가능' : `💎${nyPrice(k)}`}
    </span>
  );
}

function FieldCard({ f, wallet, expanded, onToggle, onOpen }: {
  f: FieldReading; wallet: Wallet; expanded: boolean; onToggle: () => void; onOpen: () => void;
}) {
  const k = nyFieldKey(f.key);
  const open = isUnlocked(wallet, k);
  return (
    <div className="card" style={{ padding: 14 }}>
      <button type="button" onClick={open ? onToggle : onOpen} aria-expanded={open ? expanded : undefined}
        style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 8, background: 'none', border: 0, padding: 0, cursor: 'pointer', textAlign: 'left', color: 'var(--text)' }}>
        <span style={{ fontSize: 20 }}>{FIELD_ICON[f.key]}</span>
        <b style={{ fontSize: 16 }}>{f.title}</b>
        {stars(f.stars)}
        <span style={{ marginLeft: 'auto' }}>
          {open ? <span style={{ fontWeight: 800, fontSize: 13 }}>{expanded ? '접기' : '보기'}</span> : <Price wallet={wallet} k={k} />}
        </span>
      </button>
      {!open && <p style={{ ...para, marginTop: 8, fontSize: 14 }}>🔒 {f.headline}</p>}
      {open && !expanded && <p style={{ ...para, marginTop: 8, fontSize: 14 }}>{f.headline}</p>}
      {open && expanded && (
        <div style={{ marginTop: 10, display: 'grid', gap: 10 }}>
          <p style={{ ...para, fontWeight: 800, color: 'var(--text)' }}>{f.headline}</p>
          <div style={soft}>#{f.keywords.join(' #')}</div>
          {f.qa.map((x) => (
            <div key={x.q} style={{ background: '#faf4ec', borderRadius: 12, padding: '10px 12px' }}>
              <div style={{ fontWeight: 900, marginBottom: 4 }}>Q. {x.q}</div>
              <p style={{ ...para, fontSize: 15 }}>{x.a}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/** 열어 볼까요? 쿠폰 / 보석 / 충전 */
function UnlockModal({ wallet, k, name, onCancel, onCoupon, onGems, onCharge }: {
  wallet: Wallet; k: NyKey; name: string; onCancel: () => void; onCoupon: () => void; onGems: () => void; onCharge: () => void;
}) {
  const coupon = freeCoupon(wallet, k);
  const cost = nyPrice(k);
  const short = cost - wallet.gems;
  const kind = couponKindFor(k);
  return (
    <div className="modal-backdrop" onClick={onCancel}>
      <div className="modal card" role="alertdialog" aria-label={`${name} 열기`} onClick={(e) => e.stopPropagation()}>
        <div style={{ fontSize: 36 }}>🔓</div>
        <h3 style={{ margin: '6px 0 4px', fontSize: 18 }}>{name}</h3>
        {coupon ? (
          <>
            <p className="modal-text">{COUPON_TEXT[coupon.kind].name}으로 무료로 열 수 있어요.</p>
            <div style={{ display: 'grid', gap: 10 }}>
              <button type="button" className="btn small" onClick={onCoupon}>🎟️ 쿠폰으로 열기</button>
              {short <= 0 && <button type="button" className="btn small secondary" onClick={onGems}>💎{cost}로 열기</button>}
              <button type="button" className="btn small secondary" onClick={onCancel}>다음에</button>
            </div>
          </>
        ) : short <= 0 ? (
          <>
            <p className="modal-text">💎{cost}로 열까요?<br /><span style={{ color: 'var(--text-soft)' }}>열고 나면 💎{wallet.gems - cost} 남아요</span></p>
            <div className="modal-actions">
              <button type="button" className="btn small secondary" onClick={onCancel}>취소</button>
              <button type="button" className="btn small" onClick={onGems}>열게요</button>
            </div>
          </>
        ) : (
          <>
            <p className="modal-text">
              보석이 <b>{short}개</b> 부족해요.<br />
              <span style={{ color: 'var(--text-soft)' }}>{kind ? '쓸 수 있는 쿠폰도 다 썼어요.' : `월별 상세는 💎${NY_PRICE.monthly}로 열 수 있어요.`}</span>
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
