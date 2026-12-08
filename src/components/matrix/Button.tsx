import type { ButtonHTMLAttributes } from "react";

type Variant = "buy" | "sell" | "neutral" | "danger";

const variants: Record<Variant, string> = {
  // BUY / LONG: white background, black text
  buy: "bg-inverted text-on-inverted border-inverted",
  // SELL / SHORT: charcoal background, white text, grey border
  sell: "bg-elevated text-primary border-inactive",
  // RUN BACKTEST and general actions: charcoal background, white text
  neutral: "bg-elevated text-primary border-border",
  // STOP TRADING and destructive actions: signal red
  danger: "bg-signal text-primary border-signal",
};

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant };

/** Rectangular text button. Hover brightens, press inverts. */
export function Button({ variant = "neutral", className = "", ...props }: ButtonProps) {
  return (
    <button
      className={`h-9 cursor-pointer border px-4 text-xs font-medium uppercase tracking-[0.08em] transition-[filter] duration-100 ease-linear hover:brightness-125 active:invert disabled:cursor-not-allowed disabled:opacity-40 ${variants[variant]} ${className}`}
      {...props}
    />
  );
}
