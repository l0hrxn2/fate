'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Room } from '@/components/Room';
import { BottomNav, type NavKey } from '@/components/BottomNav';
import { ELEMENT_LABEL, ITEMS, isCharged, lackingElement, loadDecor, sajuScroll, type DecorState } from '@/lib/decor';
import { birthLabel, daysTogether, loadProfile, readProfile, setFlag, takeFlag, type Profile, type Reading } from '@/lib/profile';
import { LoginSheet } from '@/components/LoginSheet';
import { PROVIDER_LABEL, loginAvailable, signOut, useAccount } from '@/lib/auth';
import { isOwned, kstDay, loadWallet, newWallet, type Wallet } from '@/lib/wallet';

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

  useEffect(() => {
    const p = loadProfile();
    if (!p) { router.replace('/'); return; }
    setProfile(p);
    setReading(readProfile(p.input));
    setDecor(loadDecor());
    setWallet(loadWallet() ?? newWallet());
    // 정보 변경을 저장하고 돌아왔으면 안내
    const msg = takeFlag('toast');
    if (msg) {
      setToast(msg);
      setTimeout(() => setToast(''), 1800);
    }
  }, [router]);

  if (!profile || !reading || !decor || !wallet) return null;
  const { saju, type } = reading;
  const lacking = lackingElement(saju);
  const lack = ELEMENT_LABEL[lacking];
  const all = Object.values(ITEMS).flat();
  const owned = all.filter((i) => isOwned(wallet, i)).length;

  const soon = (label: string) => {
    setToast(`${label}는 준비 중이에요`);
    setTimeout(() => setToast(''), 1800);
  };
  const onNav = (key: NavKey) => {
    if (key === 'home') router.push('/home');
    else if (key === 'dress') { setFlag('openDecor'); router.push('/home'); }
    else if (key === 'friends') soon('친구');
  };
  const editInfo = () => { setFlag('edit'); router.push('/input'); };
  const openSaju = () => { setFlag('from', 'profile'); router.push('/result'); };
  const logout = async () => {
    await signOut();
    setToast('로그아웃했어요. 이 기기에서는 계속 쓸 수 있어요');
    setTimeout(() => setToast(''), 2200);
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
    </div>
  );
}
