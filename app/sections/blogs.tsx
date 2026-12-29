import { createSchema, useTranslation } from "@weaverse/hydrogen/react-router";
import { type CSSProperties, forwardRef, useState } from "react";
import { useLoaderData } from "react-router";
import { Button } from "~/components/button";
import Heading, {
  type HeadingProps,
  headingInputs,
} from "~/components/heading";
import { Image } from "~/components/image";
import { Link } from "~/components/link";
import { layoutInputs, Section, type SectionProps } from "~/components/section";
import type {
  ArticleFragment,
  BlogsIndexQuery,
} from "~/graphql/storefront-types";
import { useLocale } from "~/hooks/use-locale";
import { useTranslatedText } from "~/hooks/use-translated-text";
import type { ImageAspectRatio } from "~/types/image";
import { articlePath } from "~/utils/blog-path";
import { minWidthQuery, TABLET_MIN_PX } from "~/utils/breakpoints";
import { calculateAspectRatio, getImageLoadingPriority } from "~/utils/image";
import { formatDate } from "~/utils/locale";

interface BlogsProps
  extends
    Omit<ArticleCardProps, "article" | "loading">,
    Omit<HeadingProps, "as" | "content">,
    SectionProps {
  layout: "blog" | "default";
  headingTagName?: "h1" | "h2" | "h3" | "h4" | "h5" | "h6";
  showHeading?: boolean;
  imageBorderRadius?: string;
  initialCount?: number;
  loadMoreCount?: number;
  // Button props
  buttonVariant?: "primary" | "secondary" | "outline" | "decor" | "custom";
  buttonText?: string;
  // Articles styling
  accentColor?: string;
  showSeperator?: boolean;
}

const Blogs = forwardRef<HTMLElement, BlogsProps>((props, ref) => {
  const translateText = useTranslatedText();

  const {
    layout,
    showExcerpt,
    showAuthor,
    showDate,
    showReadmore,
    imageAspectRatio,
    imageBorderRadius,
    initialCount = 6,
    loadMoreCount = 6,
    // Button props
    buttonVariant = "primary",
    buttonText: rawI18nButtonText = "Load More",
    // Articles styling
    accentColor = "#27272A",
    showSeperator = true,
    // Heading props
    showHeading = true,
    headingTagName,
    color,
    size,
    mobileSize,
    desktopSize,
    minSize,
    maxSize,
    weight,
    letterSpacing,
    alignment,
    ...rest
  } = props;
  const buttonText = translateText(
    rawI18nButtonText,
    "themeContent.sectionsBlogs.buttonText",
  );
  const { blog, articles } = useLoaderData<{
    blog: NonNullable<BlogsIndexQuery["blog"]>;
    articles: ArticleFragment[];
  }>();

  // State to manage visible articles count
  const [visibleCount, setVisibleCount] = useState(initialCount);

  // Get visible articles
  const visibleArticles = articles.slice(0, visibleCount);
  const hasMoreArticles = visibleCount < articles.length;

  // Handle load more
  const handleLoadMore = () => {
    setVisibleCount((prev) => Math.min(prev + loadMoreCount, articles.length));
  };

  if (blog) {
    const sectionStyle: CSSProperties = {
      "--accent-color": accentColor,
      "--border-radius": `${imageBorderRadius}`,
    } as CSSProperties;

    return (
      <Section ref={ref} {...rest} style={sectionStyle}>
        {showHeading && (
          <Heading
            content={blog.title}
            as={headingTagName}
            color={color}
            size={size}
            mobileSize={mobileSize}
            desktopSize={desktopSize}
            minSize={minSize}
            maxSize={maxSize}
            weight={weight}
            letterSpacing={letterSpacing}
            alignment={alignment}
          />
        )}
        <div className="grid grid-cols-1 gap-x-4 gap-y-12 lg:grid-cols-3">
          {visibleArticles.map((article, i) => (
            <ArticleCard
              key={article.id}
              article={article}
              loading={getImageLoadingPriority(i, 2)}
              showAuthor={showAuthor}
              showExcerpt={showExcerpt}
              showDate={showDate}
              showReadmore={showReadmore}
              showSeperator={showSeperator}
              imageAspectRatio={imageAspectRatio}
              imageBorderRadius={imageBorderRadius}
            />
          ))}
        </div>
        {hasMoreArticles && (
          <div className="mt-12 flex justify-center">
            <Button onClick={handleLoadMore} variant={buttonVariant}>
              {buttonText}
            </Button>
          </div>
        )}
      </Section>
    );
  }
  return <Section ref={ref} {...rest} />;
});

export interface ArticleCardProps {
  article: ArticleFragment;
  loading?: HTMLImageElement["loading"];
  showDate: boolean;
  showExcerpt: boolean;
  showAuthor: boolean;
  showReadmore: boolean;
  showSeperator?: boolean;
  imageAspectRatio: ImageAspectRatio;
  imageBorderRadius?: string;
  className?: string;
}

