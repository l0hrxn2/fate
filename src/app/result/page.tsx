'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Fragment, useEffect, useState } from 'react';
import { Character } from '@/components/Character';
import { ElementBars } from '@/components/ElementBars';
import { Sky } from '@/components/Sky';
import { josa } from '@/lib/josa';
import { loadProfile, readProfile, type Reading } from '@/lib/profile';
import { BRANCHES, BRANCH_KO, ELEMENTS, ELEMENT_KO, STEMS, STEM_KO, branchElement, stemElement, type Pillar } from '@/lib/saju';
import { MOOD_INFO, STEM_TYPES, stemPartner } from '@/lib/types';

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


const para: React.CSSProperties = { margin: 0, lineHeight: 1.7, color: '#5a4a44' };
const h3: React.CSSProperties = { margin: '16px 0 8px', fontSize: 15, fontWeight: 900 };
const cmpCell: React.CSSProperties = { background: '#faf4ec', borderRadius: 10, padding: '6px 8px', color: '#5a4a44' };

function SectionTitle({ children, sub }: { children: React.ReactNode; sub?: string }) {
  return (
    <div style={{ marginBottom: 8 }}>
      <h2 style={{ margin: 0, fontSize: 19, fontWeight: 900 }}>{children}</h2>
      {sub && <div style={{ fontSize: 12, fontWeight: 800, color: 'var(--text-soft)', marginTop: 2 }}>{sub}</div>}
    </div>
  );
}

function Bullets({ items, color }: { items: string[]; color: string }) {
  return (
    <ul style={{ margin: 0, padding: 0, listStyle: 'none', display: 'grid', gap: 8 }}>
      {items.map((t) => (
        <li key={t} style={{ display: 'flex', gap: 10, alignItems: 'flex-start', lineHeight: 1.5 }}>
          <span style={{ flex: 'none', width: 12, height: 12, marginTop: 6, borderRadius: 4, border: '2px solid var(--line)', background: color }} />
          <span>{t}</span>
        </li>
      ))}
    </ul>
  );
}

/** 나를 생해 주는 오행의 천간 두 개 */
function supporters(stem: number) {
  const e = ELEMENTS.indexOf(STEM_TYPES[stem].element);
  const g = (e + 4) % 5;
  return [g * 2, g * 2 + 1];
}

