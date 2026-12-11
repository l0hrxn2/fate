'use client';

/* eslint-disable @next/next/no-img-element */
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState, type CSSProperties } from 'react';
import { BottomNav, type NavKey } from '@/components/BottomNav';
import { LoginSheet } from '@/components/LoginSheet';
import { api, type FriendCard, type FriendLists } from '@/lib/api';
import { loginAvailable, useAccount } from '@/lib/auth';
import {
  REQUEST_MSG, RESPOND_MSG, cleanCode, clearInvite, friendCharacter, inviteLink, inviteText, peekInvite, saveInvite,
} from '@/lib/friends';
import { loadProfile, readProfile, takeFlag } from '@/lib/profile';
import { SERVER_ERROR } from '@/lib/store';

const soft: CSSProperties = { fontSize: 13, color: 'var(--text-soft)', fontWeight: 700 };

/** 친구 한 줄: 캐릭터 얼굴, 이름, 캐릭터 이름, 오른쪽 버튼들 */
function Row({ f, onClick, children }: { f: FriendCard; onClick?: () => void; children?: React.ReactNode }) {
  const c = friendCharacter(f);
  const body = (
    <>
      <span className="friend-face" style={{ background: c.type.color }}>
        <img src={c.image} alt="" />
      </span>
      <span style={{ flex: 1, minWidth: 0 }}>
        <b style={{ display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{f.name}</b>
        <span style={soft}>{c.label} · {c.title}</span>
      </span>
    </>
  );
  return onClick ? (
    <button type="button" className="friend-row" onClick={onClick}>{body}<span style={{ fontWeight: 900 }}>›</span></button>
  ) : (
    <div className="friend-row">{body}{children}</div>
  );
}

export default function FriendsPage() {
  const router = useRouter();
  const account = useAccount();
  const [color, setColor] = useState('#e7a84b');
  const [lists, setLists] = useState<FriendLists | null>(null);
  const [failed, setFailed] = useState(false);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [login, setLogin] = useState(false);
  const [toast, setToast] = useState('');

  const say = useCallback((text: string, ms = 1800) => {
    setToast(text);
    setTimeout(() => setToast((t) => (t === text ? '' : t)), ms);
  }, []);

  // 초대 링크(?code=)로 들어왔으면 기억해 두고, 캐릭터가 없으면 먼저 만들러 가요
  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get('code');
    if (q) saveInvite(q);
    const p = loadProfile();
    if (!p) {
      router.replace('/');
      return;
    }
    setColor(readProfile(p.input).type.color);
    setCode(peekInvite() ?? '');
    const msg = takeFlag('toast');
    if (msg) say(msg, 2200);
  }, [router, say]);

  const reload = useCallback(() => {
    api.myFriends().then((l) => { setLists(l); setFailed(false); }).catch(() => setFailed(true));
  }, []);
  useEffect(() => {
    if (account.session) reload();
  }, [account.session, reload]);

  const onNav = (key: NavKey) => {
    if (key === 'home') router.push('/home');
    else if (key === 'reading') router.push('/reading');
    else if (key === 'profile') router.push('/profile');
  };

  const send = async () => {
    const c = cleanCode(code);
    if (c.length !== 8) { say('코드 8자리를 넣어 주세요'); return; }
    setBusy(true);
    try {
      const r = await api.sendFriendRequest(c);
      say(REQUEST_MSG[r], 2200);
      if (r === 'sent' || r === 'accepted' || r === 'already') { setCode(''); clearInvite(); }
      reload();
    } catch {
      say(SERVER_ERROR);
    } finally {
      setBusy(false);
    }
  };
  const respond = async (f: FriendCard, accept: boolean) => {
    try {
      say(RESPOND_MSG[await api.respondFriendRequest(f.id, accept)]);
      reload();
    } catch {
      say(SERVER_ERROR);
    }
  };
  const cancel = async (f: FriendCard) => {
    try {
      await api.removeFriend(f.id);
      say('신청을 취소했어요');
      reload();
    } catch {
      say(SERVER_ERROR);
    }
  };
  const copy = async () => {
    if (!lists) return;
    try {
      await navigator.clipboard.writeText(lists.code);
      say('코드를 복사했어요');
    } catch {
      say(`내 코드: ${lists.code}`, 2600);
    }
  };
  const share = async () => {
    if (!lists) return;
    const url = inviteLink(lists.code);
    const text = inviteText(lists.code);
    if (navigator.share) {
      try { await navigator.share({ title: '여운', text, url }); } catch { /* 공유창을 닫았어요 */ }
      return;
    }
    try {
      await navigator.clipboard.writeText(`${text}\n${url}`);
      say('초대 링크를 복사했어요. 카톡에 붙여 넣어 보내 주세요', 2600);
    } catch {
      say(url, 3000);
    }
  };

  const header = (
    <header style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '18px 18px 6px' }}>
      <h1 style={{ margin: 0, fontSize: 22 }}>🤝 친구</h1>
      {lists && <span className="tag">{lists.friends.length}/{lists.max}</span>}
    </header>
  );

  let body: React.ReactNode;
  if (!loginAvailable()) {
    body = <div className="card" style={{ textAlign: 'center', lineHeight: 1.6 }}>미리보기에서는 친구 기능을 쓸 수 없어요.<br />사이트에서 로그인하면 친구를 사귈 수 있어요.</div>;
  } else if (!account.ready) {
    body = null;
  } else if (!account.session) {
    body = (
      <div className="card" style={{ textAlign: 'center', padding: 22, display: 'grid', gap: 12 }}>
        <div style={{ fontSize: 40 }}>🤝</div>
        <b style={{ fontSize: 17 }}>로그인하면 친구를 사귈 수 있어요</b>
        <p style={{ margin: 0, ...soft, lineHeight: 1.6 }}>
          친구 코드를 주고받아 친구가 되고,<br />서로의 방에 놀러 갈 수 있어요.
        </p>
        {code && <p style={{ margin: 0, fontWeight: 800 }}>🎟️ 초대 코드 {code} — 로그인하면 바로 신청할 수 있어요</p>}
        <button type="button" className="btn" onClick={() => setLogin(true)}>로그인</button>
      </div>
    );
  } else if (failed) {
    body = (
      <div className="card" style={{ textAlign: 'center', display: 'grid', gap: 12 }}>
        <span>친구 목록을 불러오지 못했어요</span>
        <button type="button" className="btn small" onClick={reload}>다시 불러오기</button>
      </div>
    );
  } else if (!lists) {
    body = <p style={{ textAlign: 'center', ...soft }}>불러오는 중이에요…</p>;
  } else {
    body = (
      <>
        {/* 내 친구 코드 */}
        <div className="card" style={{ padding: 16, display: 'grid', gap: 10 }}>
          <span style={soft}>내 친구 코드</span>
          <b className="friend-code">{lists.code}</b>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            <button type="button" className="btn small secondary" onClick={copy}>📋 복사</button>
            <button type="button" className="btn small" onClick={share}>💬 공유하기</button>
          </div>
        </div>

        {/* 코드로 신청 */}
        <form className="card" style={{ padding: 16, display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 10 }} onSubmit={(e) => { e.preventDefault(); send(); }}>
          <label htmlFor="friend-code" style={{ fontWeight: 900 }}>친구 코드로 신청하기</label>
          <div style={{ display: 'flex', gap: 8 }}>
            <input id="friend-code" className="friend-input" value={code} placeholder="8자리 코드" autoComplete="off" autoCapitalize="characters"
              onChange={(e) => setCode(cleanCode(e.target.value))} />
            <button type="submit" className="btn small" style={{ width: 'auto', padding: '0 18px' }} disabled={busy}>신청</button>
          </div>
        </form>

        {/* 받은 신청 */}
        {lists.incoming.length > 0 && (
          <section className="friend-section">
            <h2>받은 신청 {lists.incoming.length}</h2>
            {lists.incoming.map((f) => (
              <Row key={f.id} f={f}>
                <button type="button" className="decor-done" onClick={() => respond(f, true)}>수락</button>
                <button type="button" className="decor-done" style={{ background: 'var(--surface)', color: 'var(--text)' }} onClick={() => respond(f, false)}>거절</button>
              </Row>
            ))}
          </section>
        )}

        {/* 친구 목록 */}
        <section className="friend-section">
          <h2>내 친구 {lists.friends.length}</h2>
          {lists.friends.length === 0 ? (
            <div className="card" style={{ textAlign: 'center', ...soft, lineHeight: 1.6 }}>아직 친구가 없어요.<br />내 코드를 공유해서 친구를 초대해 보세요!</div>
          ) : (
            lists.friends.map((f) => <Row key={f.id} f={f} onClick={() => router.push(`/friend?id=${f.id}`)} />)
          )}
        </section>

        {/* 보낸 신청 */}
        {lists.outgoing.length > 0 && (
          <section className="friend-section">
            <h2>보낸 신청 {lists.outgoing.length}</h2>
            {lists.outgoing.map((f) => (
              <Row key={f.id} f={f}>
                <button type="button" className="decor-done" style={{ background: 'var(--surface)', color: 'var(--text)' }} onClick={() => cancel(f)}>취소</button>
              </Row>
            ))}
          </section>
        )}
      </>
    );
  }

  return (
    <div style={{ '--accent': color, minHeight: '100dvh', paddingBottom: 96 } as CSSProperties}>
      {header}
      <main style={{ padding: '8px 14px 0', display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 14 }}>{body}</main>
      <BottomNav active="friends" onSelect={onNav} />
      {toast && <div className="toast">{toast}</div>}
      {login && <LoginSheet onClose={() => setLogin(false)} />}
    </div>
  );
}
