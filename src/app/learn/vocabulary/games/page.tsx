import { RequireAuth } from "@/features/auth";
import { VocabArcadeHub } from "@/features/vocabulary";
import { Suspense } from "react";

export default function Page() {
  return (
    <RequireAuth>
      <Suspense fallback={<div className="page-loading">Đang mở Vocab Arcade...</div>}>
        <VocabArcadeHub />
      </Suspense>
    </RequireAuth>
  );
}
