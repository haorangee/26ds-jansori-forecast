// 주: 한파·동파·폭염 판단 규칙
// 기준값은 초안이다. 팀에서 확정하면 아래 THRESHOLDS 숫자만 바꾸면 된다.
import type { CardDraft } from '@/features/today/card';
import { PRIORITY } from '@/features/today/card';
import { kstYmd, toKst } from '@/lib/kst';
import type { Forecast, HourlyForecast } from './kma';

export const THRESHOLDS = {
  /** 동파: 앞으로 24시간 중 최저기온 */
  freezeWatchMin: -5,   // 이하이면 '주의'
  freezeHighMin: -10,   // 이하이면 '높음'
  /** 동파: 영하가 이 시간 이상 이어지면 최저기온이 높아도 '주의' */
  freezeLongHours: 12,
  /** 한파: 다음 날 아침 최저기온 (기상청 한파주의보의 '아침 최저 -12℃ 이하' 기준을 참고) */
  coldAlertMin: -12,
  coldNoticeMin: -8,
  /** 폭염: 오늘 최고기온. 실제 특보는 체감온도 기준이라 MVP에서는 최고기온으로 근사한다 */
  heatAlertMax: 33,
  heatNoticeMax: 31,
  /** 가벼운 카드: 위험 카드가 하나도 없는 날, 이 정도면 옷차림·물 챙기기 카드를 낮은 순위로 띄운다 */
  lightColdMin: 5,   // 아침 최저 5° 이하 → 따뜻하게 입기
  lightHeatMax: 28,  // 낮 최고 28° 이상 → 물 챙기기
} as const;

export type Level = 'none' | 'notice' | 'warning' | 'high';

export interface FreezeResult {
  level: Level;
  minTemp: number | null;
  subZeroHours: number; // 가장 길게 이어지는 영하 시간
}

/** now부터 hours 시간 안의 시간별 예보 */
export function withinHours(hourly: HourlyForecast[], now: Date, hours: number): HourlyForecast[] {
  const from = now.getTime();
  const to = from + hours * 3600_000;
  return hourly.filter((h) => h.fcstAt.getTime() >= from - 3600_000 && h.fcstAt.getTime() <= to);
}

export function evaluateFreeze(f: Forecast, now: Date): FreezeResult {
  const next = withinHours(f.hourly, now, 24).filter((h) => h.tmp !== null);
  if (next.length === 0) return { level: 'none', minTemp: null, subZeroHours: 0 };

  const minTemp = Math.min(...next.map((h) => h.tmp as number));
  let run = 0;
  let longest = 0;
  for (const h of next) {
    run = (h.tmp as number) < 0 ? run + 1 : 0;
    longest = Math.max(longest, run);
  }

  let level: Level = 'none';
  if (minTemp <= THRESHOLDS.freezeHighMin) level = 'high';
  else if (minTemp <= THRESHOLDS.freezeWatchMin || longest >= THRESHOLDS.freezeLongHours) level = 'warning';
  return { level, minTemp, subZeroHours: longest };
}

/** 내일(한국 날짜) 아침 최저기온. 자정 전이면 내일, 새벽~오전이면 오늘 값을 본다 */
export function nextMorningMin(f: Forecast, now: Date): number | null {
  const k = toKst(now);
  const target = k.hour < 9 ? now : new Date(now.getTime() + 86400_000);
  return f.daily.find((d) => d.date === kstYmd(target))?.tmn ?? null;
}

export function todayMax(f: Forecast, now: Date): number | null {
  return f.daily.find((d) => d.date === kstYmd(now))?.tmx ?? null;
}

/** 앞으로 다가올 낮 최고기온. 오후 3시 전이면 오늘, 이후면 내일 값을 본다 (저녁 알림은 내일을 챙겨야 하므로) */
export function upcomingMax(f: Forecast, now: Date): number | null {
  const target = toKst(now).hour < 15 ? now : new Date(now.getTime() + 86400_000);
  return f.daily.find((d) => d.date === kstYmd(target))?.tmx ?? todayMax(f, now);
}

const deg = (n: number | null) => (n === null ? '-' : `${Math.round(n)}°`);

