'use client';

import { useRouter } from 'next/navigation';

/** 개인정보 처리방침 (초안: 서비스를 정식으로 열기 전에 꼭 다시 확인해 주세요) */
const SECTIONS: [string, string[]][] = [
  ['1. 모으는 정보', [
    '로그인할 때: 카카오·구글이 보내 주는 계정 번호와 이메일(제공하는 경우)',
    '직접 입력하는 정보: 이름(별명), 성별, 생년월일, 태어난 시각(선택), 양력·음력 여부',
    '이용 기록: 출석한 날, 코인·보석, 산 아이템, 방 꾸미기, 친구 관계, 열어 본 운세·궁합, 주고받은 행운 부적(코인 선물)',
  ]],
  ['2. 쓰는 곳', [
    '사주 계산과 캐릭터·오늘의 운세 보여 주기',
    '로그인과 다른 기기에서 내 기록 이어 보기',
    '친구 기능: 친구에게는 이름, 캐릭터, 궁합용 기운, 꾸민 방만 보여요',
    '생년월일은 기본으로 비공개이고, 직접 공개를 켜면 친구에게 날짜만 보여요. 태어난 시각은 누구에게도 보이지 않아요',
    '친구가 나와의 연인 궁합을 볼 때 내 생년월일과 태어난 시각이 계산에 쓰여요. 계산은 서버에서만 하고, 친구에게는 다 쓴 풀이 글만 보여요. 내 생년월일·시각 자체는 보이지 않아요',
  ]],
  ['3. 보관 기간', [
    '회원 탈퇴를 하면 바로 지워요',
    '로그인하지 않고 쓸 때는 정보가 이 기기(브라우저)에만 저장되고, 서버로 보내지 않아요',
  ]],
  ['4. 다른 곳에 주는 경우', [
    '정보를 다른 회사에 팔거나 넘기지 않아요',
    '서비스 운영을 위해 아래 회사의 서버를 써요: Supabase(데이터 저장, 서울 지역 서버), Vercel(웹사이트 전송)',
  ]],
  ['5. 만 14세 미만', [
    '만 14세 미만은 로그인(가입)할 수 없어요',
  ]],
  ['6. 내 권리', [
    '언제든 내 정보를 보고, 고치고, 탈퇴해서 지울 수 있어요',
  ]],
  ['7. 문의', [
    '문의처: (운영자 연락처를 적어 주세요)',
  ]],
];

export default function PrivacyPage() {
  const router = useRouter();
  return (
    <div style={{ padding: '32px 22px 48px' }}>
      <button type="button" onClick={() => router.back()} style={{ border: 0, background: 'none', fontSize: 15, fontWeight: 700, color: 'var(--text-soft)', padding: 0, cursor: 'pointer' }}>
        ← 뒤로
      </button>
      <h1 style={{ fontSize: 24, fontWeight: 900, margin: '18px 0 6px' }}>개인정보 처리방침</h1>
      <p style={{ margin: '0 0 20px', color: 'var(--text-soft)', fontSize: 14 }}>여운은 아래처럼 개인정보를 다뤄요.</p>
      <div style={{ display: 'grid', gap: 18 }}>
        {SECTIONS.map(([title, lines]) => (
          <section key={title}>
            <h2 style={{ margin: '0 0 6px', fontSize: 16 }}>{title}</h2>
            <ul style={{ margin: 0, paddingLeft: 20, lineHeight: 1.7, fontSize: 15 }}>
              {lines.map((l) => <li key={l}>{l}</li>)}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
