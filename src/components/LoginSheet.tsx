'use client';

import Link from 'next/link';
import { useState } from 'react';
import { signIn, type Provider } from '@/lib/auth';

/** 로그인 창: 만 14세·개인정보 동의 후 카카오/구글 */
export function LoginSheet({ onClose }: { onClose: () => void }) {
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const go = async (p: Provider) => {
    setBusy(true);
    setError('');
    try {
      await signIn(p);
    } catch {
      setError('로그인 화면을 열지 못했어요. 잠시 후 다시 해 주세요.');
      setBusy(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="card modal login" role="dialog" aria-label="로그인" onClick={(e) => e.stopPropagation()}>
        <h2 style={{ margin: '0 0 6px', fontSize: 19 }}>로그인</h2>
        <p className="modal-text" style={{ marginBottom: 14 }}>
          로그인하면 다른 기기에서도 내 캐릭터를 만나고, 친구도 사귈 수 있어요.
        </p>

        <label className="login-agree">
          <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
          <span>
            만 14세 이상이고, <Link href="/privacy">개인정보 처리방침</Link>에 동의해요
          </span>
        </label>

        <div style={{ display: 'grid', gap: 10 }}>
          <button type="button" className="btn login-kakao" disabled={!agree || busy} onClick={() => go('kakao')}>
            카카오로 시작하기
          </button>
          <button type="button" className="btn login-google" disabled={!agree || busy} onClick={() => go('google')}>
            구글로 시작하기
          </button>
        </div>
        {error && <p role="alert" style={{ margin: '10px 0 0', color: '#c0392b', fontWeight: 700, fontSize: 14 }}>{error}</p>}
        <button type="button" className="login-close" onClick={onClose}>닫기</button>
      </div>
    </div>
  );
}
