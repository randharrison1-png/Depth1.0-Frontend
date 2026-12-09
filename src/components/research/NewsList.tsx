import type { NewsItem } from "@/lib/data/research";
import { etTime } from "./format";

/** Headlines with source and New York time. Links open the publisher's page. */
export function NewsList({ items, source, limit = 10, empty = "No recent headlines." }: { items: NewsItem[]; source: string; limit?: number; empty?: string }) {
  if (!items.length) return <p className="text-sm text-secondary">{empty}</p>;
  return (
    <div className="flex flex-col">
      <ul className="flex flex-col">
        {items.slice(0, limit).map((n) => (
          <li key={n.id} className="border-b border-border/60 py-2">
            <a href={n.url} target="_blank" rel="noopener noreferrer" className="text-sm text-primary hover:underline">
              {n.headline}
            </a>
            <div className="numeric-data mt-0.5 flex gap-2 text-[11px] text-secondary">
              <span>{n.source}</span>
              <span className="text-inactive">·</span>
              <span>{etTime(n.time)} ET</span>
            </div>
          </li>
        ))}
      </ul>
      <p className="label mt-2">Source · {source}</p>
    </div>
  );
}
