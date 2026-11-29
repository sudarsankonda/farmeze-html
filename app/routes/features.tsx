import {
  ArrowRight,
  BookOpen,
  Check,
  CloudSun,
  Leaf,
  ScanSearch,
  Sprout,
  Store,
} from "lucide-react";
import type { LinksFunction, MetaFunction } from "react-router";
import { Link } from "react-router";
import { buttonClassName } from "../components/common/Button";
import { Container } from "../components/common/Container";
import { FeatureCard } from "../components/common/FeatureCard";
import { ImageWithFallback } from "../components/common/ImageWithFallback";
import { SectionHeading } from "../components/common/SectionHeading";

const description =
  "Explore FarmEZE features for agricultural product discovery, crop guidance, weather information and practical farming knowledge.";

export const meta: MetaFunction = () => [
  {
    title: "FarmEZE Features – Marketplace, Crop Doctor and Weather",
  },
  { name: "description", content: description },
  {
    property: "og:title",
    content: "FarmEZE Features – Marketplace, Crop Doctor and Weather",
  },
  { property: "og:description", content: description },
  { property: "og:type", content: "website" },
  { property: "og:url", content: "https://farmeze.in/features/" },
  {
    property: "og:image",
    content: "https://farmeze.in/assets/images/farmer-field.webp",
  },
  {
    property: "og:image:alt",
    content: "A farmer working among healthy green paddy crops",
  },
  { name: "twitter:card", content: "summary_large_image" },
];

export const links: LinksFunction = () => [
  { rel: "canonical", href: "https://farmeze.in/features/" },
];

const features = [
  {
    title: "Discover the Agricultural Marketplace",
    eyebrow: "Marketplace",
    icon: Store,
    description:
      "Find a more direct way to explore agricultural products and make connections across the farming community.",
    points: [
      "Farmers and sellers can list agricultural products.",
      "Buyers can discover products relevant to their needs.",
      "Buyers and sellers can connect through the platform.",
      "Product discovery is designed to feel simpler and more accessible.",
    ],
    image: "/assets/images/produce-market.webp",
    imageAlt: "A colorful vegetable stall at a street market in Delhi",
    note: undefined,
  },
  {
    title: "Understand Your Crops Better",
    eyebrow: "Crop Doctor",
    icon: ScanSearch,
    description:
      "Crop Doctor is a platform capability for exploring crop problem identification and agricultural guidance.",
    points: [
      "Learn about potential crop issues and what to look for.",
      "Explore agricultural guidance to support understanding.",
      "Use it as a starting point for informed conversations and next steps.",
    ],
    image: "/assets/images/crop-inspection.webp",
    imageAlt: "A farmer carefully examining plants in a green plantation",
    note:
      "This website does not diagnose crop diseases. Guidance is not a guaranteed diagnosis or treatment recommendation.",
  },
  {
    title: "Stay Informed About Weather",
    eyebrow: "Weather information",
    icon: CloudSun,
    description:
      "Weather awareness can help farmers consider conditions as they plan and make day-to-day decisions.",
    points: [
      "Consider weather information alongside field activities.",
      "Use conditions as one input to agricultural planning.",
      "Bring weather awareness into a broader set of farming resources.",
    ],
    image: "/assets/images/weather-fields.webp",
    imageAlt: "Green agricultural fields beneath a cloudy sky",
    note:
      "No live forecast, rainfall value or current weather observation is shown on this page.",
  },
] as const;

const summaryCards = [
  {
    title: "Marketplace",
    description:
      "Discover agricultural products and connect buyers with sellers.",
    icon: Store,
  },
  {
    title: "Crop Doctor",
    description:
      "Explore crop problem identification and agricultural guidance.",
    icon: Sprout,
  },
  {
    title: "Weather",
    description:
      "Consider weather information as part of farm planning.",
    icon: CloudSun,
  },
  {
    title: "Agricultural Information",
    description:
      "Make practical farming knowledge and crop information more accessible.",
    icon: BookOpen,
  },
] as const;

