export function NavbarCount({ count }: { count: number }) {
  return count > 0 ? (
    <span
      aria-hidden="true"
      className="navbar-count pointer-events-none absolute -top-1.5 -right-2.25 flex h-4.5 min-w-4.5 items-center justify-center whitespace-nowrap rounded-full bg-(--color-background-subtle-2) px-0.5 font-dm-sans font-normal text-[10px] text-body leading-none tracking-[0.02em] navbar:-top-[7.5px]"
    >
      {count}
    </span>
  ) : null;
}
