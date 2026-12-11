'use client';

/* eslint-disable @next/next/no-img-element */
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Sky } from '@/components/Sky';
import { loadProfile } from '@/lib/profile';
import { LoginSheet } from '@/components/LoginSheet';
import { loginAvailable as hasLoginServer, useAccount } from '@/lib/auth';
import { peekInvite } from '@/lib/friends';

const PARADE = ['gap-m', 'byeong-f', 'gye-m', 'sin-f', 'mu-m'];

export default function Landing() {
  const [hasProfile, setHasProfile] = useState(false);
  const [login, setLogin] = useState(false);
  const account = useAccount();
  const [invited, setInvited] = useState(false);
  useEffect(() => {
    setHasProfile(loadProfile() !== null);
    setInvited(peekInvite() !== null);
  }, []);

  return (
    <div style={{ position: 'relative', minHeight: '100dvh', display: 'flex', flexDirection: 'column' }}>
      <Sky mood="balanced" />
      <div style={{ position: 'relative', padding: '72px 24px 0', textAlign: 'center', color: '#fff' }}>
        <p style={{ margin: 0, fontWeight: 700, opacity: 0.9, letterSpacing: 2 }}>甲乙丙丁戊己庚辛壬癸</p>
        <h1 style={{ margin: '12px 0 8px', fontSize: 40, fontWeight: 900, textShadow: '0 3px 0 rgba(43,34,32,0.35)' }}>
          여운
        </h1>
        <p style={{ margin: '0 0 10px', fontSize: 14, fontWeight: 800, opacity: 0.9, letterSpacing: 1 }}>予運 · 나의 운</p>
        <p style={{ margin: 0, fontSize: 17, lineHeight: 1.6, textShadow: '0 2px 0 rgba(43,34,32,0.25)' }}>
          내 사주에 깃든 열 가지 기운 중
          <br />
          나를 닮은 캐릭터를 만나 보세요
        </p>
      </div>

      <div style={{ position: 'relative', flex: 1, display: 'flex', alignItems: 'flex-end', justifyContent: 'center', marginTop: 24 }}>
        {PARADE.map((name, i) => (
          <img
            key={name}
            src={`characters/${name}.png`}
            alt=""
            style={{
              width: i === 2 ? 200 : 140,
              marginLeft: i === 0 ? 0 : -70,
              marginBottom: i === 2 ? 150 : 170,
              zIndex: i === 2 ? 2 : 1,
              animation: `float ${3 + i * 0.4}s ease-in-out infinite`,
            }}
          />
        ))}
      </div>

      <div style={{ position: 'relative', padding: '0 24px 40px', display: 'grid', gap: 12 }}>
        {invited && !hasProfile && (
          <p className="landing-invite">🎟️ 친구 초대를 받았어요! 내 캐릭터를 만들면 친구가 될 수 있어요</p>
        )}
        <Link href="/input" className="btn">내 캐릭터 찾기</Link>
        {hasProfile && (
          <Link href="/home" className="btn secondary">내 캐릭터 보러 가기</Link>
        )}
        {/* 로그인 없이도 쓸 수 있어요. 다른 기기에서 쓰던 계정이 있으면 여기로 */}
        {account.ready && !account.session && hasLoginServer() && (
          <button type="button" className="landing-login" onClick={() => setLogin(true)}>
            이미 계정이 있어요 · <b>로그인</b>
          </button>
        )}
      </div>
      {login && <LoginSheet onClose={() => setLogin(false)} />}
    </div>
  );
}
