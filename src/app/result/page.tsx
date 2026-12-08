'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Character } from '@/components/Character';
import { ElementBars } from '@/components/ElementBars';
import { Sky } from '@/components/Sky';
import { loadProfile, readProfile, type Reading } from '@/lib/profile';
import { BRANCHES, BRANCH_KO, ELEMENT_KO, STEMS, STEM_KO, branchElement, stemElement, type Pillar } from '@/lib/saju';
import { MOOD_INFO } from '@/lib/types';

function PillarCell({ title, p }: { title: string; p: Pillar | null }) {
  const box = (ch: string, ko: string, el: string, yang: boolean) => (
    <div style={{
      border: '2px solid var(--line)', borderRadius: 12, padding: '6px 0', textAlign: 'center',
      background: `color-mix(in srgb, var(--${el}) 22%, white)`,
    }}>
      <div style={{ fontSize: 24, fontWeight: 900, lineHeight: 1.1 }}>{ch}</div>
      <div style={{ fontSize: 11, color: 'var(--text-soft)', fontWeight: 700 }}>
        {ko} · {yang ? '양' : '음'}
      </div>
    </div>
  );
  return (
    <div style={{ display: 'grid', gap: 6 }}>
      <div style={{ textAlign: 'center', fontSize: 12, fontWeight: 800, color: 'var(--text-soft)' }}>{title}</div>
      {p ? (
        <>
          {box(STEMS[p.stem], STEM_KO[p.stem], stemElement(p.stem), p.stem % 2 === 0)}
          {box(BRANCHES[p.branch], BRANCH_KO[p.branch], branchElement(p.branch), p.branch % 2 === 0)}
        </>
      ) : (
        <div style={{ border: '2px dashed #c9b9aa', borderRadius: 12, height: 118, display: 'grid', placeItems: 'center', color: 'var(--text-soft)', fontWeight: 800 }}>?</div>
      )}
    </div>
  );
}