export function ArticleCard({
  article,
  loading,
  showExcerpt,
  showAuthor,
  showDate,
  showReadmore,
  showSeperator,
  imageAspectRatio,
  imageBorderRadius,
  className,
}: ArticleCardProps) {
  const { t } = useTranslation();
  const locale = useLocale();

  return (
    <article className={`group ${className || ""}`}>
      <Link
        to={articlePath(article.handle, article.blog?.handle)}
        className="block h-full cursor-pointer"
      >
        <div className="flex h-full w-full flex-col gap-4">
          {article.image && (
            <div
              className="aspect-square overflow-hidden"
              style={{ borderRadius: imageBorderRadius }}
            >
              <Image
                alt={article.image.altText || article.title}
                data={article.image}
                aspectRatio={calculateAspectRatio(
                  article.image,
                  imageAspectRatio,
                )}
                loading={loading}
                sizes={`${minWidthQuery(TABLET_MIN_PX)} 50vw, 100vw`}
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
            </div>
          )}
          <div className="flex flex-col gap-3">
            <h5 className="line-clamp-3 font-normal text-(--accent-color) tracking-tighter">
              {article.title}
            </h5>
            {showSeperator && (
              <div className="w-full border-(--accent-color) border-b opacity-20" />
            )}
            {showExcerpt && (
              <p className="line-clamp-3 text-(--accent-color) opacity-80">
                {article.excerpt}
              </p>
            )}
            {(showDate || showAuthor) && (
              <div className="mt-4 flex gap-1 text-(--accent-color) opacity-80">
                {showDate && (
                  <time>
                    {formatDate(article.publishedAt, locale, {
                      year: "numeric",
                      month: "long",
                      day: "numeric",
                    })}
                  </time>
                )}
                {showDate && showAuthor && <span>—</span>}
                {showAuthor && <p>{article.author?.name}</p>}
              </div>
            )}
            {showReadmore && (
              <div className="mt-2">
                <span className="text-(--accent-color) uppercase underline opacity-80 transition-opacity hover:opacity-100">
                  {t("navigation.readMore")} →
                </span>
              </div>
            )}
          </div>
        </div>
      </Link>
    </article>
  );
}

export default Blogs;

export const schema = createSchema({
  type: "blogs",
  title: "Blogs",
  previewImage:
    "https://cdn.shopify.com/s/files/1/0969/1650/4944/files/aspen-blogs.v1.webp?v=1798452867",
  limit: 1,
  enabledOn: {
    pages: ["BLOG"],
  },
  settings: [
    { group: "Layout", inputs: layoutInputs },
    {
      group: "Heading (optional)",
      inputs: [
        {
          type: "switch",
          name: "showHeading",
          label: "Show heading",
          defaultValue: true,
          helpText: "Toggle to show or hide the blog title heading",
        },
        ...headingInputs
          .filter((input) => input.name !== "content")
          .map((input) => {
            if (input.name === "as") {
              return {
                ...input,
                name: "headingTagName",
              };
            }
            return input;
          }),
      ],
    },
    {
      group: "Pagination",
      inputs: [
        {
          type: "range",
          name: "initialCount",
          label: "Initial articles to show",
          defaultValue: 6,
          configs: {
            min: 3,
            max: 12,
            step: 3,
          },
          helpText:
            "Number of articles to show initially (recommended: 6 for 2 rows of 3 columns)",
        },
        {
          type: "range",
          name: "loadMoreCount",
          label: "Articles to load each time",
          defaultValue: 6,
          configs: {
            min: 3,
            max: 12,
            step: 3,
          },
          helpText: "Number of articles to load when clicking 'Load More'",
        },
      ],
    },
    {
      group: "Load More Button",
      inputs: [
        {
          type: "text",
          name: "buttonText",
          label: "Button text",
          defaultValue: "Load More",
          placeholder: "Load More",
        },
        {
          type: "select",
          name: "buttonVariant",
          label: "Button variant",
          defaultValue: "primary",
          configs: {
            options: [
              { value: "primary", label: "Primary" },
              { value: "secondary", label: "Secondary" },
              { value: "outline", label: "Outline" },
              { value: "decor", label: "Decorative" },
              { value: "custom", label: "Custom" },
            ],
          },
        },
      ],
    },
    {
      group: "Styling",
      inputs: [
        {
          type: "color",
          label: "Accent color",
          name: "accentColor",
          defaultValue: "#27272A",
        },
        {
          type: "switch",
          name: "showSeperator",
          label: "Show separator",
          defaultValue: true,
        },
      ],
    },
    {
      group: "Article card",
      inputs: [
        {
          type: "select",
          name: "imageAspectRatio",
          label: "Image aspect ratio",
          defaultValue: "1/1",
          configs: {
            options: [
              { value: "adapt", label: "Adapt to image" },
              { value: "1/1", label: "Square (1/1)" },
              { value: "3/4", label: "Portrait (3/4)" },
              { value: "4/3", label: "Landscape (4/3)" },
              { value: "16/9", label: "Widescreen (16/9)" },
            ],
          },
          helpText:
            'Learn more about image <a href="https://developer.mozilla.org/en-US/docs/Web/CSS/aspect-ratio" target="_blank" rel="noopener noreferrer">aspect ratio</a> property.',
        },
        {
          type: "select",
          name: "imageBorderRadius",
          label: "Image border radius",
          defaultValue: "8px",
          configs: {
            options: [
              { value: "0px", label: "None" },
              { value: "4px", label: "Small (4px)" },
              { value: "8px", label: "Medium (8px)" },
              { value: "12px", label: "Large (12px)" },
              { value: "16px", label: "Extra Large (16px)" },
              { value: "24px", label: "2X Large (24px)" },
              { value: "9999px", label: "Full (rounded)" },
            ],
          },
        },
        {
          type: "switch",
          name: "showExcerpt",
          label: "Show excerpt",
          defaultValue: true,
        },
        {
          type: "switch",
          name: "showDate",
          label: "Show date",
          defaultValue: false,
        },
        {
          type: "switch",
          name: "showAuthor",
          label: "Show author",
          defaultValue: false,
        },
        {
          type: "switch",
          name: "showReadmore",
          label: "Show read more",
          defaultValue: true,
        },
      ],
    },
  ],
});