/** 예보로 주(home) 카테고리 카드 초안을 만든다 */
export function weatherCards(f: Forecast, now: Date): CardDraft[] {
  const cards: CardDraft[] = [];

  const freeze = evaluateFreeze(f, now);
  if (freeze.level !== 'none') {
    cards.push({
      category: 'home',
      topicKey: 'freeze_pipe',
      title: '수도 계량기 감싸기',
      body: `밤사이 최저 ${deg(freeze.minTemp)}, 영하 ${freeze.subZeroHours}시간 이어져요`,
      actionLabel: '동파 대비법 보기',
      guideSlug: 'freeze-pipe',
      priority: freeze.level === 'high' ? PRIORITY.SAFETY + 10 : PRIORITY.SAFETY,
      context: { level: freeze.level, minTemp: freeze.minTemp, subZeroHours: freeze.subZeroHours },
    });
  }

  const tmn = nextMorningMin(f, now);
  if (tmn !== null && tmn <= THRESHOLDS.coldNoticeMin) {
    const alert = tmn <= THRESHOLDS.coldAlertMin;
    cards.push({
      category: 'home',
      topicKey: 'cold_wave',
      title: alert ? '한파 대비하기' : '내일 아침 따뜻하게 입기',
      body: `아침 최저 ${deg(tmn)}${alert ? ', 한파 수준이에요' : ''}`,
      actionLabel: '한파 대비법 보기',
      guideSlug: 'cold-wave',
      priority: alert ? PRIORITY.SAFETY : PRIORITY.TODAY,
      context: { tmn, alert },
    });
  }

  const tmx = upcomingMax(f, now);
  if (tmx !== null && tmx >= THRESHOLDS.heatNoticeMax) {
    const alert = tmx >= THRESHOLDS.heatAlertMax;
    cards.push({
      category: 'home',
      topicKey: 'heat_wave',
      title: alert ? '폭염 대비하기' : '물 자주 마시기',
      body: `낮 최고 ${deg(tmx)}${alert ? ', 한낮 외출은 피하세요' : ''}`,
      actionLabel: '폭염 대비법 보기',
      guideSlug: 'heat-wave',
      priority: alert ? PRIORITY.SAFETY : PRIORITY.TODAY,
      context: { tmx, alert },
    });
  }

  // 위험 카드가 없는 날에도 '주' 카드가 하나는 보이도록 가벼운 카드를 낮은 순위로 넣는다.
  // 스키마의 topic_key 목록을 바꾸지 않으려고 cold_wave / heat_wave 주제를 그대로 쓴다.
  if (cards.length === 0) {
    const light = lightWeatherCard(tmn, tmx);
    if (light) cards.push(light);
  }

  return cards;
}

/** 무난한 날의 가벼운 옷차림·물 챙기기 카드. 해당 없으면 null (봄·가을의 아주 포근한 날) */
export function lightWeatherCard(tmn: number | null, tmx: number | null): CardDraft | null {
  const range = [tmn !== null ? `아침 최저 ${deg(tmn)}` : null, tmx !== null ? `낮 최고 ${deg(tmx)}` : null].filter(Boolean).join(', ');
  if (tmn !== null && tmn <= THRESHOLDS.lightColdMin) {
    return {
      category: 'home',
      topicKey: 'cold_wave',
      title: '따뜻하게 입고 나가기',
      body: `${range}, 겉옷 챙기세요`,
      actionLabel: '옷차림 팁 보기',
      guideSlug: 'cold-wave',
      priority: PRIORITY.LEISURE,
      context: { tmn, tmx, light: true },
    };
  }
  if (tmx !== null && tmx >= THRESHOLDS.lightHeatMax) {
    return {
      category: 'home',
      topicKey: 'heat_wave',
      title: '물 챙겨 나가기',
      body: `${range}, 물을 자주 마셔요`,
      actionLabel: '더위 대비 보기',
      guideSlug: 'heat-wave',
      priority: PRIORITY.LEISURE,
      context: { tmn, tmx, light: true },
    };
  }
  return null;
}

/** 홈 날씨 배너용 요약 */
export interface WeatherSummary {
  nowTemp: number | null;
  todayMin: number | null;
  todayMax: number | null;
  headline: string; // 예: '최저 -9° 한파, 동파 주의'
  level: Level;
}

export function weatherSummary(f: Forecast, now: Date): WeatherSummary {
  const nowHour = withinHours(f.hourly, now, 1)[0];
  const today = f.daily.find((d) => d.date === kstYmd(now));
  const freeze = evaluateFreeze(f, now);
  const tmn = nextMorningMin(f, now);
  const tmx = upcomingMax(f, now);

  const parts: string[] = [];
  let level: Level = freeze.level;
  if (tmn !== null && tmn <= THRESHOLDS.coldAlertMin) { parts.push(`최저 ${deg(tmn)} 한파`); level = 'high'; }
  else if (freeze.level !== 'none') parts.push(`최저 ${deg(freeze.minTemp)}`);
  if (freeze.level !== 'none') parts.push('동파 주의');
  if (tmx !== null && tmx >= THRESHOLDS.heatAlertMax) { parts.push(`최고 ${deg(tmx)} 폭염`); level = 'high'; }

  return {
    nowTemp: nowHour?.tmp ?? null,
    todayMin: today?.tmn ?? null,
    todayMax: today?.tmx ?? null,
    headline: parts.join(', ') || '오늘은 날씨 걱정 없어요',
    level,
  };
}

/** 주 화면 시간별 기온 막대용: from부터 step시간 간격으로 count개 */
export function hourlySeries(f: Forecast, from: Date, stepHours = 3, count = 6): { hour: number; tmp: number | null }[] {
  const start = withinHours(f.hourly, from, 1)[0]?.fcstAt.getTime() ?? from.getTime();
  const out: { hour: number; tmp: number | null }[] = [];
  for (let i = 0; i < count; i++) {
    const at = start + i * stepHours * 3600_000;
    const h = f.hourly.find((x) => x.fcstAt.getTime() === at);
    out.push({ hour: toKst(new Date(at)).hour, tmp: h?.tmp ?? null });
  }
  return out;
}
