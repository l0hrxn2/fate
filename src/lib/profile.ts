// 입력한 생년월일을 기기(localStorage)에 저장해요. 로그인은 다음 단계에서 붙여요.
import { computeSaju, type BirthInput, type SajuResult } from './saju';
import { STEM_TYPES, type StemType } from './types';

const KEY = 'fate.profile.v1';

export interface Profile {
  input: BirthInput;
  /** 사용자가 정한 이름 (예전 기록에는 없을 수 있어요) */
  name?: string;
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

export const NAME_MAX = 10;
/** 이름: 앞뒤 빈칸을 지우고 최대 10자 */
export const cleanName = (s: string) => [...s.trim()].slice(0, NAME_MAX).join('');

/** 저장: 함께한 날(startedAt)은 그대로 두고(서버에서 받은 날이 있으면 그걸로), 이름을 안 주면 원래 이름을 남겨요 */
export function saveProfile(input: BirthInput, name?: string, startedAt?: number): Profile {
  const prev = loadProfile();
  const kept = name === undefined ? prev?.name : cleanName(name);
  const started = startedAt && Number.isFinite(startedAt) ? startedAt : prev?.startedAt ?? Date.now();
  const profile: Profile = { input, startedAt: started, ...(kept ? { name: kept } : {}) };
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

/** 생년월일(시간 없이). 예: 1990년 6월 21일, 음력 1990년 5월 1일(윤달) */
export function birthLabel(i: BirthInput) {
  return `${i.calendar === 'lunar' ? '음력 ' : ''}${i.year}년 ${i.month}월 ${i.day}일${i.calendar === 'lunar' && i.leapMonth ? '(윤달)' : ''}`;
}

/* 화면 사이에 잠깐 넘기는 표시 (sessionStorage) */
const FLAG = 'fate.flag.';
export function setFlag(key: string, value = '1') {
  try { sessionStorage.setItem(FLAG + key, value); } catch { /* 무시 */ }
}
/** 읽고 바로 지워요 */
export function takeFlag(key: string): string | null {
  try {
    const v = sessionStorage.getItem(FLAG + key);
    sessionStorage.removeItem(FLAG + key);
    return v;
  } catch {
    return null;
  }
}
