// 기상청 단기예보 조회서비스 클라이언트 (공공데이터포털 15084084)
// 단기예보(getVilageFcst)만 쓴다. 서버에서만 호출한다 (API 키가 들어가므로).
import { fromKst, kstYmd, toKst } from '@/lib/kst';

// 공공데이터포털 키를 쓰면 기본 주소 그대로. 기상청 API허브(apihub.kma.go.kr) 키를 쓰면
// KMA_ENDPOINT 를 https://apihub.kma.go.kr/api/typ02/openApi/VilageFcstInfoService_2.0/getVilageFcst 로 바꾼다.
const ENDPOINT = process.env.KMA_ENDPOINT ?? 'https://apis.data.go.kr/1360000/VilageFcstInfoService_2.0/getVilageFcst';
const KEY_PARAM = ENDPOINT.includes('apihub.kma.go.kr') ? 'authKey' : 'serviceKey';

/** 단기예보 발표시각: 02, 05, 08, 11, 14, 17, 20, 23시 (하루 8회) */
const BASE_HOURS = [2, 5, 8, 11, 14, 17, 20, 23];
/** 발표 후 자료가 올라오기까지 여유 시간(분). 활용가이드 기준 발표 10분 뒤부터 제공 */
const READY_AFTER_MIN = 15;

export interface BaseTime {
  baseDate: string; // YYYYMMDD
  baseTime: string; // HH00
}

/** 지금 조회할 수 있는 가장 최근 발표시각을 고른다 (한국 시간 기준) */
export function latestBaseTime(now: Date): BaseTime {
  const k = toKst(now);
  const minutes = k.hour * 60 + k.minute;
  const ready = BASE_HOURS.filter((h) => h * 60 + READY_AFTER_MIN <= minutes);
  if (ready.length === 0) {
    // 02:15 이전이면 전날 23시 발표를 쓴다
    const yesterday = fromKst(k.year, k.month, k.day - 1, 12);
    return { baseDate: kstYmd(yesterday), baseTime: '2300' };
  }
  const h = ready[ready.length - 1];
  return { baseDate: kstYmd(now), baseTime: `${String(h).padStart(2, '0')}00` };
}

export interface HourlyForecast {
  fcstAt: Date;       // 예보 대상 시각
  tmp: number | null; // 1시간 기온(℃)
}

export interface DailyForecast {
  date: string;       // YYYYMMDD (한국 날짜)
  tmn: number | null; // 일 최저기온(℃)
  tmx: number | null; // 일 최고기온(℃)
}

export interface Forecast {
  nx: number;
  ny: number;
  baseAt: Date;
  hourly: HourlyForecast[];
  daily: DailyForecast[];
}

interface KmaItem {
  baseDate: string;
  baseTime: string;
  category: string;
  fcstDate: string;
  fcstTime: string;
  fcstValue: string;
}

function ymdHmToDate(ymd: string, hm: string): Date {
  return fromKst(Number(ymd.slice(0, 4)), Number(ymd.slice(4, 6)), Number(ymd.slice(6, 8)), Number(hm.slice(0, 2)), Number(hm.slice(2, 4)));
}

/** API 응답 item 목록을 시간별·일별 기온으로 정리한다 (TMP, TMN, TMX만 사용) */
export function parseItems(items: KmaItem[], nx: number, ny: number): Forecast {
  const hourly = new Map<number, HourlyForecast>();
  const daily = new Map<string, DailyForecast>();
  let baseAt = new Date(0);

  for (const it of items) {
    baseAt = ymdHmToDate(it.baseDate, it.baseTime);
    const value = Number(it.fcstValue);
    const v = Number.isFinite(value) ? value : null;
    if (it.category === 'TMP') {
      const at = ymdHmToDate(it.fcstDate, it.fcstTime);
      hourly.set(at.getTime(), { fcstAt: at, tmp: v });
    } else if (it.category === 'TMN' || it.category === 'TMX') {
      const d = daily.get(it.fcstDate) ?? { date: it.fcstDate, tmn: null, tmx: null };
      if (it.category === 'TMN') d.tmn = v; else d.tmx = v;
      daily.set(it.fcstDate, d);
    }
  }

  return {
    nx,
    ny,
    baseAt,
    hourly: [...hourly.values()].sort((a, b) => a.fcstAt.getTime() - b.fcstAt.getTime()),
    daily: [...daily.values()].sort((a, b) => a.date.localeCompare(b.date)),
  };
}

/**
 * 격자(nx, ny)의 최신 단기예보를 가져온다.
 * 환경 변수 KMA_SERVICE_KEY 에 공공데이터포털 '일반 인증키(Decoding)'를 넣는다.
 */
export async function fetchForecast(nx: number, ny: number, now = new Date()): Promise<Forecast> {
  const rawKey = process.env.KMA_SERVICE_KEY?.trim();
  if (!rawKey) throw new Error('KMA_SERVICE_KEY 환경 변수가 없어요');
  // Encoding 키(%2B 같은 글자가 든 키)를 넣었어도 동작하도록 한 번 풀어 준다.
  // 주소를 만들 때 다시 인코딩되므로 두 번 인코딩되는 문제를 막는다.
  const key = /%[0-9A-Fa-f]{2}/.test(rawKey) ? decodeURIComponent(rawKey) : rawKey;

  const { baseDate, baseTime } = latestBaseTime(now);
  const items: KmaItem[] = [];
  const pageSize = 1000;

  for (let page = 1; page <= 5; page++) {
    const params = new URLSearchParams({
      [KEY_PARAM]: key,
      pageNo: String(page),
      numOfRows: String(pageSize),
      dataType: 'JSON',
      base_date: baseDate,
      base_time: baseTime,
      nx: String(nx),
      ny: String(ny),
    });
    const res = await fetch(`${ENDPOINT}?${params}`, { cache: 'no-store' });
    const text = await res.text();
    if (!res.ok) {
      // 공공데이터포털 게이트웨이는 오류 이유를 본문(XML/텍스트)에 담아 준다. 키 값은 본문에 없다.
      const reason = text.replace(/\s+/g, ' ').slice(0, 300);
      throw new Error(`단기예보 호출 실패: HTTP ${res.status} ${reason}`);
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let json: any;
    try {
      json = JSON.parse(text);
    } catch {
      // 키가 틀리거나 승인 전이면 JSON 대신 XML 오류가 온다
      throw new Error(`단기예보 응답이 JSON이 아니에요 (키 확인 필요): ${text.slice(0, 200)}`);
    }
    const header = json?.response?.header;
    if (header?.resultCode !== '00') throw new Error(`단기예보 오류 ${header?.resultCode}: ${header?.resultMsg}`);

    const body = json.response.body;
    items.push(...(body.items?.item ?? []));
    if (items.length >= Number(body.totalCount ?? 0)) break;
  }

  return parseItems(items, nx, ny);
}
