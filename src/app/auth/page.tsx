'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { afterLogin } from '@/lib/auth';
import { db } from '@/lib/api';
import { setFlag } from '@/lib/profile';

/** 카카오·구글에서 로그인하고 돌아오는 곳 */
export default function AuthPage() {
  const router = useRouter();
  const [error, setError] = useState('');
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const q = new URLSearchParams(window.location.search);
    if (q.get('error')) {
      setError(q.get('error_description') || '로그인을 취소했거나 실패했어요.');
      return;
    }
    (async () => {
      const c = db();
      if (!c) throw new Error('서버가 연결되지 않았어요');
      // 돌아온 주소의 code 를 로그인 정보로 바꿀 때까지 기다려요
      const { data } = await c.auth.getSession();
      if (!data.session) throw new Error('로그인 정보를 받지 못했어요');
      const next = await afterLogin();
      if (next !== '/input') setFlag('toast', '로그인했어요');
      router.replace(next);
    })().catch((e: Error) => setError(e.message));
  }, [router]);

  return (
    <div style={{ minHeight: '100dvh', display: 'grid', placeItems: 'center', padding: 24, textAlign: 'center' }}>
      {error ? (
        <div className="card" style={{ padding: 20, maxWidth: 320 }}>
          <p style={{ margin: '0 0 6px', fontWeight: 800 }}>로그인하지 못했어요</p>
          <p style={{ margin: '0 0 16px', color: 'var(--text-soft)', fontSize: 14, lineHeight: 1.5 }}>{error}</p>
          <Link href="/" className="btn small">처음으로</Link>
        </div>
      ) : (
        <p style={{ fontWeight: 800, color: 'var(--text-soft)' }}>로그인하는 중이에요…</p>
      )}
    </div>
  );
}
