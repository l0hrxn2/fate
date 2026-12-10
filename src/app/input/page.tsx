'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { NAME_MAX, cleanName, loadProfile, saveProfile, setFlag, takeFlag } from '@/lib/profile';
import { pushInfo } from '@/lib/auth';
import { toSolarDate, type BirthInput } from '@/lib/saju';

const THIS_YEAR = new Date().getFullYear();
const YEARS = Array.from({ length: THIS_YEAR - 1930 + 1 }, (_, i) => THIS_YEAR - i);
const range = (n: number, start = 1) => Array.from({ length: n }, (_, i) => i + start);

const label: React.CSSProperties = { fontWeight: 800, fontSize: 15, marginBottom: 8, display: 'block' };
const select: React.CSSProperties = {
  height: 52, borderRadius: 'var(--radius-sm)', border: '3px solid var(--line)', background: 'var(--surface)',
  padding: '0 10px', fontSize: 17, fontWeight: 700, width: '100%',
};

function Segmented<T extends string>({ value, onChange, options }: {
  value: T; onChange: (v: T) => void; options: { value: T; label: string }[];
}) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: `repeat(${options.length}, 1fr)`, gap: 8 }}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          onClick={() => onChange(o.value)}
          className={`btn small ${value === o.value ? '' : 'secondary'}`}
          aria-pressed={value === o.value}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export default function InputPage() {
  const router = useRouter();
  const [calendar, setCalendar] = useState<'solar' | 'lunar'>('solar');
  const [leap, setLeap] = useState(false);
  const [year, setYear] = useState(2000);
  const [month, setMonth] = useState(1);
  const [day, setDay] = useState(1);
  const [unknownTime, setUnknownTime] = useState(false);
  const [hour, setHour] = useState(12);
  const [minute, setMinute] = useState(0);
  const [gender, setGender] = useState<'m' | 'f'>('f');
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  // 프로필의 '정보 변경'으로 들어왔는지
  const [edit, setEdit] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (takeFlag('edit')) setEdit(true);
    const p = loadProfile();
    if (!p) return;
    setName(p.name ?? '');
    const i = p.input;
    setCalendar(i.calendar); setLeap(!!i.leapMonth); setYear(i.year); setMonth(i.month); setDay(i.day);
    setUnknownTime(i.hour === null); setHour(i.hour ?? 12); setMinute(i.minute ?? 0); setGender(i.gender);
  }, []);

  const maxDay = calendar === 'solar' ? new Date(year, month, 0).getDate() : 30;

  const submit = async () => {
    if (!cleanName(name)) {
      setError('이름을 입력해 주세요.');
      return;
    }
    const input: BirthInput = {
      calendar, year, month, day, leapMonth: calendar === 'lunar' && leap,
      hour: unknownTime ? null : hour, minute: unknownTime ? null : minute, gender,
    };
    try {
      toSolarDate(input);
    } catch {
      setError('없는 날짜예요. 음력 날짜와 윤달 여부를 다시 확인해 주세요.');
      return;
    }
    // 로그인 중이면 서버에도 저장해요
    setSaving(true);
    try {
      await pushInfo(input, cleanName(name));
    } catch {
      setSaving(false);
      setError('저장하지 못했어요. 잠시 후 다시 해 주세요.');
      return;
    }
    saveProfile(input, name);
    if (edit) {
      setFlag('toast', '정보를 바꿨어요');
      router.push('/profile');
    } else {
      router.push('/result');
    }
  };

  return (
    <div style={{ padding: '32px 22px 40px' }}>
      <button type="button" onClick={() => router.back()} style={{ border: 0, background: 'none', fontSize: 15, fontWeight: 700, color: 'var(--text-soft)', padding: 0, cursor: 'pointer' }}>
        ← 뒤로
      </button>
      <h1 style={{ fontSize: 26, fontWeight: 900, margin: '18px 0 6px' }}>{edit ? '정보 변경' : '나에 대해 알려 주세요'}</h1>
      <p style={{ margin: '0 0 28px', color: 'var(--text-soft)', lineHeight: 1.6 }}>
        {edit
          ? '생년월일이나 성별이 바뀌면 캐릭터도 바뀔 수 있어요. 함께한 날, 코인, 꾸민 방은 그대로예요.'
          : '생년월일과 태어난 시간으로 사주를 계산해서 나의 캐릭터를 찾아요.'}
      </p>

      <div style={{ display: 'grid', gap: 24 }}>
        <section>
          <label htmlFor="name" style={label}>이름</label>
          <input
            id="name" type="text" value={name} maxLength={NAME_MAX * 2} placeholder="이름을 입력해 주세요" autoComplete="nickname"
            onChange={(e) => { setName([...e.target.value].slice(0, NAME_MAX).join('')); setError(''); }}
            style={{ ...select, padding: '0 14px' }}
          />
        </section>

        <section>
          <span style={label}>달력</span>
          <Segmented value={calendar} onChange={(v) => { setCalendar(v); setError(''); }}
            options={[{ value: 'solar', label: '양력' }, { value: 'lunar', label: '음력' }]} />
          {calendar === 'lunar' && (
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 10, fontWeight: 700 }}>
              <input type="checkbox" checked={leap} onChange={(e) => setLeap(e.target.checked)} style={{ width: 20, height: 20 }} />
              윤달이에요
            </label>
          )}
        </section>

        <section>
          <span style={label}>생년월일</span>
          <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr 1fr', gap: 8 }}>
            <select aria-label="년" style={select} value={year} onChange={(e) => setYear(+e.target.value)}>
              {YEARS.map((y) => <option key={y} value={y}>{y}년</option>)}
            </select>
            <select aria-label="월" style={select} value={month} onChange={(e) => setMonth(+e.target.value)}>
              {range(12).map((m) => <option key={m} value={m}>{m}월</option>)}
            </select>
            <select aria-label="일" style={select} value={Math.min(day, maxDay)} onChange={(e) => setDay(+e.target.value)}>
              {range(maxDay).map((d) => <option key={d} value={d}>{d}일</option>)}
            </select>
          </div>
        </section>

        <section>
          <span style={label}>태어난 시간</span>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, opacity: unknownTime ? 0.4 : 1 }}>
            <select aria-label="시" style={select} disabled={unknownTime} value={hour} onChange={(e) => setHour(+e.target.value)}>
              {range(24, 0).map((h) => <option key={h} value={h}>{h}시</option>)}
            </select>
            <select aria-label="분" style={select} disabled={unknownTime} value={minute} onChange={(e) => setMinute(+e.target.value)}>
              {range(60, 0).map((m) => <option key={m} value={m}>{m}분</option>)}
            </select>
          </div>
          <label style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 10, fontWeight: 700 }}>
            <input type="checkbox" checked={unknownTime} onChange={(e) => setUnknownTime(e.target.checked)} style={{ width: 20, height: 20 }} />
            시간을 몰라요
          </label>
          <p style={{ margin: '8px 0 0', fontSize: 13, color: 'var(--text-soft)', lineHeight: 1.5 }}>
            시간을 모르면 여섯 글자로 계산해요. 태어난 시간은 서울 기준 진태양시(약 32분 보정)로 계산해요.
          </p>
        </section>

        <section>
          <span style={label}>성별</span>
          <Segmented value={gender} onChange={setGender}
            options={[{ value: 'f', label: '여자' }, { value: 'm', label: '남자' }]} />
          <p style={{ margin: '8px 0 0', fontSize: 13, color: 'var(--text-soft)', lineHeight: 1.5 }}>
            연애운 풀이와 캐릭터 모습에 쓰여요.
          </p>
        </section>

        {error && <p role="alert" style={{ margin: 0, color: '#c0392b', fontWeight: 700 }}>{error}</p>}

        <button type="button" className="btn" disabled={saving} onClick={submit}>{edit ? '저장하기' : '내 캐릭터 만나기'}</button>
      </div>
    </div>
  );
}
