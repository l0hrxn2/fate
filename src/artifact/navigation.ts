// 아티팩트 빌드에서 next/navigation 대신 쓰는 부품
import { toHash } from './link';

const router = {
  push: (href: string) => { location.hash = toHash(href); },
  replace: (href: string) => { location.replace(toHash(href)); },
  back: () => history.back(),
};

export const useRouter = () => router;
