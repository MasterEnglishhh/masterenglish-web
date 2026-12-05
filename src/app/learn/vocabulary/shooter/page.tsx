import { RequireAuth } from "@/features/auth";
import { TypingShooterPage } from "@/features/vocabulary";

export default function Page() {
  return (
    <RequireAuth>
      <TypingShooterPage />
    </RequireAuth>
  );
}
