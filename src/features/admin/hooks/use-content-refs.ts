"use client";

import { useEffect, useState } from "react";
import { fetchContentRefs, type ContentRef } from "../lib/content-lookup-client";

/**
 * Tên và trạng thái của các id được tham chiếu; id chưa tra được không có trong map.
 * shortcut: tra lỗi thì im lặng và hiện id thô, đủ cho người duyệt vẫn đọc được bản nháp.
 */
export function useContentRefs(ids: string[]): Map<string, ContentRef> {
  const key = [...new Set(ids)].sort().join(",");
  const [refs, setRefs] = useState<Map<string, ContentRef>>(() => new Map());
  useEffect(() => {
    if (!key) return;
    let active = true;
    void fetchContentRefs(key.split(",")).then((res) => {
      if (active && res.success) setRefs(new Map(res.data.map((ref) => [ref.id, ref])));
    });
    return () => {
      active = false;
    };
  }, [key]);
  return refs;
}
