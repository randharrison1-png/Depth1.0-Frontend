"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV_ITEMS } from "./nav";

function Icon({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="square" aria-hidden>
      <path d={d} />
    </svg>
  );
}

/** 64px icon rail on desktop, bottom bar on small screens. */
export function Sidebar() {
  const pathname = usePathname();
  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-30 flex justify-around border-t border-border bg-background py-2 md:static md:z-auto md:flex-col md:items-center md:justify-start md:gap-2 md:border-r md:border-t-0 md:py-3"
    >
      {NAV_ITEMS.map((item) => {
        const active = isActive(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-label={item.label}
            aria-current={active ? "page" : undefined}
            title={item.label}
            className={`icon-button grid size-10 place-items-center border transition-[filter] duration-100 ease-linear hover:brightness-150 ${
              active ? "border-inverted bg-inverted text-on-inverted" : "border-border bg-background text-primary"
            }`}
          >
            <Icon d={item.d} />
          </Link>
        );
      })}
    </nav>
  );
}
