// 해결 가이드 읽기.
// getGuide()는 DB guides 테이블을 먼저 읽고, 못 읽으면 아래 대체 데이터를 쓴다.
// 대체 데이터는 db/seed/guides_b.sql 과 같은 내용이다. 문구를 고치면 두 곳을 같이 고친다.
import { cacheLife } from 'next/cache';
import { supabaseAdmin } from '@/lib/supabase/server';

export interface Guide {
  slug: string;
  title: string;
  summary: string;
  prepareSteps: string[];
  actionSteps: string[];
  sourceUrl: string | null;
}

const GUIDES: Guide[] = [
  {
    slug: 'freeze-pipe',
    title: '수도 동파 대비',
    summary: '영하가 길게 이어지는 밤에는 수도 계량기와 배관이 얼 수 있어요.',
    prepareSteps: [
      '수도 계량기함 안을 헌 옷이나 수건으로 채워 찬바람을 막아요',
      '외출하거나 잠들 때 수도꼭지를 조금 틀어 물이 흐르게 해요',
      '보일러는 끄지 말고 외출 모드로 두세요',
    ],
    actionSteps: [
      '미지근한 물수건으로 언 배관을 천천히 녹여요',
      '뜨거운 물이나 불은 배관이 터질 수 있어 쓰지 마세요',
      '계량기가 깨졌다면 관리사무소나 지역 수도사업소에 연락해요',
    ],
    sourceUrl: 'https://www.safekorea.go.kr',
  },
  {
    slug: 'cold-wave',
    title: '한파 대비',
    summary: '아침 기온이 크게 떨어지는 날에는 몸과 집을 같이 챙겨요.',
    prepareSteps: [
      '얇은 옷을 여러 겹 입고 모자·장갑·목도리를 챙겨요',
      '창문 틈에 문풍지를 붙이고 커튼을 쳐서 열이 빠져나가지 않게 해요',
      '외출 전 빙판길이 생길 곳을 미리 확인해요',
    ],
    actionSteps: [
      '몸이 떨리고 말이 어눌해지면 따뜻한 곳으로 옮기고 젖은 옷을 갈아입어요',
      '증상이 심하면 119에 연락해요',
    ],
    sourceUrl: 'https://www.safekorea.go.kr',
  },
  {
    slug: 'heat-wave',
    title: '폭염 대비',
    summary: '낮 기온이 아주 높은 날에는 한낮 활동을 줄이고 물을 자주 마셔요.',
    prepareSteps: [
      '목이 마르지 않아도 물을 자주 마셔요',
      '가장 더운 낮 시간(12~17시)에는 외출을 줄여요',
      '실내 온도를 자주 확인하고 환기해요',
    ],
    actionSteps: ['어지럽거나 두통이 나면 시원한 곳에서 쉬고 물을 마셔요', '의식이 흐려지면 바로 119에 연락해요'],
    sourceUrl: 'https://www.safekorea.go.kr',
  },
  {
    slug: 'health-checkup',
    title: '국가 일반건강검진 받기',
    summary: '일반건강검진은 2년에 한 번, 출생연도가 짝수면 짝수 해·홀수면 홀수 해에 받아요. 기한은 그해 12월 31일이에요.',
    prepareSteps: [
      '국민건강보험공단 누리집이나 앱에서 올해 대상인지 조회해요',
      '가까운 지정 검진기관을 찾아 예약해요',
      '검진기관에서 안내한 금식 시간을 지켜요',
    ],
    actionSteps: ['신분증을 챙겨 예약한 날 검진기관에 가요', '결과는 우편이나 공단 앱으로 받아요'],
    sourceUrl: 'https://www.nhis.or.kr',
  },
  {
    slug: 'home-training',
    title: '오늘의 홈트 15분',
    summary: '집에서 도구 없이 할 수 있는 15분 루틴이에요.',
    prepareSteps: ['목·어깨 스트레칭 3분', '스쿼트 15회 × 3세트 (6분)', '플랭크 30초 × 4세트 (6분)'],
    actionSteps: ['통증이 느껴지면 바로 멈추고 쉬어요'],
    sourceUrl: null,
  },
];

const asSteps = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);

/** DB에서 가이드 하나 읽기. 가이드는 자주 안 바뀌어서 1시간 캐시한다 */
async function getGuideFromDb(slug: string): Promise<Guide | null> {
  'use cache';
  cacheLife('hours');
  try {
    const { data, error } = await supabaseAdmin()
      .from('guides')
      .select('slug, title, summary, prepare_steps, action_steps, source_url')
      .eq('slug', slug)
      .eq('is_active', true)
      .maybeSingle();
    if (error || !data) return null;
    return {
      slug: data.slug,
      title: data.title,
      summary: data.summary ?? '',
      prepareSteps: asSteps(data.prepare_steps),
      actionSteps: asSteps(data.action_steps),
      sourceUrl: data.source_url,
    };
  } catch {
    return null;
  }
}

export async function getGuide(slug: string): Promise<Guide | null> {
  return (await getGuideFromDb(slug)) ?? GUIDES.find((g) => g.slug === slug) ?? null;
}

/** slug → guides.id (cards.guide_id 저장용) */
export async function guideIdsBySlug(slugs: string[]): Promise<Map<string, string>> {
  if (slugs.length === 0) return new Map();
  const { data } = await supabaseAdmin().from('guides').select('id, slug').in('slug', slugs);
  return new Map((data ?? []).map((g) => [g.slug as string, g.id as string]));
}
