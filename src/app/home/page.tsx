'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Room } from '@/components/Room';
import { DecorSheet, type DecorView } from '@/components/DecorSheet';
import { BuyModal } from '@/components/BuyModal';
import { BottomNav, type NavKey } from '@/components/BottomNav';
import { ELEMENT_LABEL, isCharged, lackingElement, sajuScroll, type DecorItem, type DecorState } from '@/lib/decor';
import { REWARD, type Wallet } from '@/lib/wallet';
import { SERVER_ERROR, doBuy, doCheckIn, doClaimFortune, doSaveDecor, loadState } from '@/lib/store';
import { api, type Charm } from '@/lib/api';
import { CharmCard } from '@/components/CharmCard';
import { daysTogether, loadProfile, readProfile, takeFlag, type Profile, type Reading } from '@/lib/profile';
import { dailyFortune } from '@/lib/fortune';
import { areaReadings, type AreaKey } from '@/lib/fortune-areas';
import { josa } from '@/lib/josa';
import { LoadError } from '@/components/LoadError';

/** 오늘 날짜(한국 시간). 예: 12월 8일 화요일 */
function todayLabel(now = new Date()) {
  const k = new Date(now.getTime() + 9 * 3600e3);
  return `${k.getUTCMonth() + 1}월 ${k.getUTCDate()}일 ${'일월화수목금토'[k.getUTCDay()]}요일`;
}


/** 코인·보석·출석 숫자만 */
const pickCounts = (w: Wallet) => ({ coins: w.coins, gems: w.gems, streak: w.streak, lastCheckIn: w.lastCheckIn, fortuneDay: w.fortuneDay });

