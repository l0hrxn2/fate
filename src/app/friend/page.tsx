'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState, type CSSProperties } from 'react';
import { Room } from '@/components/Room';
import { BottomNav, type NavKey } from '@/components/BottomNav';
import { api, db, type FriendView } from '@/lib/api';
import { ELEMENT_LABEL } from '@/lib/decor';
import { CHARM_COINS, daysSince, friendCharacter } from '@/lib/friends';
import { josa } from '@/lib/josa';
import { ELEMENTS, pillarName } from '@/lib/saju';
import { SERVER_ERROR } from '@/lib/store';

const soft: CSSProperties = { fontSize: 13, color: 'var(--text-soft)', fontWeight: 700 };

/** 친구 방 놀러가기 (?id=친구) */
export default function FriendPage() {
  const router = useRouter();
  const [f, setF] = useState<FriendView | null>(null);
  const [state, setState] = useState<'loading' | 'ok' | 'gone' | 'error'>('loading');
  const [leaving, setLeaving] = useState(false);
  const [charming, setCharming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState('');

  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get('id');
    if (!id || !db()) { router.replace('/friends'); return; }
    api.friendView(id)
      .then((v) => { setF(v); setState(v ? 'ok' : 'gone'); })
      .catch(() => setState('error'));
  }, [router]);

  const say = (text: string, ms = 1800) => {
    setToast(text);
    setTimeout(() => setToast((t) => (t === text ? '' : t)), ms);
  };
  const onNav = (key: NavKey) => {
    if (key === 'home') router.push('/home');
    else if (key === 'reading') router.push('/reading');
    else if (key === 'friends') router.push('/friends');
    else router.push('/profile');
  };
  const remove = async () => {
    if (!f) return;
    try {
      await api.removeFriend(f.id);
    } catch {
      say(SERVER_ERROR);
      return;
    }
    router.replace('/friends');
  };

  // 행운 부적 붙여 주기: 친구에게 코인 2개가 생겨요 (내 코인은 그대로, 같은 친구에게 하루 한 번)
  const sendCharm = async () => {
    if (!f || busy) return;
    setBusy(true);
    try {
      const r = await api.sendCharm(f.id);
      setCharming(false);
      if (r.ok) {
        setF({ ...f, charmed_today: true });
        say(`🧧 ${f.name}님 방에 행운 부적을 붙여 줬어요`, 2200);
      } else if (r.reason === 'done') {
        setF({ ...f, charmed_today: true });
      } else {
        setState('gone');
      }
    } catch {
      say(SERVER_ERROR);
    } finally {
      setBusy(false);
    }
  };

  const back = (
    <button type="button" className="tag" style={{ cursor: 'pointer' }} onClick={() => router.push('/friends')} aria-label="친구 목록으로">← 친구</button>
  );

  if (state !== 'ok' || !f) {
    return (
      <div style={{ minHeight: '100dvh', paddingBottom: 96 }}>
        <header style={{ padding: '18px 18px 6px' }}>{back}</header>
        {state !== 'loading' && (
          <div className="card" style={{ margin: '20px 14px', textAlign: 'center', lineHeight: 1.6 }}>
            {state === 'gone' ? '친구가 아니라서 방에 들어갈 수 없어요.' : '방을 불러오지 못했어요. 잠시 후 다시 해 주세요.'}
          </div>
        )}
        <BottomNav active="friends" onSelect={onNav} />
      </div>
    );
  }

  const c = friendCharacter(f);
  // 족자: 친구의 날 기둥만 알 수 있어요 (나머지 기둥은 빈칸)
  const scroll = ['　　', pillarName({ stem: f.day_stem, branch: f.day_branch }), '　　', '　　'];
  const b = f.birth;
  const info: [string, string][] = [
    ['캐릭터', `${c.label} · ${c.title}`],
    ['함께한 지', `${daysSince(f.started_at)}일`],
    ['친구 된 지', `${daysSince(f.since)}일`],
    ...(b ? [['생년월일', `${b.calendar === 'lunar' ? '음력 ' : ''}${b.year}년 ${b.month}월 ${b.day}일${b.calendar === 'lunar' && b.leap_month ? '(윤달)' : ''}`] as [string, string]] : []),
  ];

  return (
    <div style={{ '--accent': c.type.color, minHeight: '100dvh', display: 'flex', flexDirection: 'column', gap: 14, paddingBottom: 96 } as CSSProperties}>
      <header style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '18px 18px 0' }}>
        {back}
        <h1 style={{ margin: 0, fontSize: 20, fontWeight: 900, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {josa(f.name, '이네', '네')} 방
        </h1>
      </header>

      <div style={{ position: 'relative' }}>
        <Room mood={f.mood} color={c.type.color} sitSrc={c.sit} alt={`${f.name}의 ${c.type.hanja} 캐릭터`} decor={f.room} scroll={scroll} />
        {/* 행운 부적: 홈의 꾸미기 버튼과 같은 자리·크기. 오늘 붙였으면 사라져요 */}
        {!f.charmed_today && (
          <button type="button" className="room-pill" onClick={() => setCharming(true)} aria-label={`${f.name}님 방에 행운 부적 붙여 주기`}>
            🧧 부적
          </button>
        )}
      </div>

      <section style={{ padding: '0 14px', display: 'grid', gap: 12 }}>
        <div className="card" style={{ padding: 16 }}>
          <dl className="profile-info">
            {info.map(([k, v]) => (
              <div key={k}><dt>{k}</dt><dd>{v}</dd></div>
            ))}
          </dl>
          <div style={{ marginTop: 12 }}>
            <div style={{ ...soft, marginBottom: 6 }}>타고난 기운</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 6, textAlign: 'center' }}>
              {ELEMENTS.map((e) => (
                <div key={e} style={{ background: '#faf4ec', borderRadius: 12, padding: '6px 0' }}>
                  <div style={{ fontSize: 18 }}>{ELEMENT_LABEL[e].icon}</div>
                  <div style={{ fontSize: 12, fontWeight: 800 }}>{ELEMENT_LABEL[e].name} {f.elements[e]}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <button type="button" className="btn" onClick={() => router.push(`/compat?id=${f.id}`)}>💞 연인 궁합 보기</button>
        <button type="button" className="profile-leave" style={{ textAlign: 'center' }} onClick={() => setLeaving(true)}>친구 끊기</button>
      </section>

      <BottomNav active="friends" onSelect={onNav} />
      {toast && <div className="toast">{toast}</div>}
      {charming && (
        <div className="modal-backdrop" onClick={() => setCharming(false)}>
          <div className="card modal" role="dialog" aria-label="행운 부적 붙여 주기" onClick={(e) => e.stopPropagation()}>
            <div style={{ fontSize: 36 }}>🧧</div>
            <h2 style={{ margin: '6px 0 6px', fontSize: 19 }}>{f.name}님 방에 행운 부적을 붙여 줄까요?</h2>
            <p className="modal-text">{f.name}님에게 🪙{CHARM_COINS}가 생겨요.</p>
            <div className="modal-actions">
              <button type="button" className="btn small secondary" onClick={() => setCharming(false)}>다음에</button>
              <button type="button" className="btn small" disabled={busy} onClick={sendCharm}>붙여 주기</button>
            </div>
          </div>
        </div>
      )}
      {leaving && (
        <div className="modal-backdrop" onClick={() => setLeaving(false)}>
          <div className="card modal" role="dialog" aria-label="친구 끊기" onClick={(e) => e.stopPropagation()}>
            <h2 style={{ margin: '0 0 6px', fontSize: 19 }}>{josa(f.name, '과', '와')} 친구를 끊을까요?</h2>
            <p className="modal-text">서로의 방에 더 이상 놀러 갈 수 없어요. 상대에게 따로 알림은 가지 않아요.</p>
            <div style={{ display: 'grid', gap: 8 }}>
              <button type="button" className="btn" style={{ background: '#c0392b' }} onClick={remove}>끊기</button>
              <button type="button" className="btn secondary" onClick={() => setLeaving(false)}>그만두기</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
