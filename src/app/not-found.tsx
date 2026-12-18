import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";

export default function NotFound() {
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
        <p style={{ fontWeight: 700, letterSpacing: "0.08em", opacity: 0.65 }}>
          404
        </p>
        <h1>Không tìm thấy trang</h1>
        <p style={{ marginTop: "0.75rem", opacity: 0.8 }}>
          Liên kết bạn truy cập không tồn tại hoặc đã được di chuyển.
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
          <Link
            href="/learn"
            className={buttonVariants({ variant: "primary", size: "lg" })}
          >
            Vào khu học tập
          </Link>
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
