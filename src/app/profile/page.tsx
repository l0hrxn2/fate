'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Room } from '@/components/Room';
import { BottomNav, type NavKey } from '@/components/BottomNav';
import { ELEMENT_LABEL, ITEMS, isCharged, lackingElement, sajuScroll, type DecorState } from '@/lib/decor';
import { birthLabel, daysTogether, loadProfile, readProfile, setFlag, takeFlag, type Profile, type Reading } from '@/lib/profile';
import { LoginSheet } from '@/components/LoginSheet';
import { PROVIDER_LABEL, loginAvailable, signOut, useAccount } from '@/lib/auth';
import { isOwned, kstDay, type Wallet } from '@/lib/wallet';
import { SERVER_ERROR, loadState } from '@/lib/store';
import { api } from '@/lib/api';
import { LoadError } from '@/components/LoadError';

/** 연속 출석: 어제나 오늘 출석했을 때만 이어지고 있어요 */
function liveStreak(w: Wallet, now = Date.now()) {
  return w.lastCheckIn === kstDay(now) || w.lastCheckIn === kstDay(now - 86400e3) ? w.streak : 0;
}

export default function ProfilePage() {
  const router = useRouter();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [reading, setReading] = useState<Reading | null>(null);
  const [decor, setDecor] = useState<DecorState | null>(null);
  const [wallet, setWallet] = useState<Wallet | null>(null);
  const [toast, setToast] = useState('');
  const [login, setLogin] = useState(false);
  const account = useAccount();
  const [server, setServer] = useState(false);
  const [birthPublic, setBirthPublic] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);

  // 로그인 중이면 서버에서, 아니면 이 기기에서 (로그아웃·탈퇴 뒤에도 다시 불러요)
  const reload = () =>
    loadState().then((st) => {
      setServer(st.server);
      setDecor(st.decor);
      setWallet(st.wallet);
      setBirthPublic(st.birthPublic);
    });

  useEffect(() => {
    const p = loadProfile();
    if (!p) { router.replace('/'); return; }
    setProfile(p);
    setReading(readProfile(p.input));
    reload().catch(() => setLoadFailed(true));
    // 정보 변경을 저장하고 돌아왔으면 안내
    const msg = takeFlag('toast');
    if (msg) {
      setToast(msg);
      setTimeout(() => setToast(''), 1800);
    }
  }, [router]);

  if (loadFailed) return <LoadError />;
  if (!profile || !reading || !decor || !wallet) return null;
  const { saju, type } = reading;
  const lacking = lackingElement(saju);
  const lack = ELEMENT_LABEL[lacking];
  const all = Object.values(ITEMS).flat();
  const owned = all.filter((i) => isOwned(wallet, i)).length;

  const say = (text: string, ms = 1800) => {
    setToast(text);
    setTimeout(() => setToast((t) => (t === text ? '' : t)), ms);
  };
  const onNav = (key: NavKey) => {
    if (key === 'home') router.push('/home');
    else if (key === 'friends') router.push('/friends');
    else if (key === 'reading') router.push('/reading');
  };
  const editInfo = () => { setFlag('edit'); router.push('/input'); };
  const openSaju = () => { setFlag('from', 'profile'); router.push('/result'); };
  const logout = async () => {
    await signOut();
    await reload().catch(() => setLoadFailed(true));
    say('로그아웃했어요. 이 기기에서는 계속 쓸 수 있어요', 2200);
  };
  const toggleBirth = () => {
    const v = !birthPublic;
    setBirthPublic(v);
    api.setBirthPublic(v)
      .then(() => say(v ? '친구에게 생년월일을 보여 줘요' : '생년월일을 숨겼어요'))
      .catch(() => { setBirthPublic(!v); say(SERVER_ERROR); });
  };
  const leave = async () => {
    try {
      await api.deleteAccount();
    } catch {
      say(SERVER_ERROR);
      return;
    }
    setLeaving(false);
    await signOut();
    await reload().catch(() => setLoadFailed(true));
    say('탈퇴했어요. 서버에 있던 기록을 모두 지웠어요', 2600);
  };

  const info: [string, string][] = [
    ['이름', profile.name ?? ''],
    ['생년월일', birthLabel(profile.input)],
    ['성별', profile.input.gender === 'f' ? '여자' : '남자'],
  ];
  const records: [string, string][] = [
    ['함께한 지', `${daysTogether(profile)}일`],
    ['연속 출석', `${liveStreak(wallet)}일`],
    ['모은 아이템', `${owned}/${all.length}`],
    ['기운 충전', `${lack.icon}${lack.name} ${isCharged(decor, lacking) ? '✅' : '아직'}`],
  ];

  return (
    <div style={{ '--accent': type.color, minHeight: '100dvh', display: 'flex', flexDirection: 'column', gap: 14, paddingBottom: 96 } as React.CSSProperties}>
      <header style={{ padding: '18px 18px 0' }}>
        <h1 style={{ margin: 0, fontSize: 22, fontWeight: 900 }}>프로필</h1>
      </header>

      {/* 내 방: 홈과 같은 모습 */}
      <Room mood={saju.mood} color={type.color} sitSrc={`characters/sit/${type.file}-${profile.input.gender}.webp`} alt={`${type.hanja} 캐릭터`}
        decor={decor} scroll={sajuScroll(saju)} />

      <section style={{ padding: '0 14px', display: 'grid', gap: 12 }}>
        {/* 내 정보 */}
        <div className="card" style={{ padding: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
            <h2 style={{ margin: 0, fontSize: 16 }}>내 정보</h2>
            <button type="button" className="decor-done" style={{ background: 'var(--surface)', color: 'var(--text)' }} onClick={editInfo}>정보 변경</button>
          </div>
          <dl className="profile-info">
            {info.map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v || <span style={{ color: 'var(--text-soft)' }}>이름을 정해 주세요</span>}</dd>
              </div>
            ))}
          </dl>
        </div>

        {/* 기록 */}
        <div className="profile-records">
          {records.map(([k, v]) => (
            <div key={k} className="profile-record">
              <span>{k}</span>
              <b>{v}</b>
            </div>
          ))}
        </div>

        <button type="button" className="btn" onClick={openSaju}>📜 내 사주 보기</button>

        {/* 계정: 로그인 없이도 쓸 수 있어요 */}
        {loginAvailable() && account.ready && (
          <div className="card profile-account">
            {account.session ? (
              <>
                <span>{account.provider ? `${PROVIDER_LABEL[account.provider]} 계정으로 로그인했어요` : '로그인했어요'}</span>
                <button type="button" className="decor-done" style={{ background: 'var(--surface)', color: 'var(--text)' }} onClick={logout}>로그아웃</button>
                {server && (
                  <>
                    {/* 생년월일 공개: 날짜만, 태어난 시각은 누구에게도 안 보여요 */}
                    <label className="profile-switch">
                      <span>
                        <b>친구에게 생년월일 보여 주기</b>
                        <br />
                        <small>날짜만 보여요. 태어난 시각은 안 보여요.<br />공개하지 않아도 친구는 나와의 궁합을 볼 수 있어요. 생년월일·시각은 계산에만 쓰이고 보이지 않아요</small>
                      </span>
                      <input type="checkbox" role="switch" checked={birthPublic} onChange={toggleBirth} />
                    </label>
                    <button type="button" className="profile-leave" onClick={() => setLeaving(true)}>회원 탈퇴</button>
                  </>
                )}
              </>
            ) : (
              <>
                <span>로그인하면 기록을 지키고<br />친구도 사귈 수 있어요</span>
                <button type="button" className="decor-done" onClick={() => setLogin(true)}>로그인</button>
              </>
            )}
          </div>
        )}
      </section>

      <BottomNav active="profile" onSelect={onNav} />
      {toast && <div className="toast">{toast}</div>}
      {login && <LoginSheet onClose={() => setLogin(false)} />}
      {leaving && (
        <div className="modal-backdrop" onClick={() => setLeaving(false)}>
          <div className="card modal" role="dialog" aria-label="회원 탈퇴" onClick={(e) => e.stopPropagation()}>
            <h2 style={{ margin: '0 0 6px', fontSize: 19 }}>정말 탈퇴할까요?</h2>
            <p className="modal-text">
              서버에 있는 내 정보, 코인·보석, 산 아이템, 쿠폰, 친구가 모두 지워지고 되돌릴 수 없어요.
              이 기기에 저장된 기록은 남아서 로그인 없이 계속 쓸 수 있어요.
            </p>
            <div style={{ display: 'grid', gap: 8 }}>
              <button type="button" className="btn" style={{ background: '#c0392b' }} onClick={leave}>탈퇴하기</button>
              <button type="button" className="btn secondary" onClick={() => setLeaving(false)}>그만두기</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
