// 입력한 생년월일을 기기(localStorage)에 저장해요. 로그인은 다음 단계에서 붙여요.
import { computeSaju, elementRelation, stemElement, todayPillar, type BirthInput, type SajuResult } from './saju';
import { STEM_TYPES, type StemType } from './types';

const KEY = 'fate.profile.v1';

export interface Profile {
  input: BirthInput;
  /** 캐릭터를 처음 받은 날(ms) */
  startedAt: number;
}

let memory: Profile | null = null;

export function loadProfile(): Profile | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Profile) : memory;
  } catch {
    return memory;
  }
}

export function saveProfile(input: BirthInput): Profile {
  const prev = loadProfile();
  const profile: Profile = { input, startedAt: prev?.startedAt ?? Date.now() };
  try {
    window.localStorage.setItem(KEY, JSON.stringify(profile));
  } catch {
    /* 저장할 수 없는 환경이면 이번 방문에만 써요 */
    memory = profile;
  }
  return profile;
}

export function clearProfile() {
  memory = null;
  try {
    window.localStorage.removeItem(KEY);
  } catch {
    /* 무시 */
  }
}

export interface Reading {
  saju: SajuResult;
  type: StemType;
  title: string;
  image: string;
  gender: 'm' | 'f';
}

export function readProfile(input: BirthInput): Reading {
  const saju = computeSaju(input);
  const type = STEM_TYPES[saju.dayStem];
  return {
    saju,
    type,
    title: type.titles[saju.mood],
    image: `characters/${type.file}-${input.gender}.png`,
    gender: input.gender,
  };
}

export function daysTogether(profile: Profile, now = Date.now()) {
  const kst = (t: number) => Math.floor((t + 9 * 3600e3) / 86400e3);
  return kst(now) - kst(profile.startedAt) + 1;
}

const TODAY_MESSAGES = {
  same: {
    title: '같은 기운이 모이는 날',
    body: '오늘은 나와 같은 기운이 흐르는 날이에요. 마음 맞는 친구와 함께하면 힘이 두 배가 돼요.',
  },
  receives: {
    title: '도움을 받는 날',
    body: '오늘의 기운이 나를 채워 줘요. 배우고 받아들이기 좋은 날이니, 조언에 귀 기울여 보세요.',
  },
  gives: {
    title: '나를 표현하는 날',
    body: '내 기운이 밖으로 흘러나가는 날이에요. 생각을 말하고, 만들고, 보여 주기 좋아요.',
  },
  controls: {
    title: '결실을 거두는 날',
    body: '내가 오늘의 기운을 다스리는 날이에요. 미뤄 둔 일을 마무리하고 성과를 챙겨 보세요.',
  },
  controlled: {
    title: '차분히 다지는 날',
    body: '오늘의 기운이 나를 단련시켜요. 서두르지 말고 규칙과 약속을 차근차근 지켜 보세요.',
  },
} as const;

export function todayFortune(dayStem: number, now = new Date()) {
  const today = todayPillar(now);
  const relation = elementRelation(stemElement(dayStem), stemElement(today.stem));
  return { today, relation, ...TODAY_MESSAGES[relation] };
}
