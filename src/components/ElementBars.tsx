import { ELEMENTS, ELEMENT_KO, type Element } from '@/lib/saju';

/** 오행 분포 막대 */
export function ElementBars({ elements, total }: { elements: Record<Element, number>; total: number }) {
  return (
    <div style={{ display: 'grid', gap: 8 }}>
      {ELEMENTS.map((e) => {
        const n = elements[e];
        return (
          <div key={e} style={{ display: 'grid', gridTemplateColumns: '28px 1fr 34px', alignItems: 'center', gap: 8 }}>
            <span style={{ fontWeight: 800 }}>{ELEMENT_KO[e]}</span>
            <div style={{ height: 16, borderRadius: 99, background: '#f1e8dc', border: '2px solid var(--line)', overflow: 'hidden' }}>
              <div style={{ width: `${(n / total) * 100}%`, height: '100%', background: `var(--${e})`, transition: 'width 0.6s' }} />
            </div>
            <span style={{ fontSize: 13, color: n === 0 ? '#c0392b' : 'var(--text-soft)', fontWeight: 700, textAlign: 'right' }}>
              {n === 0 ? '없음' : `${n}개`}
            </span>
          </div>
        );
      })}
    </div>
  );
}
