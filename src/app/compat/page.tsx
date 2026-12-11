'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState, type CSSProperties } from 'react';
import { BottomNav, type NavKey } from '@/components/BottomNav';
import { api, db, type FriendView } from '@/lib/api';
import { COMPAT_PRICE, SECTION_TITLES, compatKey, type CompatReading } from '@/lib/compat';
import { friendCharacter } from '@/lib/friends';
import { josa } from '@/lib/josa';
import { SERVER_ERROR, fromServer, loadState } from '@/lib/store';

const para: CSSProperties = { margin: 0, lineHeight: 1.8, color: '#5a4a44', fontSize: 15 };
const BAND_LABEL = { top: '아주 잘 맞아요', good: '잘 맞아요', mid: '맞춰 가는 사이', low: '노력이 필요해요', hard: '천천히 알아 가요' };

// 잠겨 있을 때 흐리게 보여 줄 가짜 글 (실제 풀이가 아니에요)
const BLUR_TEXT =
  '두 사람은 서로에게 눈길이 가기 쉬운 사주예요. 배우자 자리가 서로 이어져 있어 함께 있을 때 마음이 편안해지고, 중심 기운이 만나는 모습도 남달라요. 다만 생활 리듬에서 맞춰 갈 부분이 있어요.';

/** 연인 궁합 (?id=친구) */
export default function CompatPage() {
  const router = useRouter();
  const [id, setId] = useState('');
  const [friend, setFriend] = useState<FriendView | null>(null);
  const [gems, setGems] = useState(0);
  const [reading, setReading] = useState<CompatReading | null>(null);
  const [state, setState] = useState<'loading' | 'locked' | 'ok' | 'gone' | 'error'>('loading');
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState('');

  useEffect(() => {
    const fid = new URLSearchParams(window.location.search).get('id');
    if (!fid || !db()) { router.replace('/friends'); return; }
    setId(fid);
    (async () => {
      const [v, st] = await Promise.all([api.friendView(fid), loadState()]);
      if (!v || !st.server) { setState('gone'); return; }
      setFriend(v);
      setGems(st.wallet.gems);
      if (!(st.wallet.unlocked ?? []).includes(compatKey(fid))) { setState('locked'); return; }
      const r = await api.compat(fid, false);
      if (r.status === 'ok') { setReading(r.reading); setState('ok'); }
      else setState(r.status === 'gone' ? 'gone' : 'locked');
    })().catch(() => setState('error'));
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
  const buy = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const r = await api.compat(id, true);
      if (r.status === 'ok') {
        setGems(fromServer(r.wallet).gems);
        setReading(r.reading);
        setState('ok');
        setAsking(false);
        say('💞 궁합을 열었어요');
        window.scrollTo({ top: 0 });
      } else if (r.status === 'short') {
        setGems(COMPAT_PRICE - r.short);
      } else if (r.status === 'gone') {
        setAsking(false);
        setState('gone');
      }
    } catch {
      say(SERVER_ERROR);
    } finally {
      setBusy(false);
    }
  };

  const back = (
    <button type="button" className="tag" style={{ cursor: 'pointer' }} onClick={() => router.push(id ? `/friend?id=${id}` : '/friends')} aria-label="친구 방으로">← 방</button>
  );
  const name = friend?.name ?? '';
  const color = friend ? friendCharacter(friend).type.color : '#d36b6b';
  const notice = friend && (
    <p style={{ margin: 0, fontSize: 13, color: 'var(--text-soft)', fontWeight: 700, textAlign: 'center' }}>
      🔒 {name}님은 내가 궁합을 본 사실을 알 수 없어요.
    </p>
  );

  if (state === 'loading' || state === 'gone' || state === 'error' || !friend) {
    return (
      <div style={{ minHeight: '100dvh', paddingBottom: 96 }}>
        <header style={{ padding: '18px 18px 6px' }}>{back}</header>
        {state !== 'loading' && (
          <div className="card" style={{ margin: '20px 14px', textAlign: 'center', lineHeight: 1.6 }}>
            {state === 'gone' ? '친구인 사람과만 궁합을 볼 수 있어요.' : '궁합을 불러오지 못했어요. 잠시 후 다시 해 주세요.'}
          </div>
        )}
        <BottomNav active="friends" onSelect={onNav} />
      </div>
    );
  }

  const short = COMPAT_PRICE - gems;

  return (
    <div style={{ '--accent': color, minHeight: '100dvh', display: 'flex', flexDirection: 'column', gap: 14, paddingBottom: 96 } as CSSProperties}>
      <header style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '18px 18px 0' }}>
        {back}
        <h1 style={{ margin: 0, fontSize: 20, fontWeight: 900, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          💞 {josa(`${name}님`, '과', '와')}의 연인 궁합
        </h1>
      </header>

      <main style={{ padding: '0 14px', display: 'grid', gap: 12, gridTemplateColumns: 'minmax(0, 1fr)' }}>
        {state === 'locked' && (
          <>
            <div className="card" style={{ padding: 18 }}>
              <p style={{ ...para, marginBottom: 12 }}>
                두 사람의 생년월일과 태어난 시각으로 사주 궁합을 자세히 풀어 드려요.{' '}
                {name}님의 생년월일은 나에게 보이지 않고, 계산에만 쓰여요.
              </p>
              <div style={{ fontSize: 13, fontWeight: 800, color: 'var(--text-soft)', marginBottom: 6 }}>이런 내용을 볼 수 있어요</div>
              <ol style={{ margin: 0, paddingLeft: 20, lineHeight: 1.9, fontWeight: 700 }}>
                <li>궁합 점수와 여섯 가지 항목 별점</li>
                {SECTION_TITLES.map((t) => <li key={t}>{t}</li>)}
              </ol>
            </div>
            <div className="card" style={{ padding: 18, position: 'relative', overflow: 'hidden' }}>
              <p aria-hidden style={{ ...para, filter: 'blur(5px)', userSelect: 'none' }}>{BLUR_TEXT}</p>
              <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center' }}>
                <span className="tag" style={{ background: '#fff' }}>🔒 잠겨 있어요</span>
              </div>
            </div>
            {notice}
            <button type="button" className="btn" onClick={() => setAsking(true)}>💎{COMPAT_PRICE}로 궁합 보기</button>
          </>
        )}

        {state === 'ok' && reading && (
          <>
            <div className="card" style={{ padding: 18, textAlign: 'center' }}>
              <div style={{
                width: 112, height: 112, margin: '0 auto 10px', borderRadius: '50%', display: 'grid', placeItems: 'center',
                background: `conic-gradient(var(--accent) ${reading.score * 3.6}deg, #f1e6dc 0deg)`,
              }}>
                <div style={{ width: 92, height: 92, borderRadius: '50%', background: '#fff', display: 'grid', placeItems: 'center' }}>
                  <div><b style={{ fontSize: 30 }}>{reading.score}</b><span style={{ fontSize: 13, fontWeight: 800 }}>점</span></div>
                </div>
              </div>
              <div className="tag" style={{ marginBottom: 8 }}>{BAND_LABEL[reading.band]}</div>
              <h2 style={{ margin: '0 0 14px', fontSize: 18, lineHeight: 1.5, wordBreak: 'keep-all' }}>{reading.title}</h2>
              <div style={{ display: 'grid', gap: 6, textAlign: 'left' }}>
                {reading.rows.map((r) => (
                  <div key={r.label} style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) auto', gap: 8, alignItems: 'center', background: '#faf4ec', borderRadius: 12, padding: '8px 12px' }}>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 800, fontSize: 14 }}>{r.label}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-soft)', fontWeight: 700 }}>{r.note}</div>
                    </div>
                    <div aria-label={`별 ${r.stars}개`} style={{ color: 'var(--accent)', letterSpacing: 1, whiteSpace: 'nowrap' }}>
                      {'★'.repeat(r.stars)}<span style={{ color: '#e5d8cc' }}>{'★'.repeat(5 - r.stars)}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            {reading.sections.map((s) => (
              <div key={s.id} className="card" style={{ padding: 18 }}>
                <h3 style={{ margin: '0 0 10px', fontSize: 16 }}>{s.title}</h3>
                <div style={{ display: 'grid', gap: 10 }}>
                  {s.paras.map((p, i) => <p key={i} style={para}>{p}</p>)}
                </div>
              </div>
            ))}
            {notice}
          </>
        )}
      </main>

      <BottomNav active="friends" onSelect={onNav} />
      {toast && <div className="toast">{toast}</div>}
      {asking && (
        <div className="modal-backdrop" onClick={() => setAsking(false)}>
          <div className="modal card" role="alertdialog" aria-label="궁합 보기" onClick={(e) => e.stopPropagation()}>
            <div style={{ fontSize: 36 }}>💞</div>
            <h3 style={{ margin: '6px 0 4px', fontSize: 18 }}>{josa(`${name}님`, '과', '와')}의 연인 궁합</h3>
            {short <= 0 ? (
              <>
                <p className="modal-text">💎{COMPAT_PRICE}로 볼까요?<br /><span style={{ color: 'var(--text-soft)' }}>보고 나면 💎{gems - COMPAT_PRICE} 남아요. 한 번 열면 언제든 다시 볼 수 있어요.</span></p>
                <div className="modal-actions">
                  <button type="button" className="btn small secondary" onClick={() => setAsking(false)}>취소</button>
                  <button type="button" className="btn small" disabled={busy} onClick={buy}>볼게요</button>
                </div>
              </>
            ) : (
              <>
                <p className="modal-text">보석이 <b>{short}개</b> 부족해요.</p>
                <div className="modal-actions">
                  <button type="button" className="btn small secondary" onClick={() => setAsking(false)}>닫기</button>
                  <button type="button" className="btn small" onClick={() => { setAsking(false); say('결제는 준비 중이에요'); }}>보석 충전</button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
