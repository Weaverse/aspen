import {
  EnvelopeSimpleIcon,
  FacebookLogoIcon,
  LinkSimpleIcon,
  PinterestLogoIcon,
  TelegramLogoIcon,
  TwitterLogoIcon,
  WhatsappLogoIcon,
} from "@phosphor-icons/react";
import {
  type MouseEvent,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from "react";
import { useFetcher, useRouteLoaderData } from "react-router";
import { usePrefixPathWithLocale } from "~/hooks/use-prefix-path-with-locale";
import { useThemivoTranslation } from "~/hooks/use-themivo-translation";
import type { RootLoader } from "~/root";
import type { action, loader } from "~/routes/($locale).wishlist";
import { CartBestSellers } from "~/components/cart/cart-best-sellers";
import { useTranslation } from "@weaverse/hydrogen/react-router";
import { CART_DRAWER_BEST_SELLER_COUNT } from "~/utils/const";
import { useThemivoWishlistAppearance } from "~/hooks/use-themivo-translation";

export function ListForm({
  intent,
  label,
  listId,
  onSuccess,
  children,
  buttonClassName = "rounded-lg border border-line-subtle px-3 py-2 disabled:opacity-50",
}: {
  intent: string;
  label: string;
  listId?: string;
  onSuccess?: () => void;
  children?: ReactNode;
  buttonClassName?: string;
}) {
  const t = useThemivoTranslation();
  const fetcher = useFetcher<typeof action>();
  const path = usePrefixPathWithLocale("/wishlist");
  const response = fetcher.data;
  const handledResponse = useRef<typeof response>(undefined);
  useEffect(() => {
    if (response && response !== handledResponse.current) {
      handledResponse.current = response;
      if (!("error" in response)) {
        onSuccess?.();
      }
    }
  }, [response, onSuccess]);
  const result =
    response && "listId" in response && response.listId === listId
      ? response
      : null;
  const inviteToken =
    result && "inviteToken" in result ? result.inviteToken : undefined;

  return (
    <fetcher.Form
      method="post"
      action={path}
      className="flex flex-wrap items-center gap-2"
    >
      <input type="hidden" name="intent" value={intent} />
      {listId && <input type="hidden" name="listId" value={listId} />}
      {children}
      <button
        type="submit"
        className={buttonClassName}
        disabled={fetcher.state !== "idle"}
      >
        {t(label)}
      </button>
      {response &&
        "error" in response &&
        typeof response.error === "string" && (
          <p role="alert">{t(response.error)}</p>
        )}
      {inviteToken && (
        <WishlistTokenLink
          path={`${path}/join/${inviteToken}`}
          label="wishlist.inviteLink"
        />
      )}
    </fetcher.Form>
  );
}

function WishlistTokenLink({ path, label }: { path: string; label: string }) {
  const t = useThemivoTranslation();
  return (
    <a href={path} className="underline" target="_blank" rel="noreferrer">
      {t(label)}
    </a>
  );
}

const SHARE_CHANNELS = {
  facebook: {
    label: "Facebook",
    Icon: FacebookLogoIcon,
    href: (url: string) =>
      `https://www.facebook.com/sharer/sharer.php?u=${url}`,
  },
  x: {
    label: "X",
    Icon: TwitterLogoIcon,
    href: (url: string) => `https://x.com/intent/post?url=${url}`,
  },
  pinterest: {
    label: "Pinterest",
    Icon: PinterestLogoIcon,
    href: (url: string) =>
      `https://www.pinterest.com/pin/create/button/?url=${url}`,
  },
  whatsapp: {
    label: "WhatsApp",
    Icon: WhatsappLogoIcon,
    href: (url: string) => `https://wa.me/?text=${url}`,
  },
  telegram: {
    label: "Telegram",
    Icon: TelegramLogoIcon,
    href: (url: string) => `https://t.me/share/url?url=${url}`,
  },
  email: {
    label: "wishlist.shareEmail",
    Icon: EnvelopeSimpleIcon,
    href: (url: string) => `mailto:?body=${url}`,
  },
};

const shareIconClass =
  "grid size-7 shrink-0 place-items-center rounded-full border border-line-subtle text-body focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-50 [&:not(:disabled):hover]:bg-(--color-background-subtle)";

type ShareChannel = keyof typeof SHARE_CHANNELS;

function shareChannelUrl(channel: ShareChannel, shareUrl: string) {
  return SHARE_CHANNELS[channel].href(encodeURIComponent(shareUrl));
}

export function WishlistShareOptions({
  listId,
  shared,
}: {
  listId: string;
  shared: boolean;
}) {
  const t = useThemivoTranslation();
  const fetcher = useFetcher<typeof action>();
  const path = usePrefixPathWithLocale("/wishlist");
  const response = fetcher.data;
  const channels =
    useRouteLoaderData<RootLoader>("root")?.themivoAppearance?.shareChannels ??
    [];
  const pendingShare = useRef<{ channel: ShareChannel; tab: Window | null }>(
    null,
  );
  const [retryShare, setRetryShare] = useState(false);
  const sharePath =
    response && "shareToken" in response && response.listId === listId
      ? `${path}/shared/${response.shareToken}`
      : undefined;
  const shareUrl =
    sharePath && typeof window !== "undefined"
      ? new URL(sharePath, window.location.origin).href
      : undefined;
  const pending = fetcher.state !== "idle";
  const requestLabel = t(
    shared ? "wishlist.showShare" : "wishlist.createShareLink",
  );
  const linkLabel = t("wishlist.shareLink");

  useEffect(() => {
    const share = pendingShare.current;
    if (!share || !response || pending) {
      return;
    }
    pendingShare.current = null;
    if (!shareUrl) {
      share.tab?.close();
    } else if (share.tab && !share.tab.closed) {
      share.tab.location.replace(shareChannelUrl(share.channel, shareUrl));
    } else {
      setRetryShare(true);
    }
  }, [pending, response, shareUrl]);

  useEffect(
    () => () => {
      pendingShare.current?.tab?.close();
    },
    [],
  );

  function startSharing(
    event: MouseEvent<HTMLButtonElement>,
    channel: ShareChannel,
  ) {
    if (pendingShare.current) {
      event.preventDefault();
      return;
    }
    // Open during the click so the browser can allow the tab before Themivo responds.
    const tab = window.open("", "_blank");
    if (tab) {
      tab.opener = null;
    }
    pendingShare.current = { channel, tab };
  }

  return (
    <fetcher.Form
      method="post"
      action={path}
      aria-busy={pending}
      className="flex flex-col gap-2"
    >
      <input type="hidden" name="intent" value="share" />
      <input type="hidden" name="listId" value={listId} />
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3 rounded-(--radius-md) p-4 ring-1 ring-line-subtle ring-inset">
        {sharePath ? (
          <a
            href={sharePath}
            target="_blank"
            rel="noreferrer"
            className={shareIconClass}
            aria-label={linkLabel}
            title={linkLabel}
          >
            <LinkSimpleIcon size={18} aria-hidden="true" />
          </a>
        ) : (
          <button
            type="submit"
            className={shareIconClass}
            aria-label={requestLabel}
            title={requestLabel}
            disabled={pending}
          >
            <LinkSimpleIcon size={18} aria-hidden="true" />
          </button>
        )}
        {channels.map((channel) => {
          const { label, Icon } = SHARE_CHANNELS[channel];
          const channelLabel = channel === "email" ? t(label) : label;
          return shareUrl ? (
            <a
              key={channel}
              href={shareChannelUrl(channel, shareUrl)}
              target={channel === "email" ? undefined : "_blank"}
              rel="noreferrer"
              className={shareIconClass}
              aria-label={channelLabel}
              title={channelLabel}
            >
              <Icon size={18} aria-hidden="true" />
            </a>
          ) : (
            <button
              type="submit"
              className={shareIconClass}
              key={channel}
              aria-label={channelLabel}
              title={channelLabel}
              disabled={pending}
              onClick={(event) => startSharing(event, channel)}
            >
              <Icon size={18} aria-hidden="true" />
            </button>
          );
        })}
      </div>
      {response &&
        "error" in response &&
        typeof response.error === "string" && (
          <p role="alert" className="text-sm">
            {t(response.error)}
          </p>
        )}
      <output className={retryShare ? "text-sm" : "sr-only"}>
        {sharePath &&
          t(retryShare ? "wishlist.shareTryAgain" : "wishlist.shareLinkReady")}
      </output>
    </fetcher.Form>
  );
}

export function WishlistSuggestions({
  products,
}: {
  products: Awaited<ReturnType<typeof loader>>["suggestions"];
}) {
  const { t } = useTranslation();
  const useCollection = useThemivoWishlistAppearance();

  if (useCollection && !products.length) {
    return null;
  }
  return (
    <section className="grid gap-4">
      <CartBestSellers
        count={useCollection ? products.length : CART_DRAWER_BEST_SELLER_COUNT}
        heading={t("cart.shopBestSellers")}
        layout="drawer"
        sortKey="BEST_SELLING"
        suppliedProducts={useCollection ? products : undefined}
        aspenWishlistAppearance
      />
    </section>
  );
}
