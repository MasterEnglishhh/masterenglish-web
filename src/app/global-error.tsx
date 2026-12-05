"use client";

import Link from "next/link";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="vi">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "grid",
          placeItems: "center",
          padding: "2rem",
          fontFamily: "system-ui, -apple-system, sans-serif",
          textAlign: "center",
        }}
      >
        <div style={{ maxWidth: "30rem" }}>
          <h1>Hệ thống vừa gặp lỗi</h1>
          <p style={{ opacity: 0.8 }}>
            Vui lòng thử tải lại trang hoặc quay về trang chủ MasterEnglish.
          </p>
          <div
            style={{
              display: "flex",
              gap: "0.75rem",
              justifyContent: "center",
              marginTop: "1.25rem",
            }}
          >
            <button type="button" onClick={reset}>
              Thử lại
            </button>
            <Link href="/">Về trang chủ</Link>
          </div>
        </div>
      </body>
    </html>
  );
}
