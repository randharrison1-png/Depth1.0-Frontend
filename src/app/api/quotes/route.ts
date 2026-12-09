import { NextResponse, type NextRequest } from "next/server";
import { cachedQuotes } from "@/lib/market";

/** Latest quotes for the browser to poll: /api/quotes?symbols=AAPL,MSFT (max 60). */
export async function GET(request: NextRequest) {
  const symbols = (request.nextUrl.searchParams.get("symbols") ?? "")
    .split(",")
    .map((s) => s.trim().toUpperCase())
    .filter((s) => /^\^?[A-Z0-9.=\-]{1,12}$/.test(s))
    .slice(0, 60);
  if (!symbols.length) return NextResponse.json([]);
  const quotes = await cachedQuotes(symbols);
  return NextResponse.json(quotes, { headers: { "Cache-Control": "no-store" } });
}
