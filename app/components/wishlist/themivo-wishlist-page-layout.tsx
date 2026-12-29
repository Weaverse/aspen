import type { ReactNode } from "react";
import { cn } from "~/utils/cn";

export function ThemivoWishlistPageLayout({
  title,
  description,
  compactTopPadding = false,
  children,
}: {
  title: string;
  description?: string;
  compactTopPadding?: boolean;
  children: ReactNode;
}) {
  return (
    <section
      className="bg-background text-body"
      aria-labelledby="wishlist-title"
    >
      <div
        className={cn(
          "mx-auto flex max-w-7xl flex-col gap-12 px-4 pb-30 md:px-8 lg:px-10",
          compactTopPadding ? "pt-10 lg:pt-20" : "pt-20",
        )}
      >
        <header className="flex flex-col gap-3">
          <h1
            id="wishlist-title"
            className="font-heading text-[2.75rem] leading-[1.1] tracking-[-0.03em] uppercase"
          >
            {title}
          </h1>
          {description && (
            <p className="text-(--color-text-light) text-sm tracking-[0.01em]">
              {description}
            </p>
          )}
        </header>
        {children}
      </div>
    </section>
  );
}
