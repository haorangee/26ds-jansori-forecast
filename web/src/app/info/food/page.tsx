import { Suspense } from "react";
import Link from "next/link";
import { getOptionalUser } from "@/features/dev/testUser";
import { findRegion } from "@/features/regions/regions";
// 서버 컴포넌트라서 기존 서버 키(.env.local의 SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY)로 읽는다
import { supabaseAdmin } from "@/lib/supabase/server";
import styles from "../ui.module.css";

const districts = [
  "강남구", "강동구", "강북구", "강서구", "관악구", "광진구", "구로구", "금천구",
  "노원구", "도봉구", "동대문구", "동작구", "마포구", "서대문구", "서초구",
  "성동구", "성북구", "송파구", "양천구", "영등포구", "용산구", "은평구",
  "종로구", "중구", "중랑구",
];

type Menu = { name: string; price: number | null };
type Store = {
  sigungu: string;
  category: string;
  name: string;
  address: string | null;
  menus: Menu[] | null;
};
type SearchParams = Promise<{ gu?: string | string[]; mode?: string | string[] }>;

export default function FoodPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <main className={styles.screen}>
      <div className={styles.page}>
        <Link className={styles.backLink} href="/info" aria-label="정보 화면으로 돌아가기">
          <span aria-hidden="true">‹</span> 정보
        </Link>
        <header className={styles.foodHeader}>
          <p className={styles.eyebrow}>식 · 서울특별시</p>
          <h1 className={styles.foodTitle}>동네 착한가격가게</h1>
          <p className={styles.subtitle}>서울시 착한가격 외식업소를 구별로 찾아봐요</p>
        </header>

        <section className={styles.mission}>
          <p className={styles.missionLabel}>이번 주 미션</p>
          <h2>동네 착한가격가게 한 곳 발견하기</h2>
          <p>합리적인 가격으로 동네 가게를 응원해요</p>
        </section>

        <Suspense fallback={<p className={styles.loading}>가게 정보를 불러오는 중...</p>}>
          <FoodStores searchParams={searchParams} />
        </Suspense>
        <p className={styles.sourceNote}>행정안전부 착한가격업소 등록현황 · 2026.09.30 기준</p>
      </div>
    </main>
  );
}

async function FoodStores({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const rawGu = Array.isArray(params.gu) ? params.gu[0] : params.gu;
  const rawMode = Array.isArray(params.mode) ? params.mode[0] : params.mode;
  const queryGu = rawGu && districts.includes(rawGu) ? rawGu : "";
  const mode = rawMode === "home" || rawMode === "out" ? rawMode : queryGu ? "out" : "";
  const user = await getOptionalUser();
  const onboardingGu = user?.onboarded ? findRegion(user.regionCode)?.gu : "";
  const homeGu = onboardingGu && districts.includes(onboardingGu) ? onboardingGu : "";
  const selectedGu = mode === "home" ? homeGu : mode === "out" ? queryGu : "";

  return (
    <>
      <div className={styles.locationChoices}>
        <form action="/info/food" method="get">
          <input type="hidden" name="mode" value="home" />
          <button className={`${styles.locationButton} ${mode === "home" ? styles.locationButtonActive : ""}`} type="submit" aria-pressed={mode === "home"}>
            집 주변이예요
          </button>
        </form>
        <form action="/info/food" method="get">
          <input type="hidden" name="mode" value="out" />
          <button className={`${styles.locationButton} ${mode === "out" ? styles.locationButtonActive : ""}`} type="submit" aria-pressed={mode === "out"}>
            외출 중 이예요
          </button>
        </form>
      </div>

      {mode === "out" && (
        <form className={styles.filterForm} action="/info/food" method="get">
          <input type="hidden" name="mode" value="out" />
          <label htmlFor="district" className={styles.filterLabel}>서울 어느 구에서 찾을까요?</label>
          <div className={styles.filterControls}>
            <select id="district" name="gu" className={styles.select} defaultValue={queryGu || homeGu} required>
              <option value="" disabled>구를 선택해 주세요</option>
              {districts.map((district) => <option key={district} value={district}>{district}</option>)}
            </select>
            <button className={styles.filterButton} type="submit">찾기</button>
          </div>
        </form>
      )}

      {mode === "home" && !homeGu && (
        <p className={styles.emptyState}>온보딩에서 사는 동네를 설정하면 집 주변 외식업소를 찾아드려요.</p>
      )}
      {mode === "out" && !queryGu && (
        <p className={styles.emptyState}>구를 선택하면 해당 지역의 외식업소만 보여드릴게요.</p>
      )}
      {mode === "home" && homeGu && <StoreResults district={homeGu} />}
      {mode === "out" && queryGu && (
        <StoreResults district={selectedGu} />
      )}
    </>
  );
}

async function StoreResults({ district }: { district: string }) {
  const { data, error } = await supabaseAdmin()
    .from("good_stores")
    .select("sigungu, category, name, address, menus")
    .eq("sido", "서울특별시")
    .eq("category", "외식업")
    .eq("sigungu", district)
    .order("name", { ascending: true });

  if (error) return <p className={styles.error}>가게 정보를 불러오지 못했어요: {error.message}</p>;

  const stores = (data ?? []) as Store[];
  if (stores.length === 0) return <p className={styles.emptyState}>{district}에 등록된 외식업소가 없어요.</p>;

  return (
    <section className={styles.storeSection} aria-live="polite">
      <div className={styles.resultHeading}>
        <h2>{district} 착한가격 외식업소</h2>
        <span>{stores.length}곳</span>
      </div>
      <div className={styles.storeList}>
        {stores.map((store, index) => (
          <article className={styles.storeCard} key={`${store.name}-${store.address}-${index}`}>
            <div className={styles.storeTop}>
              <div>
                <span className={styles.storeTag}>착한가격업소</span>
                <h3 className={styles.storeName}>{store.name}</h3>
              </div>
              <span className={styles.categoryTag}>외식업</span>
            </div>
            <p className={styles.address}>{store.address || "주소 정보가 없어요"}</p>
            {store.menus && store.menus.length > 0 && (
              <ul className={styles.menuList}>
                {store.menus.map((menu, menuIndex) => (
                  <li className={styles.menuItem} key={`${menu.name}-${menuIndex}`}>
                    <span>{menu.name}</span>
                    <strong>{menu.price == null ? "가격 정보 없음" : `${menu.price.toLocaleString()}원`}</strong>
                  </li>
                ))}
              </ul>
            )}
          </article>
        ))}
      </div>
    </section>
  );
}
