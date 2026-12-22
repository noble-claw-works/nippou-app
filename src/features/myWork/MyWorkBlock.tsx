// マイワーク共通: ブロック枠・空表示
import type { ReactNode } from "react";

export function MyWorkBlock({
  id,
  title,
  count,
  children,
}: {
  id: string;
  title: string;
  count?: number;
  children: ReactNode;
}) {
  return (
    <section id={id} data-testid={id} className="scroll-mt-4 rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
      <h2
        id={`${id}-heading`}
        tabIndex={-1}
        className="mb-3 flex items-center gap-2 rounded text-base font-bold text-gray-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
      >
        {title}
        {count !== undefined && (
          <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-semibold text-gray-700">{count}件</span>
        )}
      </h2>
      {children}
    </section>
  );
}

export function EmptyNote({ children }: { children: ReactNode }) {
  return <p className="rounded-lg bg-gray-50 px-3 py-4 text-center text-sm text-gray-600">{children}</p>;
}
