import type { ReactNode } from "react";

type PanelProps = {
  title?: string;
  /** Right side of the header, e.g. a status or a control. */
  meta?: ReactNode;
  className?: string;
  children: ReactNode;
};

/** Rectangular bento panel: 1px charcoal border, no radius, no shadow. */
export function Panel({ title, meta, className = "", children }: PanelProps) {
  return (
    <section className={`panel flex min-w-0 flex-col gap-3 ${className}`}>
      {(title || meta) && (
        <header className="flex items-center justify-between gap-2">
          {title && <h2 className="label">{title}</h2>}
          {meta}
        </header>
      )}
      {children}
    </section>
  );
}
