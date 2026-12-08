// 아티팩트 빌드에서 next/link 대신 쓰는 부품: 경로를 #주소로 바꿔요.
import type { AnchorHTMLAttributes } from 'react';

export const toHash = (href: string) => (href === '/' ? '#start' : '#' + href.replace(/^\//, ''));

export default function Link({ href, ...rest }: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) {
  return <a href={toHash(href)} {...rest} />;
}
