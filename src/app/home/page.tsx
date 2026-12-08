'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Character } from '@/components/Character';
import { Sky } from '@/components/Sky';
import { daysTogether, loadProfile, readProfile, type Profile, type Reading } from '@/lib/profile';
import { dailyFortune, elementNames } from '@/lib/fortune';
import { areaReadings, type AreaKey } from '@/lib/fortune-areas';
import { josa } from '@/lib/josa';
import { ELEMENT_KO, STEMS, BRANCHES, STEM_KO, BRANCH_KO, stemElement } from '@/lib/saju';

const NAV = [
  { key: 'home', label: '홈', icon: '🏠' },
  { key: 'dress', label: '꾸미기', icon: '👕' },
  { key: 'friends', label: '친구', icon: '🤝' },
  { key: 'shop', label: '상점', icon: '🛍️' },
  { key: 'me', label: '내 사주', icon: '📜' },
] as const;

export default function HomePage() {
  const router = useRouter();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [reading, setReading] = useState<Reading | null>(null);
  const [open, setOpen] = useState(false);
  const [area, setArea] = useState<AreaKey | null>(null);
  const [toast, setToast] = useState('');

  useEffect(() => {
    const p = loadProfile();
    if (!p) { router.replace('/'); return; }
    setProfile(p);
    setReading(readProfile(p.input));
  }, [router]);

  if (!profile || !reading) return null;
  const { saju, type, title, image } = reading;
  const fortune = dailyFortune(saju);
  const areas = areaReadings(saju, profile.input.gender, fortune);
  const todayEl = stemElement(fortune.today.stem);

  const soon = (label: string) => {
    setToast(`${josa(label, '은', '는')} 준비 중이에요`);
    setTimeout(() => setToast(''), 1800);
  };

  return (
    <div style={{ '--accent': type.color, minHeight: '100dvh', display: 'flex', flexDirection: 'column', paddingBottom: 84 } as React.CSSProperties}>
      {/* 위쪽 바 */}
      <header style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '18px 18px 10px' }}>
        <span className="tag">{type.hanja} {josa(type.ko, '과', '와')} 함께한 지 {daysTogether(profile)}일째</span>
        <span className="tag">🪙 0</span>
      </header>

      {/* 방 */}
      <section style={{ position: 'relative', margin: '0 14px', height: 380, borderRadius: 'var(--radius-lg)', border: '3px solid var(--line)', overflow: 'hidden', background: '#f6e6cf' }}>
        {/* 벽지 무늬 */}
        <div style={{ position: 'absolute', inset: 0, backgroundImage: 'radial-gradient(#ead3b3 2px, transparent 2px)', backgroundSize: '22px 22px' }} />
        {/* 창문: 음양 분위기의 하늘이 보여요 */}
        <div style={{ position: 'absolute', top: 26, left: '50%', transform: 'translateX(-50%)', width: 190, height: 130, borderRadius: '100px 100px 16px 16px', border: '6px solid #8d5a3b', overflow: 'hidden' }}>
          <Sky mood={saju.mood} compact />
          <div style={{ position: 'absolute', left: '50%', top: 0, bottom: 0, width: 6, background: '#8d5a3b', transform: 'translateX(-50%)' }} />
        </div>
        {/* 바닥 */}
        <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 130, background: '#d9a878', borderTop: '3px solid var(--line)' }} />
        <div style={{ position: 'absolute', left: '50%', bottom: 34, width: 200, height: 50, transform: 'translateX(-50%)', borderRadius: '50%', background: type.color, opacity: 0.35 }} />
        {/* 캐릭터 */}
        <div style={{ position: 'absolute', left: '50%', bottom: 16, transform: 'translateX(-50%)' }}>
          <Character src={image} alt={`${type.hanja} 캐릭터`} size={240} />
        </div>
      </section>

      {/* 오늘의 기운 */}
      <section style={{ padding: '16px 14px 0' }}>
        <div className="card">
          <button type="button" onClick={() => setOpen(!open)} style={{ width: '100%', textAlign: 'left', cursor: 'pointer', background: 'none', border: 0, padding: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontSize: 13, fontWeight: 800, color: 'var(--text-soft)' }}>
                오늘의 운세 · {STEMS[fortune.today.stem]}{BRANCHES[fortune.today.branch]}일 ({STEM_KO[fortune.today.stem]}{BRANCH_KO[fortune.today.branch]}, {ELEMENT_KO[todayEl]})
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
              {fortune.eventLine && <p style={{ margin: 0 }}>🔗 {fortune.eventLine}</p>}
              {fortune.sinsalLine && <p style={{ margin: 0 }}>✨ {fortune.sinsalLine}</p>}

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
              <div style={{ fontSize: 12, color: 'var(--text-soft)', lineHeight: 1.6 }}>
                오늘의 흐름: <b>{fortune.gradeLabel}</b> · 주제: {fortune.theme.name}({fortune.theme.hanja})<br />
                내 사주는 {fortune.strong ? '기운이 넘치는 편(신강)' : '기운을 채우면 좋은 편(신약)'}이라 {elementNames(fortune.goodElements)} 기운이 도움이 돼요.<br />
                이번 달 기운: {STEMS[fortune.monthPillar.stem]}{BRANCHES[fortune.monthPillar.branch]}월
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
          const style: React.CSSProperties = { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2, border: 0, background: 'none', cursor: 'pointer', opacity: n.key === 'home' ? 1 : 0.7 };
          if (n.key === 'me') return <Link key={n.key} href="/result" style={style}>{content}</Link>;
          if (n.key === 'home') return <span key={n.key} style={style}>{content}</span>;
          return <button key={n.key} type="button" style={style} onClick={() => soon(n.label)}>{content}</button>;
        })}
      </nav>
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
