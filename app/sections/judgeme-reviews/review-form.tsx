import { StarIcon } from "@phosphor-icons/react";
import { useTranslation } from "@weaverse/hydrogen/react-router";
import { useEffect, useId, useRef, useState } from "react";
import { useFetcher, useLoaderData } from "react-router";
import { Button, PRIMARY_ACTION_DESKTOP_HOVER } from "~/components/button";
import { ProgressBar } from "~/components/progress-bar";
import { StarRating } from "~/components/star-rating";
import type { loader as productRouteLoader } from "~/routes/($locale).products.$productHandle";
import { cn } from "~/utils/cn";
import type { JudgemeReviewsData } from "~/utils/judgeme";
import { translateError } from "~/utils/translated-error";

function RatingBreakdown({ reviews }: { reviews: JudgemeReviewsData }) {
  const { t } = useTranslation();
  const total = reviews.reviews.length;

  return (
    <div className="w-full space-y-2 md:max-w-sm lg:min-w-0 lg:max-w-[568px]">
      {[5, 4, 3, 2, 1].map((rating) => {
        const count = reviews.reviews.filter(
          (review) => review.rating === rating,
        ).length;
        const percentage = total > 0 ? (count / total) * 100 : 0;

        return (
          <div
            key={rating}
            className="grid grid-cols-[2.25rem_minmax(0,1fr)_4.75rem] items-center gap-2 text-sm lg:leading-[18px]"
          >
            <span className="flex items-center gap-1">
              {rating}
              <StarIcon aria-hidden="true" className="size-3" weight="fill" />
            </span>
            <ProgressBar
              className="h-2"
              aria-hidden="true"
              indicatorClassName="block h-full"
              value={percentage}
            />
            <span className="text-body-subtle">
              {t(count === 1 ? "reviews.count" : "reviews.count_other", {
                count,
              })}
            </span>
          </div>
        );
      })}
    </div>
  );
}

