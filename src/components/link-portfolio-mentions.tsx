import {
  Children,
  cloneElement,
  isValidElement,
  type ReactElement,
  type ReactNode,
} from "react";
import Link from "next/link";
import {
  linkPortfolioMentionsInText,
  type PortfolioMentionTarget,
} from "@/lib/portfolio-mentions";

const SKIP_TAGS = new Set([
  "a",
  "button",
  "code",
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  "kbd",
  "pre",
  "samp",
  "script",
  "style",
  "svg",
  "textarea",
]);

type LinkerContext = {
  hrefFor: (target: PortfolioMentionTarget) => string;
  used: Set<string>;
};

/** Wrap text that should not be auto-linked, including known false positives. */
export function SkipPortfolioLink({ children }: { children: ReactNode }) {
  return children;
}

function isSkipElement(element: ReactElement<{ "data-skip-portfolio-link"?: unknown; href?: unknown }>) {
  if (element.type === SkipPortfolioLink) return true;
  if (typeof element.type === "string" && SKIP_TAGS.has(element.type)) return true;
  if (element.props["data-skip-portfolio-link"] != null) return true;
  return typeof element.props.href === "string";
}

function linkNode(node: ReactNode, context: LinkerContext): ReactNode {
  return Children.map(node, (child) => {
    if (child == null || typeof child === "boolean") return child;
    if (typeof child === "string" || typeof child === "number") {
      const parts = linkPortfolioMentionsInText(String(child), context.hrefFor, context.used);
      if (parts.length === 1 && parts[0] === String(child)) return child;
      return parts.map((part, index) =>
        typeof part === "string" ? (
          part
        ) : (
          <Link key={`portfolio-mention-${index}`} href={part.href} className="lp-company-mention">
            {part.text}
          </Link>
        ),
      );
    }
    if (!isValidElement(child)) return child;
    if (isSkipElement(child as ReactElement<{ "data-skip-portfolio-link"?: unknown; href?: unknown }>)) {
      return child;
    }
    const element = child as ReactElement<{ children?: ReactNode }>;
    if (element.props.children == null) return child;
    return cloneElement(element, undefined, linkNode(element.props.children, context));
  });
}

/** Link the first mention of each portfolio company. Later mentions stay plain text. */
export function LinkPortfolioMentions({
  children,
  scope = "lp",
}: {
  children: ReactNode;
  scope?: "lp" | "public";
}) {
  const used = new Set<string>();
  const hrefFor = (target: PortfolioMentionTarget) => (scope === "public" ? target.publicHref : target.lpHref);
  return linkNode(children, { hrefFor, used });
}