export default function Features() {
  return (
    <div className="content-page features-page">
      <section aria-labelledby="features-hero-title" className="content-hero">
        <Container className="content-hero__inner">
          <div className="content-hero__copy">
            <p className="content-hero__eyebrow">
              <Leaf aria-hidden="true" size={16} />
              The FarmEZE platform
            </p>
            <h1 className="content-hero__title" id="features-hero-title">
              Everything Connected to Farming
            </h1>
            <p className="content-hero__description">
              Discover how FarmEZE brings agricultural marketplace connections,
              crop guidance and useful farming information together.
            </p>
            <div className="content-hero__actions">
              <Link
                className={buttonClassName({ size: "large" })}
                to="#feature-summary"
              >
                Explore capabilities{" "}
                <ArrowRight aria-hidden="true" size={18} />
              </Link>
              <Link
                className={buttonClassName({
                  variant: "outline",
                  size: "large",
                })}
                to="/about/"
              >
                About FarmEZE
              </Link>
            </div>
          </div>
          <div className="content-hero__visual">
            <ImageWithFallback
              alt="A farmer working among healthy green paddy crops"
              className="content-hero__image"
              height={1000}
              fetchPriority="high"
              loading="eager"
              src="/assets/images/farmer-field.webp"
              width={1200}
            />
            <div className="content-hero__image-note">
              <span aria-hidden="true" className="content-hero__image-icon">
                <Sprout size={19} />
              </span>
              <span>
                <strong>Tools for agriculture</strong>
                <small>Connections, guidance and useful information</small>
              </span>
            </div>
          </div>
        </Container>
      </section>

      <section aria-label="FarmEZE features" className="feature-details">
        <Container>
          {features.map(
            (
              {
                description: featureDescription,
                eyebrow,
                icon: Icon,
                image,
                imageAlt,
                note,
                points,
                title,
              },
              index,
            ) => (
              <article
                className={`feature-detail${index % 2 === 1 ? " feature-detail--reverse" : ""}`}
                key={title}
              >
                <div className="feature-detail__copy">
                  <p className="feature-detail__eyebrow">
                    <Icon aria-hidden="true" size={18} />
                    {eyebrow}
                  </p>
                  <h2>{title}</h2>
                  <p className="feature-detail__description">
                    {featureDescription}
                  </p>
                  <ul className="feature-detail__points">
                    {points.map((point) => (
                      <li key={point}>
                        <Check aria-hidden="true" size={18} />
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                  {note ? (
                    <p className="feature-detail__note">{note}</p>
                  ) : null}
                </div>
                <div className="feature-detail__visual">
                  <ImageWithFallback
                    alt={imageAlt}
                    className="feature-detail__image"
                    height={1000}
                    src={image}
                    width={1320}
                  />
                </div>
              </article>
            ),
          )}

          <article className="feature-detail feature-detail--information">
            <div className="feature-detail__copy">
              <p className="feature-detail__eyebrow">
                <BookOpen aria-hidden="true" size={18} />
                Agricultural information
              </p>
              <h2>Learn and Grow with Agricultural Information</h2>
              <p className="feature-detail__description">
                Accessible agricultural knowledge, practical farming guidance
                and crop-related information can help people make more informed
                decisions throughout the growing journey.
              </p>
              <ul className="feature-detail__points">
                <li>
                  <Check aria-hidden="true" size={18} />
                  <span>Keep useful farming knowledge easier to approach.</span>
                </li>
                <li>
                  <Check aria-hidden="true" size={18} />
                  <span>Explore practical guidance relevant to crops and farming.</span>
                </li>
                <li>
                  <Check aria-hidden="true" size={18} />
                  <span>Build a stronger foundation for learning and growth.</span>
                </li>
              </ul>
              <p className="feature-detail__note">
                FarmEZE is being developed; this page does not represent an
                existing article library.
              </p>
            </div>
            <div
              aria-label="Illustration of accessible agricultural information"
              className="feature-information-art"
              role="img"
            >
              <div className="feature-information-art__sheet">
                <span className="feature-information-art__icon">
                  <BookOpen aria-hidden="true" size={30} />
                </span>
                <span className="feature-information-art__line" />
                <span className="feature-information-art__line feature-information-art__line--short" />
                <span className="feature-information-art__tag">
                  Practical knowledge
                </span>
              </div>
              <Leaf
                aria-hidden="true"
                className="feature-information-art__leaf"
                size={76}
                strokeWidth={1.2}
              />
            </div>
          </article>
        </Container>
      </section>

      <section
        aria-labelledby="feature-summary-title"
        className="feature-summary"
        id="feature-summary"
      >
        <Container>
          <SectionHeading
            align="center"
            description="A set of agriculture-focused capabilities designed to bring useful connections and resources closer together."
            eyebrow="A connected platform"
            id="feature-summary-title"
            title="One Place for Practical Farming Support"
          />
          <div className="feature-summary__grid">
            {summaryCards.map((card) => (
              <FeatureCard key={card.title} {...card} />
            ))}
          </div>
        </Container>
      </section>

      <section aria-labelledby="features-cta-title" className="page-cta">
        <Container className="page-cta__inner">
          <div>
            <p className="page-cta__eyebrow">Explore FarmEZE</p>
            <h2 id="features-cta-title">Explore FarmEZE</h2>
            <p>
              Get to know the platform and its vision for a more connected
              agricultural community.
            </p>
          </div>
          <Link
            className={buttonClassName({
              variant: "secondary",
              size: "large",
            })}
            to="/#home-app-title"
          >
            Discover FarmEZE <ArrowRight aria-hidden="true" size={18} />
          </Link>
        </Container>
      </section>
    </div>
  );
}
