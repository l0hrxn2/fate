'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Room } from '@/components/Room';
import { DecorSheet } from '@/components/DecorSheet';
import { BuyModal, ShopSheet } from '@/components/ShopSheet';
import { ELEMENT_LABEL, isCharged, lackingElement, loadDecor, saveDecor, type DecorItem, type DecorState } from '@/lib/decor';
import { REWARD, buy, checkIn, claimFortune, loadWallet, newWallet, saveWallet, type Wallet } from '@/lib/wallet';
import { pillarName } from '@/lib/saju';
import { daysTogether, loadProfile, readProfile, type Profile, type Reading } from '@/lib/profile';
import { dailyFortune } from '@/lib/fortune';
import { areaReadings, type AreaKey } from '@/lib/fortune-areas';
import { josa } from '@/lib/josa';

/** 오늘 날짜(한국 시간). 예: 12월 8일 화요일 */
function todayLabel(now = new Date()) {
  const k = new Date(now.getTime() + 9 * 3600e3);
  return `${k.getUTCMonth() + 1}월 ${k.getUTCDate()}일 ${'일월화수목금토'[k.getUTCDay()]}요일`;
}

const NAV = [
  { key: 'home', label: '홈', icon: '🏠' },
  { key: 'dress', label: '꾸미기', icon: '👕' },
  { key: 'friends', label: '친구', icon: '🤝' },
  { key: 'shop', label: '상점', icon: '🛍️' },
  { key: 'me', label: '프로필', icon: '👤' },
] as const;

