import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const SEOUL_DISTRICTS = new Set([
  '강남구', '강동구', '강북구', '강서구', '관악구', '광진구', '구로구', '금천구',
  '노원구', '도봉구', '동대문구', '동작구', '마포구', '서대문구', '서초구',
  '성동구', '성북구', '송파구', '양천구', '영등포구', '용산구', '은평구',
  '종로구', '중구', '중랑구',
]);

export async function GET(request: NextRequest) {
  const district = request.nextUrl.searchParams.get('district')?.trim();
  if (!district || !SEOUL_DISTRICTS.has(district)) {
    return NextResponse.json({ error: '서울시 구 이름을 확인해 주세요.' }, { status: 400 });
  }

  try {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    if (!url || !key) throw new Error('Supabase 공개 환경 변수를 확인해 주세요.');

    // 공개 키로 필요한 읽기 전용 조회만 하고, 테이블 RLS 정책을 적용한다.
    const supabase = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data, error } = await supabase
      .from('good_stores')
      .select('sigungu, category, name, address, menus')
      .eq('sido', '서울특별시')
      .eq('sigungu', district)
      .eq('category', '외식업')
      .order('name', { ascending: true });

    if (error) throw error;
    return NextResponse.json(data ?? []);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : '가게 정보를 불러오지 못했어요.' },
      { status: 500 },
    );
  }
}
