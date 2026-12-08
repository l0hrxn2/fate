declare module 'lunar-javascript' {
  interface SolarLike {
    getYear(): number;
    getMonth(): number;
    getDay(): number;
    getHour(): number;
    getMinute(): number;
    getSecond(): number;
    toYmd(): string;
    toYmdHms(): string;
    getLunar(): LunarLike;
  }
  interface EightCharLike {
    getYear(): string;
    getMonth(): string;
    getDay(): string;
    getTime(): string;
  }
  interface LunarLike {
    getSolar(): SolarLike;
    getDayInGanZhi(): string;
    getEightChar(): EightCharLike;
    getJieQiTable(): Record<string, SolarLike>;
  }
  export const Solar: {
    fromYmd(y: number, m: number, d: number): SolarLike;
    fromYmdHms(y: number, m: number, d: number, h: number, mi: number, s: number): SolarLike;
  };
  export const Lunar: {
    fromYmd(y: number, m: number, d: number): LunarLike;
  };
}
