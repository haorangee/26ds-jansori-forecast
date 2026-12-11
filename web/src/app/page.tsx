"use client";

import { useEffect } from "react";

export default function HomePage() {
  useEffect(() => {
    window.location.replace("/prototype/index.html");
  }, []);

  return (
    <main className="flex min-h-dvh items-center justify-center p-6 text-center">
      <a className="underline" href="/prototype/index.html">
        잔소리 예보 화면 열기
      </a>
    </main>
  );
}
