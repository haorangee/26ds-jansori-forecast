import Link from "next/link";
import styles from "./ui.module.css";

export default function InfoPage() {
  return (
    <main className={styles.screen}>
      <div className={styles.page}>
        <header className={styles.infoHeader}>
          <h1 className={styles.infoTitle}>정보 보러가기</h1>
          <p className={styles.subtitle}>혼자 사는 일상에 필요한 것만 골랐어요</p>
        </header>

        <article className={`${styles.tile} ${styles.white}`}>
          <div className={styles.tileHead}>
            <span className={styles.big}>의</span>
            <span className={`${styles.pill} ${styles.red}`}>건강 챙기기</span>
          </div>
          <div>
            <h2 className={styles.tileTitle}>건강</h2>
            <p className={styles.tileCopy}>건강검진 안내 · 오늘의 홈트</p>
          </div>
        </article>

        <Link className={`${styles.tile} ${styles.dark}`} href="/info/food">
          <div className={styles.tileHead}>
            <span className={styles.big}>식</span>
            <span className={`${styles.pill} ${styles.blue}`}>서울 외식업</span>
          </div>
          <div>
            <h2 className={styles.tileTitle}>동네 밥집</h2>
            <p className={styles.tileCopy}>착한가격가게 · 구별로 찾아보기</p>
          </div>
        </Link>

        <article className={`${styles.tile} ${styles.sky}`}>
          <div className={styles.tileHead}>
            <span className={styles.big}>주</span>
            <span className={`${styles.pill} ${styles.navy}`}>날씨 정보</span>
          </div>
          <div>
            <h2 className={styles.tileTitle}>날씨와 집</h2>
            <p className={styles.tileCopy}>한파 · 동파 · 폭염 · 공과금</p>
          </div>
        </article>
      </div>
    </main>
  );
}
