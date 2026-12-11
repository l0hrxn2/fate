'use client';

/** 로그인 중인데 서버에서 기록을 불러오지 못했을 때 */
export function LoadError() {
  return (
    <div style={{ minHeight: '100dvh', display: 'grid', placeItems: 'center', padding: 24, textAlign: 'center' }}>
      <div className="card" style={{ padding: 20, maxWidth: 320 }}>
        <p style={{ margin: '0 0 6px', fontWeight: 800 }}>기록을 불러오지 못했어요</p>
        <p style={{ margin: '0 0 16px', color: 'var(--text-soft)', fontSize: 14, lineHeight: 1.5 }}>인터넷 연결을 확인하고 다시 해 주세요.</p>
        <button type="button" className="btn small" onClick={() => window.location.reload()}>다시 불러오기</button>
      </div>
    </div>
  );
}