export function ReviewForm({ reviews }: { reviews: JudgemeReviewsData }) {
  const { t } = useTranslation();
  const { product } = useLoaderData<typeof productRouteLoader>();
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [isFormVisible, setIsFormVisible] = useState(false);
  const [isSuccessVisible, setIsSuccessVisible] = useState(false);
  const formId = useId();
  const fetcher = useFetcher<{ error?: string; ok?: boolean }>();
  const formRef = useRef<HTMLFormElement>(null);
  const submittedData = useRef<unknown>(null);

  useEffect(() => {
    if (
      fetcher.state === "idle" &&
      fetcher.data &&
      submittedData.current !== fetcher.data
    ) {
      submittedData.current = fetcher.data;
      if (!fetcher.data.error) {
        setIsFormVisible(false);
        setIsSuccessVisible(true);
        setRating(0);
        setHover(0);
        formRef.current?.reset();
      }
    }
  }, [fetcher.data, fetcher.state]);

  if (!product) {
    return null;
  }

  const internalId = product.id.split("gid://shopify/Product/")[1];
  const displayRating = Number.isFinite(reviews.rating) ? reviews.rating : 0;

  return (
    <div className="w-full space-y-10">
      <div className="grid items-center gap-10 py-4 md:grid-cols-[10.5rem_minmax(0,1fr)_auto] md:gap-8 lg:flex lg:self-stretch lg:justify-between lg:py-16">
        <div className="flex flex-col items-center gap-2 md:items-start lg:shrink-0">
          <StarRating rating={displayRating} starClassName="size-8" />
          <p className="font-heading text-[26px] leading-[1.1] tracking-[-0.52px] lg:font-normal lg:text-[26px] lg:text-[#343231] lg:leading-[1.1] lg:tracking-[-0.52px]">
            {t("reviews.ratingOutOfFive", {
              rating: displayRating.toFixed(1),
            })}
          </p>
          <p className="text-body-subtle text-sm lg:font-body lg:font-normal lg:text-[14px] lg:text-[#979797] lg:leading-none lg:tracking-[0.28px]">
            {t(
              reviews.reviewNumber === 1
                ? "reviews.basedOn"
                : "reviews.basedOn_other",
              { count: reviews.reviewNumber },
            )}
          </p>
        </div>

        <RatingBreakdown reviews={reviews} />

        <Button
          variant="primary"
          className={`mx-auto min-h-14 rounded-lg px-8 md:mx-0 md:px-6 lg:h-[54px] lg:min-h-[54px] lg:shrink-0 lg:px-6 ${PRIMARY_ACTION_DESKTOP_HOVER}`}
          onClick={() => {
            setIsSuccessVisible(false);
            setIsFormVisible((visible) => !visible);
          }}
          aria-expanded={isFormVisible}
          aria-controls={formId}
        >
          {t("reviews.writeReview")}
        </Button>
      </div>

      {isFormVisible && (
        <fetcher.Form
          id={formId}
          ref={formRef}
          method="POST"
          encType="multipart/form-data"
          className="mx-auto max-w-2xl space-y-5 border border-line-subtle p-5 md:p-8"
        >
          <input type="hidden" name="rating" value={rating} />
          <input type="hidden" name="id" value={internalId} />

          <div>
            <p className="mb-3 font-semibold">{t("reviews.rating")}</p>
            <div className="flex gap-1">
              {[1, 2, 3, 4, 5].map((ratingValue) => (
                <button
                  key={ratingValue}
                  type="button"
                  onClick={() => setRating(ratingValue)}
                  onMouseEnter={() => setHover(ratingValue)}
                  onMouseLeave={() => setHover(0)}
                  aria-label={t(
                    ratingValue === 1
                      ? "reviews.starCount"
                      : "reviews.starCount_other",
                    { count: ratingValue },
                  )}
                  aria-pressed={rating === ratingValue}
                  className="p-1"
                >
                  <StarIcon
                    className="size-6"
                    weight={
                      ratingValue <= (hover || rating) ? "fill" : "regular"
                    }
                  />
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <label className="space-y-2 font-semibold text-sm">
              <span>{t("reviews.yourName")}</span>
              <input
                required
                type="text"
                name="name"
                className="min-h-12 w-full border border-line-subtle px-3 font-normal outline-hidden focus-visible:border-body"
              />
            </label>
            <label className="space-y-2 font-semibold text-sm">
              <span>{t("reviews.yourEmail")}</span>
              <input
                required
                type="email"
                name="email"
                className="min-h-12 w-full border border-line-subtle px-3 font-normal outline-hidden focus-visible:border-body"
              />
            </label>
          </div>

          <label className="block space-y-2 font-semibold text-sm">
            <span>{t("reviews.yourReview")}</span>
            <textarea
              required
              name="body"
              rows={5}
              className="w-full border border-line-subtle px-3 py-3 font-normal outline-hidden focus-visible:border-body"
            />
          </label>

          {fetcher.data?.error && (
            <p role="alert" className="text-red-700 text-sm">
              {translateError(t, fetcher.data.error)}
            </p>
          )}

          <div className="flex justify-end gap-3">
            <Button variant="outline" onClick={() => setIsFormVisible(false)}>
              {t("actions.cancel")}
            </Button>
            <Button
              type="submit"
              className={PRIMARY_ACTION_DESKTOP_HOVER}
              loading={fetcher.state === "submitting"}
              disabled={rating === 0 || fetcher.state !== "idle"}
            >
              {t("reviews.submitReview")}
            </Button>
          </div>
        </fetcher.Form>
      )}

      {isSuccessVisible && (
        <div
          role="status"
          className={cn(
            "mx-auto flex max-w-2xl items-center justify-between gap-4",
            "border border-line-subtle px-5 py-4",
          )}
        >
          <p>{t("reviews.thankYou")}</p>
          <button
            type="button"
            className="underline underline-offset-4"
            onClick={() => setIsSuccessVisible(false)}
          >
            {t("accessibility.close")}
          </button>
        </div>
      )}
    </div>
  );
}

export default ReviewForm;