export default function HomePage() {
  const router = useRouter();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [reading, setReading] = useState<Reading | null>(null);
  const [open, setOpen] = useState(false);
  const [area, setArea] = useState<AreaKey | null>(null);
  const [toast, setToast] = useState('');
  const [decor, setDecor] = useState<DecorState | null>(null);
  // 아래에서 올라오는 판: 꾸미기 또는 상점
  const [sheet, setSheet] = useState<'decor' | 'shop' | null>(null);
  const [shopView, setShopView] = useState<'items' | 'gems'>('items');
  const [wallet, setWallet] = useState<Wallet | null>(null);
  // 살까요? 확인창: 사고 나면 then()으로 방에 바로 놓아요
  const [buying, setBuying] = useState<{ item: DecorItem; then?: () => void } | null>(null);
  const [bubble, setBubble] = useState<{ text: string; key: number } | null>(null);

  useEffect(() => {
    const p = loadProfile();
    if (!p) { router.replace('/'); return; }
    setProfile(p);
    setReading(readProfile(p.input));
    const d = loadDecor();
    setDecor(d);

    // 출석: 처음이면 시작 선물도 같이 (무료 시험판에서 이미 놓은 아이템은 가진 걸로)
    const first = loadWallet() === null;
    const w0 = loadWallet() ?? newWallet([d.floor, d.wall, d.furniture, d.rug, d.wallDeco, d.sill, d.floorProp].filter((x): x is string => !!x));
    const r = checkIn(w0);
    saveWallet(r.wallet);
    setWallet(r.wallet);
    const msg = first
      ? `🎁 시작 선물 🪙${REWARD.start} + 출석 🪙${r.coins}`
      : r.coins ? `📅 출석 보상 🪙+${r.coins}${r.gems ? ` · ${REWARD.streakDays}일 연속 💎+${r.gems}` : ''}` : '';
    if (msg) {
      setToast(msg);
      setTimeout(() => setToast((t) => (t === msg ? '' : t)), 2600);
    }
  }, [router]);

  // 말풍선은 3초 뒤에 사라져요
  useEffect(() => {
    if (!bubble) return;
    const id = setTimeout(() => setBubble(null), 3000);
    return () => clearTimeout(id);
  }, [bubble]);

  if (!profile || !reading || !decor || !wallet) return null;
  const decorOpen = sheet !== null;
  const { saju, type, title } = reading;
  const lacking = lackingElement(saju);
  // 사주 족자: 오른쪽부터 년·월·일·시 (시간을 모르면 빈칸)
  const scroll = [saju.hour ? pillarName(saju.hour) : '　　', pillarName(saju.day), pillarName(saju.month), pillarName(saju.year)];
  const fortune = dailyFortune(saju);
  const areas = areaReadings(saju, profile.input.gender, fortune);

  const showToast = (text: string, ms = 1800) => {
    setToast(text);
    setTimeout(() => setToast((t) => (t === text ? '' : t)), ms);
  };
  const changeWallet = (w: Wallet) => { setWallet(w); saveWallet(w); };

  const toggleFortune = () => {
    if (!open) {
      const r = claimFortune(wallet);
      if (r.coins) { changeWallet(r.wallet); showToast(`🔮 오늘의 운세 보상 🪙+${r.coins}`); }
    }
    setOpen(!open);
  };
  const confirmBuy = () => {
    if (!buying) return;
    const r = buy(wallet, buying.item);
    if (!r.ok) return;
    changeWallet(r.wallet);
    setBuying(null);
    if (buying.then) buying.then();
    else showToast(`${josa(buying.item.name, '을', '를')} 샀어요! 꾸미기에서 놓아 보세요`, 2200);
  };
  const soon = (label: string) => showToast(`${josa(label, '은', '는')} 준비 중이에요`);

  const changeDecor = (next: DecorState) => {
    const was = isCharged(decor, lacking);
    setDecor(next);
    saveDecor(next);
    if (!was && isCharged(next, lacking)) {
      const { icon, name } = ELEMENT_LABEL[lacking];
      showToast(`${icon}${name} 기운 충전 완료!`);
      setBubble({ text: '오늘 좀 잘 풀릴 것 같아', key: Date.now() });
    }
  };
  const openSheet = (s: 'decor' | 'shop', view: 'items' | 'gems' = 'items') => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setShopView(view);
    setSheet(s);
  };

  return (
    <div className={decorOpen ? 'decorating' : undefined} style={{ '--accent': type.color, minHeight: '100dvh', display: 'flex', flexDirection: 'column', paddingBottom: 84 } as React.CSSProperties}>
      {/* 위쪽 바 */}
      <header style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '18px 18px 10px' }}>
        <span className="tag">{type.hanja} {josa(type.ko, '과', '와')} 함께한 지 {daysTogether(profile)}일째</span>
        <span style={{ display: 'flex', gap: 6 }}>
          <span className="tag" aria-label={`코인 ${wallet.coins}개`}>🪙 {wallet.coins}</span>
          <button type="button" className="tag" style={{ cursor: 'pointer' }} aria-label={`보석 ${wallet.gems}개, 충전하기`} onClick={() => openSheet('shop', 'gems')}>💎 {wallet.gems}</button>
        </span>
      </header>

      {/* 방 */}
      <Room mood={saju.mood} color={type.color} sitSrc={`characters/sit/${type.file}-${profile.input.gender}.webp`} alt={`${type.hanja} 캐릭터`}
        decor={decor} scroll={scroll} bubble={bubble} />

      {/* 오늘의 기운 */}
      <section style={{ padding: '16px 14px 0' }}>
        <div className="card">
          <button type="button" onClick={toggleFortune} style={{ width: '100%', textAlign: 'left', cursor: 'pointer', background: 'none', border: 0, padding: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontSize: 13, fontWeight: 800, color: 'var(--text-soft)' }}>
                오늘의 운세 · {todayLabel()}
              </span>
              <span style={{ fontWeight: 800 }}>{open ? '접기' : '보기'}</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 10 }}>
              <div style={{ flex: 'none', width: 62, height: 62, borderRadius: '50%', border: '3px solid var(--line)', display: 'grid', placeItems: 'center', background: `conic-gradient(${type.color} ${fortune.score * 3.6}deg, #f1e7da 0)` }}>
                <div style={{ width: 44, height: 44, borderRadius: '50%', background: '#fff', display: 'grid', placeItems: 'center', fontWeight: 900, fontSize: 17 }}>{fortune.score}</div>
              </div>
              <div>
                <h2 style={{ margin: 0, fontSize: 20 }}>{fortune.title}</h2>
                <div style={{ fontSize: 12, fontWeight: 800, color: 'var(--text-soft)', marginTop: 4 }}>{fortune.tags.join(' ')}</div>
              </div>
            </div>
            <p style={{ margin: '10px 0 0', lineHeight: 1.6, color: '#5a4a44' }}>{fortune.summary}</p>
          </button>
          {open && (
            <div style={{ marginTop: 10, display: 'grid', gap: 10, lineHeight: 1.6, color: '#5a4a44' }}>
              <div style={{ fontWeight: 900, fontSize: 13, color: 'var(--text)', marginBottom: -4 }}>분야별 운세 <span style={{ fontWeight: 700, color: 'var(--text-soft)' }}>· 눌러서 자세히 보기</span></div>
              {areas.map((r) => {
                const on = area === r.key;
                return (
                  <div key={r.key} style={{ background: '#faf4ec', borderRadius: 14, border: on ? '2px solid var(--line)' : '2px solid transparent' }}>
                    <button type="button" onClick={() => setArea(on ? null : r.key)} aria-expanded={on}
                      style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 8, padding: '10px 12px', background: 'none', border: 0, cursor: 'pointer', textAlign: 'left' }}>
                      <span style={{ fontSize: 18 }}>{r.icon}</span>
                      <span style={{ fontWeight: 900, color: 'var(--text)', minWidth: 34 }}>{r.label}</span>
                      <span aria-label={`별 5개 중 ${r.stars}개`} style={{ color: '#f0a500', letterSpacing: 1 }}>{'★'.repeat(r.stars)}<span style={{ color: '#ddd0c2' }}>{'★'.repeat(5 - r.stars)}</span></span>
                      <span style={{ marginLeft: 'auto', fontSize: 13, fontWeight: 800, color: 'var(--text-soft)' }}>{on ? '접기' : '보기'}</span>
                    </button>
                    {!on && <div style={{ padding: '0 12px 10px', fontSize: 14 }}>{r.headline}</div>}
                    {on && (
                      <div style={{ padding: '0 12px 12px', display: 'grid', gap: 8, fontSize: 14 }}>
                        <p style={{ margin: 0, fontWeight: 800, color: 'var(--text)' }}>{r.headline} {r.theme}</p>
                        <p style={{ margin: 0, fontSize: 13, color: 'var(--text-soft)' }}>{r.reason}{r.extra && ` ${r.extra}`}</p>
                        {r.situations.map((s) => (
                          <div key={s.label} style={{ background: '#fff', borderRadius: 10, padding: '8px 10px' }}>
                            <div style={{ fontWeight: 900, fontSize: 12, color: 'var(--text-soft)' }}>{s.label}</div>
                            <div>{s.text}</div>
                          </div>
                        ))}
                        <p style={{ margin: 0 }}>👉 <b>오늘의 팁</b> {r.tip}</p>
                      </div>
                    )}
                  </div>
                );
              })}

              <div style={{ background: '#faf4ec', borderRadius: 14, padding: '10px 12px' }}>
                <div style={{ fontWeight: 900, fontSize: 13, color: 'var(--text)' }}>🍀 한마디</div>
                <div style={{ fontSize: 14 }}>{fortune.advice}</div>
              </div>
              <div style={{ fontWeight: 900, fontSize: 13, color: 'var(--text)', marginBottom: -4 }}>🎁 오늘의 행운</div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 6, textAlign: 'center', fontSize: 12 }}>
                {([['색', fortune.lucky.color], ['숫자', String(fortune.lucky.number)], ['방향', fortune.lucky.direction], ['아이템', fortune.lucky.item]] as const).map(([k, v]) => (
                  <div key={k} style={{ border: '2px solid var(--line)', borderRadius: 12, padding: '6px 2px' }}>
                    <div style={{ color: 'var(--text-soft)', fontWeight: 800 }}>{k}</div>
                    <div style={{ fontWeight: 900, fontSize: 13, color: 'var(--text)' }}>{v}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
        <p style={{ margin: '12px 4px 0', fontSize: 13, color: 'var(--text-soft)' }}>
          나의 유형: <b style={{ color: 'var(--text)' }}>{title}</b>
        </p>
      </section>

      {/* 아래 메뉴 */}
      <nav style={{ position: 'fixed', bottom: 0, left: '50%', transform: 'translateX(-50%)', width: '100%', maxWidth: 440, background: 'var(--surface)', borderTop: '3px solid var(--line)', display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', padding: '8px 4px 14px' }}>
        {NAV.map((n) => {
          const content = (
            <>
              <span style={{ fontSize: 22 }}>{n.icon}</span>
              <span style={{ fontSize: 12, fontWeight: 800 }}>{n.label}</span>
            </>
          );
          const style: React.CSSProperties = { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2, border: 0, background: 'none', cursor: 'pointer', opacity: n.key === (sheet === 'decor' ? 'dress' : sheet === 'shop' ? 'shop' : 'home') ? 1 : 0.7 };
          if (n.key === 'me') {
            // 프로필에서 들어왔다고 표시해 두면, 결과 화면 아래 버튼이 '홈으로 돌아가기'로 보여요.
            const markFromHome = () => { try { sessionStorage.setItem('fate.fromHome', '1'); } catch { /* 무시 */ } };
            return <Link key={n.key} href="/result" style={style} onClick={markFromHome}>{content}</Link>;
          }
          if (n.key === 'home') return <button key={n.key} type="button" style={style} onClick={() => setSheet(null)}>{content}</button>;
          if (n.key === 'dress') return <button key={n.key} type="button" style={style} onClick={() => openSheet('decor')}>{content}</button>;
          if (n.key === 'shop') return <button key={n.key} type="button" style={style} onClick={() => openSheet('shop')}>{content}</button>;
          return <button key={n.key} type="button" style={style} onClick={() => soon(n.label)}>{content}</button>;
        })}
      </nav>
      {sheet === 'decor' && (
        <DecorSheet decor={decor} onChange={changeDecor} onClose={() => setSheet(null)} lacking={lacking} color={type.color} scroll={scroll}
          wallet={wallet} onLocked={(item, place) => setBuying({ item, then: place })} />
      )}
      {sheet === 'shop' && (
        <ShopSheet wallet={wallet} lacking={lacking} color={type.color} scroll={scroll} view={shopView} onView={setShopView}
          onBuy={(item) => setBuying({ item })} onClose={() => setSheet(null)} onPay={() => showToast('결제는 준비 중이에요')} />
      )}
      {buying && (
        <BuyModal item={buying.item} wallet={wallet} color={type.color} scroll={scroll} onConfirm={confirmBuy} onCancel={() => setBuying(null)}
          onCharge={() => { setBuying(null); openSheet('shop', 'gems'); }} />
      )}
      {toast && <div className={`toast${decorOpen ? ' over-sheet' : ''}`}>{toast}</div>}
    </div>
  );
}
