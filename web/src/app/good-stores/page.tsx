import { Suspense } from "react";
// 서버 컴포넌트라서 기존 서버 키(.env.local의 SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY)로 읽는다
import { supabaseAdmin } from "@/lib/supabase/server";

type Menu = { name: string; price: number | null };
type Store = {
  sigungu: string;
  category: string;
  name: string;
  address: string | null;
  menus: Menu[] | null;
};

export default function GoodStoresPage() {
  return (
    <main style={{ maxWidth: 480, minHeight: "100vh", margin: "0 auto", padding: 24, background: "#F0F7FF" }}>
      <p style={{ color: "#52739A", fontSize: 14 }}>잔소리 예보 · 식</p>
      <h1 style={{ margin: "8px 0 20px", color: "#263F5D" }}>우리 동네 착한가격가게</h1>

      <Suspense fallback={<p>가게 정보를 불러오는 중...</p>}>
        <StoreList />
      </Suspense>
    </main>
  );
}

async function StoreList() {
  const { data, error } = await supabaseAdmin()
    .from("good_stores")
    .select("sigungu, category, name, address, menus")
    .eq("sido", "서울특별시")
    .limit(10);

  if (error) return <p>오류: {error.message}</p>;

  const stores = (data ?? []) as Store[];

  return (
    <>
      <p style={{ color: "#52739A" }}>서울 착한가격가게 {stores.length}곳</p>

      <section style={{ display: "grid", gap: 12 }}>
        {stores.map((store, index) => (
          <article
            key={`${store.name}-${store.address}-${index}`}
            style={{ background: "white", borderRadius: 18, padding: 18, boxShadow: "0 4px 14px #365F911A" }}
          >
            <p style={{ color: "#52739A", fontSize: 13 }}>
              {store.sigungu} · {store.category}
            </p>
            <h2 style={{ margin: "6px 0", color: "#263F5D" }}>{store.name}</h2>
            <p style={{ color: "#68788B", fontSize: 14 }}>{store.address}</p>

            {store.menus?.map((menu, i) => (
              <div key={`${menu.name}-${i}`} style={{ display: "flex", justifyContent: "space-between", marginTop: 10 }}>
                <span>{menu.name}</span>
                <strong>{menu.price?.toLocaleString()}원</strong>
              </div>
            ))}
          </article>
        ))}
      </section>
    </>
  );
}