export default function ResultPage() {
  const router = useRouter();
  const [reading, setReading] = useState<Reading | null>(null);
  const [toast, setToast] = useState('');

  useEffect(() => {
    const p = loadProfile();
    if (!p) { router.replace('/input'); return; }
    setReading(readProfile(p.input));
  }, [router]);

  if (!reading) return null;
  const { saju, type, title, image } = reading;
  const mood = MOOD_INFO[saju.mood];
  const total = saju.yangCount + saju.yinCount;

  const share = async () => {
    const text = `나는 ${type.hanja}${type.ko} · ${title}! 내 사주 속 오행 캐릭터를 찾아보세요.`;
    try {
      if (!navigator.share) throw new Error('no share');
      await navigator.share({ title: '오행 캐릭터', text, url: location.origin });
    } catch (e) {
      if ((e as Error).name === 'AbortError') return; // 사용자가 공유를 취소했어요
      try {
        await navigator.clipboard.writeText(text);
        setToast('공유 문구를 복사했어요');
      } catch {
        setToast('공유할 수 없는 환경이에요');
      }
    }
    setTimeout(() => setToast(''), 2000);
  };

  return (
    <div style={{ '--accent': type.color } as React.CSSProperties}>
      {/* 캐릭터와 하늘 */}
      <section style={{ position: 'relative', height: 460, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <Sky mood={saju.mood} />
        <div style={{ position: 'relative', marginTop: 28, display: 'flex', gap: 8 }}>
          <span className="tag">{mood.sky} · {mood.label}</span>
          <span className="tag">양 {saju.yangCount} · 음 {saju.yinCount}</span>
        </div>
        <div style={{ position: 'relative', marginTop: 'auto', marginBottom: 6 }}>
          <Character src={image} alt={`${type.hanja} 캐릭터`} size={300} />
        </div>
      </section>

      <div style={{ position: 'relative', marginTop: -28, padding: '0 18px 40px', display: 'grid', gap: 16 }}>
        {/* 유형 */}
        <div className="card" style={{ textAlign: 'center' }}>
          <div style={{ display: 'inline-block', padding: '4px 14px', borderRadius: 99, background: type.color, color: '#fff', border: '2px solid var(--line)', fontWeight: 800, fontSize: 14 }}>
            {type.hanja} {type.ko}{ELEMENT_KO[type.element]} · {type.symbol}
          </div>
          <h1 style={{ margin: '12px 0 8px', fontSize: 28, fontWeight: 900 }}>{title}</h1>
          <p style={{ margin: 0, lineHeight: 1.7, color: '#5a4a44' }}>{type.summary}</p>
          <div style={{ display: 'flex', gap: 6, justifyContent: 'center', marginTop: 14, flexWrap: 'wrap' }}>
            {type.keywords.map((k) => <span key={k} className="tag">#{k}</span>)}
          </div>
        </div>

        {/* 음양 */}
        <div className="card">
          <h2 style={{ margin: '0 0 6px', fontSize: 18 }}>음양의 기운 · {mood.label}</h2>
          <div style={{ display: 'flex', gap: 4, margin: '12px 0' }}>
            {Array.from({ length: total }, (_, i) => (
              <div key={i} style={{
                flex: 1, height: 22, borderRadius: 8, border: '2px solid var(--line)',
                background: i < saju.yangCount ? '#ffcf4d' : '#3d4485',
              }} />
            ))}
          </div>
          <p style={{ margin: 0, lineHeight: 1.6, color: '#5a4a44' }}>{mood.description}</p>
        </div>

        {/* 사주 원국 */}
        <div className="card">
          <h2 style={{ margin: '0 0 12px', fontSize: 18 }}>나의 사주팔자</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8 }}>
            <PillarCell title="시주" p={saju.hour} />
            <PillarCell title="일주 (나)" p={saju.day} />
            <PillarCell title="월주" p={saju.month} />
            <PillarCell title="년주" p={saju.year} />
          </div>
          <p style={{ margin: '12px 0 0', fontSize: 12, color: 'var(--text-soft)', lineHeight: 1.5 }}>
            양력 {saju.solarDate.year}.{saju.solarDate.month}.{saju.solarDate.day}
            {saju.solarTime && ` · 진태양시 ${saju.solarTime.hour}시 ${saju.solarTime.minute}분`}
            {saju.dstApplied && ' · 서머타임 보정'}
            {!saju.hour && ' · 시간 모름'}
          </p>
        </div>

        {/* 오행 */}
        <div className="card">
          <h2 style={{ margin: '0 0 12px', fontSize: 18 }}>오행 분포</h2>
          <ElementBars elements={saju.elements} total={total} />
        </div>

        {/* 강점과 조언 */}
        <div className="card" style={{ display: 'grid', gap: 12 }}>
          <div>
            <h2 style={{ margin: '0 0 4px', fontSize: 16 }}>이럴 때 빛나요</h2>
            <p style={{ margin: 0, lineHeight: 1.6, color: '#5a4a44' }}>{type.strengths}</p>
          </div>
          <div>
            <h2 style={{ margin: '0 0 4px', fontSize: 16 }}>기억해 두세요</h2>
            <p style={{ margin: 0, lineHeight: 1.6, color: '#5a4a44' }}>{type.advice}</p>
          </div>
        </div>

        <div style={{ display: 'grid', gap: 10, marginTop: 4 }}>
          <Link href="/home" className="btn">내 캐릭터와 함께하기</Link>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <button type="button" className="btn secondary small" onClick={share}>결과 공유</button>
            <Link href="/input" className="btn secondary small">다시 입력</Link>
          </div>
        </div>
        <p style={{ margin: 0, textAlign: 'center', fontSize: 12, color: 'var(--text-soft)' }}>
          사주 풀이는 재미로 즐겨 주세요.
        </p>
      </div>
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
