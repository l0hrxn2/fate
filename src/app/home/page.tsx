'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Character } from '@/components/Character';
import { Sky } from '@/components/Sky';
import { daysTogether, loadProfile, readProfile, todayFortune, type Profile, type Reading } from '@/lib/profile';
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
  const [toast, setToast] = useState('');

  useEffect(() => {
    const p = loadProfile();
    if (!p) { router.replace('/'); return; }
    setProfile(p);
    setReading(readProfile(p.input));
  }, [router]);

  if (!profile || !reading) return null;
  const { saju, type, title, image } = reading;
  const fortune = todayFortune(saju.dayStem);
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
        <button type="button" className="card" onClick={() => setOpen(!open)} style={{ width: '100%', textAlign: 'left', cursor: 'pointer' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: 13, fontWeight: 800, color: 'var(--text-soft)' }}>
              오늘의 기운 · {STEMS[fortune.today.stem]}{BRANCHES[fortune.today.branch]}일 ({STEM_KO[fortune.today.stem]}{BRANCH_KO[fortune.today.branch]}, {ELEMENT_KO[todayEl]})
            </span>
            <span style={{ fontWeight: 800 }}>{open ? '접기' : '보기'}</span>
          </div>
          <h2 style={{ margin: '8px 0 0', fontSize: 20 }}>{fortune.title}</h2>
          {open && <p style={{ margin: '8px 0 0', lineHeight: 1.6, color: '#5a4a44' }}>{fortune.body}</p>}
        </button>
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
