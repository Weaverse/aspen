import type { ReactNode } from "react";

export function ThemivoWishlistPageLayout({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <section
      className="bg-background text-body"
      aria-labelledby="wishlist-title"
    >
      <div className="mx-auto flex max-w-7xl flex-col gap-12 px-4 pt-20 pb-30 md:px-8 lg:px-10">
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
