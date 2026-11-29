import type { LucideIcon } from "lucide-react";
import { ArrowRight } from "lucide-react";
import { Link } from "react-router";

interface FeatureCardProps {
  icon: LucideIcon;
  title: string;
  description: string;
  href?: string;
  className?: string;
}

export function FeatureCard({
  icon: Icon,
  title,
  description,
  href,
  className,
}: FeatureCardProps) {
  const content = (
    <>
      <span className="feature-card__icon" aria-hidden="true">
        <Icon size={24} strokeWidth={1.8} />
      </span>
      <h3 className="feature-card__title">{title}</h3>
      <p className="feature-card__description">{description}</p>
      {href ? (
        <span className="feature-card__link-label">
          Learn more <ArrowRight size={16} aria-hidden="true" />
        </span>
      ) : null}
    </>
  );
  const cardClassName = ["card", "card--feature", className]
    .filter(Boolean)
    .join(" ");

  return href ? (
    <Link className={cardClassName} to={href}>
      {content}
    </Link>
  ) : (
    <article className={cardClassName}>{content}</article>
  );
}
