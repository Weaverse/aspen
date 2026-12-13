import { XIcon } from "@phosphor-icons/react";
import * as Dialog from "@radix-ui/react-dialog";
import { useEffect, useRef, useState } from "react";
import { useFetcher, useNavigate, useRouteLoaderData } from "react-router";
import { Button, PRIMARY_ACTION_DESKTOP_HOVER } from "~/components/button";
import { usePrefixPathWithLocale } from "~/hooks/use-prefix-path-with-locale";
import { useThemivoTranslation } from "~/hooks/use-themivo-translation";
import type { RootLoader } from "~/root";
import type { action, loader } from "~/routes/($locale).wishlist";
import { cn } from "~/utils/cn";
import { ListForm, WishlistShareOptions } from "./themivo-wishlist";
import {
  wishlistControl as control,
  wishlistIconControl as iconControl,
  wishlistSectionHeading as sectionHeading,
} from "./themivo-wishlist-page-styles";

type Wishlist = Awaited<ReturnType<typeof loader>>;
export type ListDialog = "create" | "rename" | "delete" | "share";

export function WishlistListDialog({
  intent,
  list,
  signedIn,
  close,
  onNavigate,
}: {
  intent: ListDialog;
  list: Wishlist["selected"];
  signedIn: boolean;
  close: () => void;
  onNavigate?: (href: string) => void;
}) {
  const t = useThemivoTranslation();
  const path = usePrefixPathWithLocale("/wishlist");
  const appearance = useRouteLoaderData<RootLoader>("root")?.themivoAppearance;
  const navigate = useNavigate();
  const fetcher = useFetcher<typeof action>();
  const completed = useRef(false);
  const [open, setOpen] = useState(true);
  const destination = useRef<string>(undefined);
  useEffect(() => {
    if (
      completed.current ||
      fetcher.state !== "idle" ||
      !fetcher.data ||
      ("error" in fetcher.data && fetcher.data.error)
    ) {
      return;
    }
    completed.current = true;
    setOpen(false);
    if (
      intent === "create" &&
      "createdListId" in fetcher.data &&
      fetcher.data.createdListId
    ) {
      destination.current = `${path}?${new URLSearchParams({ list: fetcher.data.createdListId })}`;
    } else if (intent === "delete") {
      destination.current = path;
    }
  }, [fetcher.data, fetcher.state, intent, path]);
  const pending = fetcher.state !== "idle";
  const trigger = useRef(
    typeof document === "undefined" ? null : document.activeElement,
  );
  const sharing = intent === "share";

  function dismiss() {
    setOpen(false);
  }

  function finishClosing(event: Event) {
    if (trigger.current instanceof HTMLElement && trigger.current.isConnected) {
      event.preventDefault();
      trigger.current.focus();
    }
    if (open) {
      return;
    }
    close();
    const href = destination.current;
    if (href) {
      if (onNavigate) {
        onNavigate(href);
      } else {
        navigate(href, { replace: intent === "delete" });
      }
    }
  }

  const title =
    intent === "create"
      ? "wishlist.newList"
      : intent === "rename"
        ? "wishlist.renameTitle"
        : intent === "delete"
          ? "wishlist.deleteTitle"
          : "wishlist.shareTitle";

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen && !pending) {
          dismiss();
        }
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay
          className={cn(
            "fixed inset-0 z-(--z-storefront-dialog-priority) bg-black/40",
            wishlistDialogFade,
          )}
        />
        <Dialog.Content
          className={cn(
            "fixed top-1/2 left-1/2 z-(--z-storefront-dialog-priority) flex max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-[27.875rem] -translate-x-1/2 -translate-y-1/2 flex-col gap-4 overflow-y-auto rounded-(--radius-md) bg-background p-6 pt-3 text-body",
            sharing && "pb-10",
            wishlistDialogFade,
          )}
          {...(intent !== "delete" ? { "aria-describedby": undefined } : {})}
          inert={!open}
          onCloseAutoFocus={finishClosing}
        >
          <header className="flex items-start justify-between gap-4">
            <Dialog.Title className={cn(sectionHeading, "py-2.5 uppercase")}>
              {t(title)}
            </Dialog.Title>
            <Dialog.Close asChild>
              <button
                type="button"
                className={cn(
                  iconControl,
                  sharing ? "-me-1 size-7 self-center" : "mt-2",
                )}
                disabled={pending}
                aria-label={t("accessibility.close")}
              >
                <XIcon size={sharing ? 20 : 16} aria-hidden="true" />
              </button>
            </Dialog.Close>
          </header>
          {sharing && list ? (
            <div className="flex flex-col gap-3">
              {appearance?.showShare !== false && (
                <WishlistShareOptions listId={list.id} shared={list.shared} />
              )}
              {signedIn &&
                appearance?.multipleLists !== false &&
                appearance?.collaborators !== false && (
                  <ListForm
                    intent="invite"
                    label="wishlist.invite"
                    listId={list.id}
                    buttonClassName={shareManagementButton}
                  />
                )}
              {list.shared && (
                <ListForm
                  intent="revoke"
                  label="wishlist.revoke"
                  listId={list.id}
                  onSuccess={dismiss}
                  buttonClassName={shareManagementButton}
                />
              )}
            </div>
          ) : (
            <fetcher.Form
              method="post"
              action={path}
              className="flex flex-col gap-6"
            >
              <input type="hidden" name="intent" value={intent} />
              {list && intent !== "create" && (
                <input type="hidden" name="listId" value={list.id} />
              )}
              {intent === "delete" ? (
                <Dialog.Description className="text-sm uppercase">
                  {t("wishlist.deletePrompt")}
                </Dialog.Description>
              ) : (
                <input
                  name="name"
                  aria-label={t("wishlist.name")}
                  placeholder={t("wishlist.name")}
                  defaultValue={intent === "rename" ? list?.name : undefined}
                  maxLength={80}
                  required
                  className="min-h-13 min-w-0 rounded-(--radius-sm) border border-line px-4 text-sm outline-none placeholder:uppercase focus:border-(--color-text)"
                />
              )}
              {fetcher.data &&
                "error" in fetcher.data &&
                fetcher.data.error && (
                  <p role="alert">{t(fetcher.data.error)}</p>
                )}
              <div className="flex flex-wrap justify-end gap-3">
                <Dialog.Close asChild>
                  <Button
                    variant="outline"
                    animate={false}
                    className={control}
                    disabled={pending}
                  >
                    {t("actions.cancel")}
                  </Button>
                </Dialog.Close>
                <Button
                  type="submit"
                  animate={false}
                  className={cn(control, PRIMARY_ACTION_DESKTOP_HOVER)}
                  disabled={pending}
                >
                  {t(
                    intent === "create"
                      ? "wishlist.addList"
                      : intent === "rename"
                        ? "wishlist.saveList"
                        : "wishlist.confirmDelete",
                  )}
                </Button>
              </div>
            </fetcher.Form>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

const wishlistDialogFade =
  "motion-safe:data-[state=open]:animate-[fade-in_var(--duration-storefront-modal)_ease-out_both] motion-safe:data-[state=closed]:animate-[fade-out_var(--duration-storefront-modal)_ease-in_both]";

const shareManagementButton =
  "min-h-8 text-sm text-body underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-50";
