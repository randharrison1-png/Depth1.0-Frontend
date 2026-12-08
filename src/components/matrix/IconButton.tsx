import type { ButtonHTMLAttributes, ReactNode } from "react";

type IconButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  label: string;
  active?: boolean;
  children: ReactNode;
};

/** Circular icon control: the only rounded element allowed. Active state inverts. */
export function IconButton({ label, active = false, className = "", children, ...props }: IconButtonProps) {
  return (
    <button
      aria-label={label}
      aria-pressed={active}
      title={label}
      className={`icon-button grid size-10 cursor-pointer place-items-center border transition-[filter] duration-100 ease-linear hover:brightness-150 ${
        active ? "border-inverted bg-inverted text-on-inverted" : "border-border bg-background text-primary"
      } ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
