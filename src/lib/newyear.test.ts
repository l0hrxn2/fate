import { describe, expect, it } from 'vitest';
import { Solar } from 'lunar-javascript';
import { computeSaju, pillarName, type BirthInput } from './saju';
import { computeDaeun, daeunInYear } from './daeun';
import { analyzeYear, branchRel, monthPillars, stemRel } from './newyear';
import { flowLength, monthList, overallFlow } from './newyear-overall';
import { fieldLength, fieldReadings } from './newyear-fields';
import { monthLength, monthlyReadings } from './newyear-monthly';

const person = (year: number, month: number, day: number, hour: number | null, gender: 'm' | 'f'): BirthInput => ({
  calendar: 'solar', year, month, day, hour, minute: hour === null ? null : 0, gender,
});

describe('글자 사이의 관계', () => {
  it('올해의 미(未)와 지지', () => {
    expect(branchRel(1, 7)).toBe('chung'); // 丑未
    expect(branchRel(6, 7)).toBe('hap'); // 午未
    expect(branchRel(11, 7)).toBe('samhap'); // 亥未
    expect(branchRel(3, 7)).toBe('samhap'); // 卯未
    expect(branchRel(10, 7)).toBe('hyeong'); // 戌未
    expect(branchRel(0, 7)).toBe('wonjin'); // 子未
    expect(branchRel(7, 7)).toBe('same'); // 未未
    expect(branchRel(2, 7)).toBe('none'); // 寅未
  });

  it('올해의 정(丁)과 천간', () => {
    expect(stemRel(8, 3)).toBe('hap'); // 壬丁
    expect(stemRel(9, 3)).toBe('chung'); // 癸丁
    expect(stemRel(0, 3)).toBe('none'); // 甲丁
  });
});

describe('대운', () => {
  it('글자와 시작 시점이 만세력 계산(lunar-javascript)과 맞아요', () => {
    for (let k = 0; k < 60; k++) {
      const g = k % 2 ? 'm' : 'f';
      const input = person(1955 + k, 1 + (k * 5) % 12, 1 + (k * 11) % 28, (k * 7) % 24, g);
      const d = computeDaeun(input, computeSaju(input));
      // lunar-javascript는 베이징 시각(한국보다 1시간 늦음)을 받아요.
      const t = new Date(Date.UTC(input.year, input.month - 1, input.day, input.hour! - 1, 0));
      const yun = Solar.fromYmdHms(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate(), t.getUTCHours(), 0, 0)
        .getLunar().getEightChar().getYun(g === 'm' ? 1 : 0);
      const theirs = yun.getDaYun().slice(1, 4).map((x: { getGanZhi(): string }) => x.getGanZhi());
      expect(d.steps.slice(0, 3).map((s) => pillarName(s.pillar))).toEqual(theirs);
      const ss = yun.getStartSolar();
      const gap = Math.abs(Date.UTC(ss.getYear(), ss.getMonth() - 1, ss.getDay()) - d.steps[0].t) / 86400e3;
      expect(gap).toBeLessThan(40);
    }
  });

  it('양년생 남자는 순행, 여자는 역행', () => {
    const m = person(1990, 8, 22, 18, 'm'); // 庚午년(양)
    const f = person(1990, 8, 22, 18, 'f');
    expect(computeDaeun(m, computeSaju(m)).forward).toBe(true);
    expect(computeDaeun(f, computeSaju(f)).forward).toBe(false);
  });

  it('그해의 대운과 바뀌는 해', () => {
    const input = person(1990, 8, 22, 18, 'm');
    const d = computeDaeun(input, computeSaju(input));
    const startYear = new Date(d.steps[2].t + 9 * 3600e3).getUTCFullYear();
    expect(daeunInYear(d, startYear).changesThisYear).toBe(true);
    expect(daeunInYear(d, startYear - 1).changesNextYear).toBe(true);
    expect(daeunInYear(d, startYear + 1).index).toBe(2);
  });
});

