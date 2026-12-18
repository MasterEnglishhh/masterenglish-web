"use client";

import { useEffect, useState } from "react";
import { fetchUserEmail } from "../shared/notifications.api";

/**
 * Đổi UUID người dùng trong một trang kết quả sang email; chưa tra được thì để trống.
 * shortcut: mỗi người dùng một request (tối đa 20/trang), thêm email vào phản hồi API nếu chậm.
 */
export function useUserEmails(ids: string[]) {
  const key = [...new Set(ids)].sort().join(",");
  const [emails, setEmails] = useState<Record<string, string>>({});
  useEffect(() => {
    if (!key) return;
    const controller = new AbortController();
    for (const id of key.split(","))
      void fetchUserEmail(id, controller.signal).then((result) => {
        if (result.ok && !controller.signal.aborted)
          setEmails((current) => ({ ...current, [id]: result.data.email }));
      });
    return () => controller.abort();
  }, [key]);
  return emails;
}
