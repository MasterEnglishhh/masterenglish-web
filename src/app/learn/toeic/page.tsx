import type { Metadata } from "next";
import { RequireAuth } from "@/features/auth";
import { ToeicHome } from "@/features/toeic";
import { Suspense } from "react";

export const metadata: Metadata = {
  title: "Luyện thi TOEIC",
};

export default function ToeicPage() {
  return (
    <RequireAuth>
      <Suspense fallback={<p role="status">Đang mở danh sách bộ đề...</p>}>
        <ToeicHome />
      </Suspense>
    </RequireAuth>
  );
}
