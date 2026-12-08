// 입력한 생년월일을 기기(localStorage)에 저장해요. 로그인은 다음 단계에서 붙여요.
import { computeSaju, type BirthInput, type SajuResult } from './saju';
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
