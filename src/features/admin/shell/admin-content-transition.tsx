"use client";

import { usePathname } from "next/navigation";
import { RouteTransition } from "@/components/shared/route-transition";
import {
  adminNavItems,
  isAdminRouteActive,
} from "./navigation/navigation.model";

/** Bọc nội dung các trang /admin/*: trượt dọc nhẹ theo chiều chuyển mục. */
export function AdminContentTransition({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const order = adminNavItems.findIndex((item) =>
    isAdminRouteActive(pathname, item.href)
  );
  return (
    <RouteTransition transitionKey={pathname} order={order} axis="y">
      {children}
    </RouteTransition>
  );
}