describe('2027 신년운세', () => {
  it('2027년은 정미년, 달마다 월주', () => {
    const a = analyzeYear(person(1990, 8, 22, 18, 'm'));
    expect(pillarName(a.pillar)).toBe('丁未');
    expect(monthPillars(2027).map(pillarName)).toEqual([
      '辛丑', '壬寅', '癸卯', '甲辰', '乙巳', '丙午', '丁未', '戊申', '己酉', '庚戌', '辛亥', '壬子',
    ]);
  });

  it('甲 일간에게 미(未)는 귀인', () => {
    const a = analyzeYear(person(1995, 3, 14, 9, 'f'));
    expect(a.saju.dayStem).toBe(0);
    expect(a.gwiin).toBe(true);
  });

  it('여러 사람의 전체 흐름: 7단락, 빈칸 없음, 약 3,000자', () => {
    const lengths: number[] = [];
    for (let k = 0; k < 120; k++) {
      const input = person(1955 + (k * 7) % 55, 1 + (k * 5) % 12, 1 + (k * 13) % 28, k % 4 === 0 ? null : (k * 3) % 24, k % 2 ? 'm' : 'f');
      const f = overallFlow(analyzeYear(input));
      expect(f.sections).toHaveLength(7);
      for (const s of f.sections) {
        expect(s.body.length).toBeGreaterThan(0);
        for (const p of s.body) {
          expect(p.length).toBeGreaterThan(20);
          expect(p).not.toMatch(/undefined|NaN|\$\{/);
          // 원리 설명(합·충 같은 말)은 쓰지 않아요
          expect(p).not.toMatch(/정임합|정계충|끌어당기는 사이|부딪히는 사이|손을 잡는 사이/);
        }
      }
      // 한 해의 흐름은 달 숫자 없이 계절로 말해요 (마지막 안내 문장만 빼고)
      const yearFlow = f.sections[3].body.join(' ').replace("'1월~12월 월별 상세'", '');
      expect(yearFlow).not.toMatch(/\d+월/);
      lengths.push(flowLength(f));
    }
    lengths.sort((a, b) => a - b);
    const median = lengths[Math.floor(lengths.length / 2)];
    expect(median).toBeGreaterThan(2500);
    expect(median).toBeLessThan(3500);
  });

  it('같은 사람은 늘 같은 글', () => {
    const input = person(1997, 3, 14, 9, 'f');
    expect(overallFlow(analyzeYear(input))).toEqual(overallFlow(analyzeYear(input)));
  });

  it('달 이름 잇기', () => {
    expect(monthList([1, 7])).toBe('1월과 7월');
    expect(monthList([3, 7, 11])).toBe('3월, 7월, 11월');
  });
});

describe('2027 분야별 운세', () => {
  it('여러 사람: 다섯 분야, 질문마다 답, 빈칸·달 숫자·원리 설명 없음, 별점이 고르게', () => {
    const stars: Record<string, number[]> = {};
    for (let k = 0; k < 150; k++) {
      const input = person(1955 + (k * 7) % 55, 1 + (k * 5) % 12, 1 + (k * 13) % 28, k % 4 === 0 ? null : (k * 3) % 24, k % 2 ? 'm' : 'f');
      const fs = fieldReadings(analyzeYear(input));
      expect(fs.map((f) => f.key)).toEqual(['love', 'work', 'study', 'money', 'health']);
      for (const f of fs) {
        (stars[f.key] ??= [0, 0, 0, 0, 0])[f.stars - 1]++;
        expect(f.keywords).toHaveLength(3);
        expect(f.qa.length).toBeGreaterThanOrEqual(5);
        for (const x of f.qa) {
          expect(x.a.length).toBeGreaterThan(30);
          expect(x.a).not.toMatch(/undefined|NaN|\$\{|\d+월|정임합|정계충|  /);
        }
        expect(fieldLength(f)).toBeGreaterThan(450);
      }
    }
    // 어느 분야도 한 별점에 절반 넘게 몰리지 않아요
    for (const k of Object.keys(stars)) expect(Math.max(...stars[k])).toBeLessThan(75);
  });

  it('같은 사람은 늘 같은 결과', () => {
    const p = person(1990, 5, 20, 10, 'f');
    expect(JSON.stringify(fieldReadings(analyzeYear(p)))).toBe(JSON.stringify(fieldReadings(analyzeYear(p))));
  });
});

describe('2027 월별 상세', () => {
  it('여러 사람: 12달, 빈칸·원리 설명 없음, 달마다 250자 안팎, 전체 흐름과 같은 최고·최저 달', () => {
    const marks = { good: 0, mid: 0, bad: 0 };
    for (let k = 0; k < 150; k++) {
      const input = person(1955 + (k * 7) % 55, 1 + (k * 5) % 12, 1 + (k * 13) % 28, k % 4 === 0 ? null : (k * 3) % 24, k % 2 ? 'm' : 'f');
      const a = analyzeYear(input);
      const rs = monthlyReadings(a);
      expect(rs.map((r) => r.month)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
      for (const r of rs) {
        marks[r.band]++;
        expect(['좋음', '보통', '조심']).toContain(r.mark);
        expect(r.keywords).toHaveLength(2);
        expect(r.keywords[0]).not.toBe(r.keywords[1]);
        for (const s of [r.headline, r.body, r.todo, r.avoid]) {
          expect(s).not.toMatch(/undefined|NaN|\$\{|정임합|정계충|  /);
        }
        expect(monthLength(r)).toBeGreaterThan(170);
        // 첫 두 문장이 둘 다 '…달이에요.'로 끝나 겹치지 않아요
        expect(r.body).not.toMatch(/^[^.]*달이에요\. [^.]*달이에요\./);
        expect(monthLength(r)).toBeLessThan(360);
      }
      // 전체 흐름 1단락이 말한 '가장 빛나는 달'은 조심이 아니고, '가장 조심할 달'은 조심이에요.
      const sorted = [...a.months].sort((x, y) => y.flow - x.flow || x.month - y.month);
      expect(rs[sorted[0].month - 1].band).not.toBe('bad');
      if (sorted[11].flow < 0) expect(rs[sorted[11].month - 1].band).toBe('bad');
      // 결론·할 일·피할 일은 한 사람 안에서 겹치지 않아요
      expect(new Set(rs.map((r) => r.headline)).size).toBe(12);
      expect(new Set(rs.map((r) => r.avoid)).size).toBe(12);
      expect(new Set(rs.map((r) => r.todo)).size).toBe(12);
    }
    for (const n of Object.values(marks)) expect(n / 1800).toBeGreaterThan(0.2);
  });

  it('같은 사람은 늘 같은 결과', () => {
    const p = person(1990, 5, 20, 10, 'f');
    expect(JSON.stringify(monthlyReadings(analyzeYear(p)))).toBe(JSON.stringify(monthlyReadings(analyzeYear(p))));
  });
});
