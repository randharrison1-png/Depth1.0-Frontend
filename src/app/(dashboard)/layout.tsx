import Link from "next/link";
import { Clock } from "@/components/matrix";
import { ColorModeInit } from "@/components/layout/ColorModeToggle";
import { MarketStatus } from "@/components/layout/MarketStatus";
import { Sidebar } from "@/components/layout/Sidebar";
import { usingSampleData } from "@/lib/data";
import { logout } from "../login/actions";

export default function DashboardLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="grid min-h-screen grid-cols-1 grid-rows-[var(--header-height)_1fr] md:grid-cols-[var(--sidebar-width)_1fr]">
      <header className="flex items-center justify-between gap-3 border-b border-border px-4 md:col-span-2">
        <Link href="/" className="display-metric text-2xl tracking-wider">
          DEPTH1.0.
        </Link>
        <div className="flex items-center gap-3">
          {usingSampleData && (
            <span className="label hidden border border-dashed border-border px-2 py-1 lg:inline" title="DEPTH_API_URL is not set, so pages show sample data">
              Sample data
            </span>
          )}
          <Clock />
          <MarketStatus />
          <form action={logout}>
            <button className="label cursor-pointer border border-border px-2 py-1 hover:text-primary" type="submit">
              Lock
            </button>
          </form>
        </div>
      </header>
      <ColorModeInit />
      <Sidebar />
      <main className="min-w-0 pb-20 md:pb-0">{children}</main>
    </div>
  );
}
