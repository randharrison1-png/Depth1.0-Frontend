"use client";

import { useActionState } from "react";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/matrix";
import { login } from "./actions";

export function LoginForm() {
  const [state, action, pending] = useActionState(login, null);
  const next = useSearchParams().get("next") ?? "/";
  return (
    <form action={action} className="flex flex-col gap-3">
      <input type="hidden" name="next" value={next} />
      <label className="label" htmlFor="password">
        Password
      </label>
      <input
        id="password"
        name="password"
        type="password"
        autoFocus
        autoComplete="current-password"
        className="numeric-data h-10 border border-border bg-background px-3 text-primary outline-none focus:border-primary"
      />
      {state?.error && <p className="numeric-data text-xs text-signal">{state.error.toUpperCase()}</p>}
      <Button type="submit" variant="buy" disabled={pending}>
        {pending ? "Checking" : "Enter"}
      </Button>
    </form>
  );
}
