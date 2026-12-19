"use client";

import Link from "next/link";
import { useEffect } from "react";
import { Button, buttonVariants } from "@/components/ui/button";

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Unhandled route error:", error);
  }, [error]);

  return (
    <main
      style={{
        minHeight: "70vh",
        display: "grid",
        placeItems: "center",
        padding: "2rem",
        textAlign: "center",
      }}
    >
      <div
        className="glass-card"
        style={{ maxWidth: "32rem", padding: "2rem" }}
      >
        <h1>Đã xảy ra sự cố không mong muốn</h1>
        <p style={{ marginTop: "0.75rem", opacity: 0.8 }}>
          Trang vừa gặp lỗi trong quá trình hiển thị. Bạn có thể thử tải lại
          hoặc quay về trang chủ.
        </p>
        <div
          style={{
            display: "flex",
            gap: "0.75rem",
            justifyContent: "center",
            marginTop: "1.5rem",
            flexWrap: "wrap",
          }}
        >
          <Button variant="primary" size="lg" onClick={reset}>
            Thử lại
          </Button>
          <Link
            href="/"
            className={buttonVariants({ variant: "secondary", size: "lg" })}
          >
            Về trang chủ
          </Link>
        </div>
      </div>
    </main>
  );
}
