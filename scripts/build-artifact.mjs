// 사이트를 아티팩트(한 페이지 + 캐릭터 이미지)로 묶어요. 결과: dist-artifact/
import { build } from 'esbuild';
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const out = path.join(root, 'dist-artifact');
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

await build({
  entryPoints: [path.join(root, 'src/artifact/main.tsx')],
  bundle: true,
  minify: true,
  format: 'iife',
  target: 'es2019',
  jsx: 'automatic',
  outdir: path.join(out, 'tmp'),
  alias: {
    'next/link': path.join(root, 'src/artifact/link.tsx'),
    'next/navigation': path.join(root, 'src/artifact/navigation.ts'),
  },
  // 미리보기에는 서버를 연결하지 않아요 (로그인 버튼도 숨겨져요)
  define: {
    'process.env.NODE_ENV': '"production"',
    'process.env.NEXT_PUBLIC_SUPABASE_URL': 'undefined',
    'process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY': 'undefined',
  },
  logLevel: 'warning',
});

const js = readFileSync(path.join(out, 'tmp/main.js'), 'utf8').replace(/<\/script/gi, '<\\/script');
const css = readFileSync(path.join(out, 'tmp/main.css'), 'utf8');
rmSync(path.join(out, 'tmp'), { recursive: true });

const html = `<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>오행 캐릭터</title>
<meta name="claude:search" content="생년월일과 태어난 시간을 입력하면 사주팔자를 계산해서 열 가지 천간 캐릭터 중 하나와 음양 유형을 알려 주는 사주 캐릭터 사이트예요. 결과 화면에서 낮·밤·노을 하늘과 사주팔자 표, 오행 분포를 보고, 홈에서는 캐릭터의 방과 오늘의 기운을 확인해요. 둥근 캐주얼 게임 그림체의 귀여운 캐릭터가 나오는 운세 앱 형태예요.">
<style>:root{color-scheme:light}${css}</style>
</head>
<body>
<div id="root"></div>
<script>${js}</script>
</body>
</html>`;
writeFileSync(path.join(out, 'index.html'), html);
cpSync(path.join(root, 'public/characters'), path.join(out, 'characters'), { recursive: true });
cpSync(path.join(root, 'public/backgrounds'), path.join(out, 'backgrounds'), { recursive: true });
console.log('dist-artifact/index.html', (html.length / 1024).toFixed(0), 'KB');
