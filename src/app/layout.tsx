import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: '오행 캐릭터 | 내 사주 속 캐릭터 찾기',
  description: '생년월일로 내 사주의 천간 캐릭터와 음양 유형을 찾아보세요.',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#fff8ee',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <body>
        <main className="app">{children}</main>
      </body>
    </html>
  );
}
