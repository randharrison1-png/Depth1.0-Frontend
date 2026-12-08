"use client";

import { useRouter } from "next/navigation";
import { useId, useState } from "react";

/** Ticker search. Enter any symbol; known symbols autocomplete. */
export function SymbolSearch({ symbols }: { symbols: string[] }) {
  const router = useRouter();
  const [value, setValue] = useState("");
  const listId = useId();
  return (
    <form
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        const s = value.trim().toUpperCase();
        if (s) router.push(`/markets/${encodeURIComponent(s)}`);
      }}
      className="flex"
    >
      <input
        aria-label="Search ticker"
        list={listId}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="TICKER"
        className="numeric-data h-9 w-36 border border-border bg-background px-3 text-sm uppercase text-primary outline-none placeholder:text-inactive focus:border-primary"
      />
      <datalist id={listId}>
        {symbols.map((s) => (
          <option key={s} value={s} />
        ))}
      </datalist>
      <button type="submit" className="label h-9 cursor-pointer border border-l-0 border-border bg-elevated px-3 hover:text-primary">
        Go
      </button>
    </form>
  );
}
