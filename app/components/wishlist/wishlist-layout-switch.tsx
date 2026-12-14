import { useThemivoTranslation } from "~/hooks/use-themivo-translation";
import { cn } from "~/utils/cn";
import { wishlistControlHeight } from "./themivo-wishlist-page-styles";

type Layout = "grid" | "list";

const icons = {
  grid: [1, 2, 3, 4, 5, 6, 7, 8, 9],
  list: [1, 2, 3],
} as const;

export function WishlistLayoutSwitch({
  layout,
  onChange,
  disabled,
}: {
  layout: Layout;
  onChange: (layout: Layout) => void;
  disabled?: boolean;
}) {
  const t = useThemivoTranslation();

  return (
    <fieldset className="flex shrink-0">
      <legend className="sr-only">{t("wishlist.layout")}</legend>
      {(["grid", "list"] as const).map((option) => {
        const grid = option === "grid";
        const selected = layout === option;
        return (
          <button
            key={option}
            type="button"
            aria-label={t(`wishlist.${option}`)}
            aria-pressed={selected}
            disabled={disabled}
            className={cn(
              wishlistControlHeight,
              "grid w-12.5 cursor-pointer place-items-center border bg-background focus-visible:relative focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-body disabled:cursor-default disabled:opacity-50",
              grid ? "rounded-s-(--radius-sm)" : "rounded-e-(--radius-sm)",
              selected
                ? "border-line text-line"
                : cn(
                    "border-line-subtle",
                    grid
                      ? "border-e-0 text-line-subtle"
                      : "border-s-0 text-(--color-background-subtle)",
                  ),
            )}
            onClick={() => onChange(option)}
          >
            <span
              aria-hidden="true"
              className={cn("grid w-5.5 gap-0.5", grid && "grid-cols-3")}
            >
              {icons[option].map((cell) => (
                <span key={cell} className="h-1.5 bg-current" />
              ))}
            </span>
          </button>
        );
      })}
    </fieldset>
  );
}