export default function HomePage() {
  const router = useRouter();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [reading, setReading] = useState<Reading | null>(null);
  const [open, setOpen] = useState(false);
  const [area, setArea] = useState<AreaKey | null>(null);
  const [toast, setToast] = useState('');
  const [decor, setDecor] = useState<DecorState | null>(null);
  // 아래에서 올라오는 꾸미기 판 (상점·보석 충전도 이 안에 있어요)
  const [sheet, setSheet] = useState<'decor' | null>(null);
  const [decorView, setDecorView] = useState<DecorView>('items');
  const [wallet, setWallet] = useState<Wallet | null>(null);
  // 살까요? 확인창: 사고 나면 then()으로 방에 바로 놓아요
  const [buying, setBuying] = useState<{ item: DecorItem; then?: () => void } | null>(null);
  const [bubble, setBubble] = useState<{ text: string; key: number } | null>(null);
  // true: 로그인 중이라 서버에 저장
  const [server, setServer] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  // 친구들이 붙여 주고 간 행운 부적 (로그인 중일 때만)
  const [charms, setCharms] = useState<Charm[]>([]);

  useEffect(() => {
    const p = loadProfile();
    if (!p) { router.replace('/'); return; }
    setProfile(p);
    setReading(readProfile(p.input));
    // 프로필에서 '꾸미기'를 눌러 넘어왔으면 꾸미기 판을 바로 열어요
    if (takeFlag('openDecor')) setSheet('decor');
    const login = takeFlag('toast');

    // 로그인 중이면 서버에서, 아니면 이 기기에서 불러와요. 그다음 출석
    (async () => {
      const st = await loadState();
      setServer(st.server);
      setDecor(st.decor);
      setWallet(st.wallet);
      if (st.server) api.myCharms().then(setCharms).catch(() => {});
      const r = await doCheckIn(st).catch(() => null);
      if (r) setWallet(r.wallet);
      const reward = !r ? '' : st.first
        ? `🎁 시작 선물 🪙${REWARD.start} + 출석 🪙${r.coins}`
        : r.coins ? `📅 출석 보상 🪙+${r.coins}${r.gems ? ` · ${REWARD.streakDays}일 연속 💎+${r.gems}` : ''}` : '';
      // 로그인하고 왔으면 그 안내도 같이
      const msg = [login, reward].filter(Boolean).join(' · ');
      if (msg) {
        setToast(msg);
        setTimeout(() => setToast((t) => (t === msg ? '' : t)), 2600);
      }
    })().catch(() => setLoadFailed(true));
  }, [router]);

  // 말풍선은 3초 뒤에 사라져요
  useEffect(() => {
    if (!bubble) return;
    const id = setTimeout(() => setBubble(null), 3000);
    return () => clearTimeout(id);
  }, [bubble]);

  if (loadFailed) return <LoadError />;
  if (!profile || !reading || !decor || !wallet) return null;
  const decorOpen = sheet !== null;
  const { saju, type, title } = reading;
  const lacking = lackingElement(saju);
  const scroll = sajuScroll(saju);
  const fortune = dailyFortune(saju);
  const areas = areaReadings(saju, profile.input.gender, fortune);

  const showToast = (text: string, ms = 1800) => {
    setToast(text);
    setTimeout(() => setToast((t) => (t === text ? '' : t)), ms);
  };
  const toggleFortune = () => {
    if (!open) {
      doClaimFortune(wallet, server).then((r) => {
        if (r.coins) { setWallet((w) => (w ? { ...w, ...pickCounts(r.wallet) } : r.wallet)); showToast(`🔮 오늘의 운세 보상 🪙+${r.coins}`); }
      }).catch(() => showToast(SERVER_ERROR));
    }
    setOpen(!open);
  };
  const confirmBuy = async () => {
    if (!buying) return;
    const r = await doBuy(wallet, buying.item, server).catch(() => null);
    if (!r) { showToast(SERVER_ERROR); return; }
    if (!r.ok) return;
    setWallet(r.wallet);
    setBuying(null);
    if (buying.then) buying.then();
    else showToast(`${josa(buying.item.name, '을', '를')} 샀어요!`);
  };

  const changeDecor = (next: DecorState) => {
    const was = isCharged(decor, lacking);
    setDecor(next);
    doSaveDecor(next, server).catch(() => showToast(SERVER_ERROR));
    if (!was && isCharged(next, lacking)) {
      const { icon, name } = ELEMENT_LABEL[lacking];
      showToast(`${icon}${name} 기운 충전 완료!`);
      setBubble({ text: '오늘 좀 잘 풀릴 것 같아', key: Date.now() });
    }
  };
  const openDecor = (view: DecorView = 'items') => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setDecorView(view);
    setSheet('decor');
  };
  const onNav = (key: NavKey) => {
    if (key === 'home') setSheet(null);
    else if (key === 'profile') router.push('/profile');
    else if (key === 'reading') router.push('/reading');
    else router.push('/friends');
  };

  return (
    <div className={decorOpen ? 'decorating' : undefined} style={{ '--accent': type.color, minHeight: '100dvh', display: 'flex', flexDirection: 'column', paddingBottom: 84 } as React.CSSProperties}>
      {/* 위쪽 바 */}
      <header style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '18px 18px 10px' }}>
        <span className="tag">{type.hanja} {josa(type.ko, '과', '와')} 함께한 지 {daysTogether(profile)}일째</span>
        <span style={{ display: 'flex', gap: 6 }}>
          <button type="button" className="tag" style={{ cursor: 'pointer' }} aria-label={`코인 ${wallet.coins}개, 충전하기`} onClick={() => openDecor('coin')}>🪙 {wallet.coins}</button>
          <button type="button" className="tag" style={{ cursor: 'pointer' }} aria-label={`보석 ${wallet.gems}개, 충전하기`} onClick={() => openDecor('gem')}>💎 {wallet.gems}</button>
        </span>
      </header>

      {/* 방 */}
      <div style={{ position: 'relative' }}>
        <Room mood={saju.mood} color={type.color} sitSrc={`characters/sit/${type.file}-${profile.input.gender}.webp`} alt={`${type.hanja} 캐릭터`}
          decor={decor} scroll={scroll} bubble={bubble} />
        {!decorOpen && (
          <button type="button" onClick={() => openDecor()} aria-label="방 꾸미기"
            style={{ position: 'absolute', right: 24, bottom: 10, height: 40, padding: '0 14px', borderRadius: 999, border: '3px solid var(--line)', background: 'var(--surface)', color: 'var(--text)', fontWeight: 900, fontSize: 14, cursor: 'pointer', boxShadow: '0 3px 0 var(--line)' }}>
            🎨 꾸미기
          </button>
        )}
      </div>

      {charms.length > 0 && !decorOpen && (
        <CharmCard charms={charms} onThanks={() => { setCharms([]); api.ackCharms().catch(() => {}); }} />
      )}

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
        <button type="button" className="card" onClick={() => router.push('/reading')}
          style={{ width: '100%', marginTop: 12, display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', textAlign: 'left', padding: '12px 14px' }}>
          <span style={{ fontSize: 22 }}>🗓️</span>
          <span style={{ flex: 1 }}>
            <b style={{ display: 'block' }}>이달의 운세</b>
            <span style={{ fontSize: 13, color: 'var(--text-soft)' }}>{new Date(Date.now() + 9 * 3600e3).getUTCMonth() + 1}월 한 달은 어떨까?</span>
          </span>
          <span style={{ fontWeight: 800 }}>보기 ›</span>
        </button>
        <p style={{ margin: '12px 4px 0', fontSize: 13, color: 'var(--text-soft)' }}>
          나의 유형: <b style={{ color: 'var(--text)' }}>{title}</b>
        </p>
      </section>

      {/* 아래 메뉴 */}
      <BottomNav active="home" onSelect={onNav} />
      {sheet === 'decor' && (
        <DecorSheet decor={decor} onChange={changeDecor} onClose={() => setSheet(null)} lacking={lacking} color={type.color} scroll={scroll}
          wallet={wallet} onLocked={(item, place) => setBuying({ item, then: place })}
          view={decorView} onView={setDecorView} onPay={() => showToast('결제는 준비 중이에요')} />
      )}
      {buying && (
        <BuyModal item={buying.item} wallet={wallet} color={type.color} scroll={scroll} onConfirm={confirmBuy} onCancel={() => setBuying(null)}
          onCharge={(c) => { setBuying(null); openDecor(c); }} />
      )}
      {toast && <div className={`toast${decorOpen ? ' over-sheet' : ''}`}>{toast}</div>}
    </div>
  );
}
