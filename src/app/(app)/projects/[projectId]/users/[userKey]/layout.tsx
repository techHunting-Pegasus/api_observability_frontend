import type { ReactNode } from "react";
import { UserHeader } from "@/features/user-logs/user-header";

/** One user's dashboard: the header stays while the tabs below it change. */
export default function UserDashboardLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <UserHeader />
      {children}
    </>
  );
}
