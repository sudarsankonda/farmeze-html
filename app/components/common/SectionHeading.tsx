import type { ReactNode } from "react";

interface SectionHeadingProps {
  title: string;
  description?: ReactNode;
  eyebrow?: string;
  align?: "left" | "center";
  className?: string;
  id?: string;
}

export function SectionHeading({
  title,
  description,
  eyebrow,
  align = "left",
  className,
  id,
}: SectionHeadingProps) {
  return (
    <div
      className={[
        "section-heading",
        `section-heading--${align}`,
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {eyebrow ? <p className="section-heading__eyebrow">{eyebrow}</p> : null}
      <h2 className="section-heading__title" id={id}>
        {title}
      </h2>
      {description ? (
        <div className="section-heading__description">{description}</div>
      ) : null}
    </div>
  );
}