function MatchRow({ stem, gender, label, reason }: { stem: number; gender: 'm' | 'f'; label: string; reason: string }) {
  const t = STEM_TYPES[stem];
  return (
    <div style={{ display: 'grid', gridTemplateColumns: '64px 1fr', gap: 10, alignItems: 'center', padding: '8px 0', borderTop: '2px dashed #eadccb' }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`characters/${t.file}-${gender}.png`} alt="" style={{ width: 64, height: 64, objectFit: 'cover', objectPosition: '50% 30%', borderRadius: 16, border: '2px solid var(--line)', background: `color-mix(in srgb, ${t.color} 25%, white)` }} />
      <div>
        <div style={{ fontSize: 12, fontWeight: 800, color: 'var(--text-soft)' }}>{label}</div>
        <div style={{ fontWeight: 900 }}>{t.hanja} {t.ko}{ELEMENT_KO[t.element]} · {t.symbol}</div>
        <div style={{ fontSize: 13, lineHeight: 1.5, color: '#5a4a44' }}>{reason}</div>
      </div>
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
        {/* 유형 (MBTI처럼 코드 + 이름) */}
        <div className="card" style={{ textAlign: 'center' }}>
          <div style={{ display: 'inline-block', padding: '4px 14px', borderRadius: 99, background: type.color, color: '#fff', border: '2px solid var(--line)', fontWeight: 800, fontSize: 14 }}>
            {type.hanja} {type.ko}{ELEMENT_KO[type.element]} · {type.symbol}
          </div>
          <div style={{ marginTop: 14, fontSize: 40, fontWeight: 900, letterSpacing: 2, lineHeight: 1 }}>
            {type.hanja}<span style={{ color: type.color, WebkitTextStroke: '1.5px var(--line)' }}>·</span>{mood.hanja}
          </div>
          <div style={{ marginTop: 6, fontSize: 13, fontWeight: 800, color: 'var(--text-soft)' }}>
            {type.ko}{ELEMENT_KO[type.element]} {mood.short}
          </div>
          <h1 style={{ margin: '10px 0 8px', fontSize: 28, fontWeight: 900 }}>{title}</h1>
          <p style={{ margin: 0, lineHeight: 1.7, color: '#5a4a44' }}>{type.moodNotes[saju.mood]}</p>
          <div style={{ display: 'flex', gap: 6, justifyContent: 'center', marginTop: 14, flexWrap: 'wrap' }}>
            {type.keywords.map((k) => <span key={k} className="tag">#{k}</span>)}
            <span className="tag">#{mood.short}</span>
          </div>
        </div>

        {/* 천간 설명 */}
        <div className="card">
          <SectionTitle sub={`${type.hanja} ${type.ko}${ELEMENT_KO[type.element]} · ${type.polarity}의 ${ELEMENT_KO[type.element]}`}>나의 천간, {type.symbol}</SectionTitle>
          <p style={para}>{type.summary}</p>
          <h3 style={h3}>이런 모습이 있어요</h3>
          <Bullets items={type.traits} color={type.color} />
        </div>

        {/* 음양 설명 */}
        <div className="card">
          <SectionTitle sub={`양 ${saju.yangCount} · 음 ${saju.yinCount}${saju.hour ? '' : ' (여섯 글자 기준)'}`}>음양 유형, {mood.short}</SectionTitle>
          <div style={{ display: 'flex', gap: 4, margin: '4px 0 12px' }}>
            {Array.from({ length: total }, (_, i) => (
              <div key={i} style={{
                flex: 1, height: 22, borderRadius: 8, border: '2px solid var(--line)',
                background: i < saju.yangCount ? '#ffcf4d' : '#3d4485',
              }} />
            ))}
          </div>
          <p style={para}>{mood.description}</p>
          <h3 style={h3}>{mood.short}의 특징</h3>
          <Bullets items={mood.traits} color={saju.mood === 'yin' ? '#3d4485' : saju.mood === 'yang' ? '#f0a500' : '#e0789a'} />
          <h3 style={h3}>양기형과 음기형 비교</h3>
          <div style={{ display: 'grid', gridTemplateColumns: '64px 1fr 1fr', gap: 6, fontSize: 13, lineHeight: 1.5 }}>
            <span />
            {(['yang', 'yin'] as const).map((k) => (
              <span key={k} style={{ fontWeight: 900, textAlign: 'center', padding: '4px 0', borderRadius: 8, border: '2px solid var(--line)', background: k === 'yang' ? '#ffe28a' : '#c9cdf2', outline: saju.mood === k ? '3px solid var(--accent)' : 'none' }}>
                {MOOD_INFO[k].short}{saju.mood === k ? ' (나)' : ''}
              </span>
            ))}
            {([['충전', 'energy'], ['관계', 'relation'], ['스트레스', 'stress']] as const).map(([label, key]) => (
              <Fragment key={key}>
                <span style={{ fontWeight: 800, color: 'var(--text-soft)', paddingTop: 6 }}>{label}</span>
                <span style={cmpCell}>{MOOD_INFO.yang[key]}</span>
                <span style={cmpCell}>{MOOD_INFO.yin[key]}</span>
              </Fragment>
            ))}
          </div>
          {saju.mood === 'balanced' && (
            <p style={{ ...para, marginTop: 10, fontSize: 14 }}>균형형은 두 쪽의 모습을 모두 가지고 있어요. {MOOD_INFO.balanced.energy}</p>
          )}
        </div>

        {/* 연애와 일 */}
        <div className="card" style={{ display: 'grid', gap: 14 }}>
          <div>
            <SectionTitle>연애할 때</SectionTitle>
            <p style={para}>{type.love}</p>
          </div>
          <div>
            <SectionTitle>일할 때</SectionTitle>
            <p style={para}>{type.work}</p>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 10 }}>
              {type.jobs.map((j) => <span key={j} className="tag">{j}</span>)}
            </div>
          </div>
        </div>

        {/* 잘 맞는 천간 */}
        <div className="card">
          <SectionTitle>잘 맞는 천간</SectionTitle>
          <MatchRow stem={stemPartner(saju.dayStem)} gender={reading.gender} label="찰떡궁합 · 천간합" reason="서로 끌어당겨 하나로 합쳐지는 짝이에요. 함께 있으면 부족한 점을 자연스럽게 채워 줘요." />
          {supporters(saju.dayStem).map((s) => (
            <MatchRow key={s} stem={s} gender={reading.gender} label="든든한 지원군 · 상생" reason={`${ELEMENT_KO[STEM_TYPES[s].element]}의 기운이 나의 ${josa(ELEMENT_KO[type.element], '을', '를')} 살려 줘요. 힘들 때 기대면 힘을 얻어요.`} />
          ))}
        </div>

        {/* 주의할 점 */}
        <div className="card" style={{ display: 'grid', gap: 14 }}>
          <div>
            <SectionTitle>조심하면 좋은 점</SectionTitle>
            <p style={para}>{type.caution}</p>
          </div>
          <div>
            <SectionTitle>기억해 두세요</SectionTitle>
            <p style={para}>{type.advice}</p>
          </div>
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
