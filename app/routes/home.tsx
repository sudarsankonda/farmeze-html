import {
  ArrowRight,
  BookOpen,
  CloudSun,
  Handshake,
  Leaf,
  Smartphone,
  Sprout,
  Store,
} from "lucide-react";
import type { LinksFunction, MetaFunction } from "react-router";
import { Link } from "react-router";
import { Container } from "../components/common/Container";
import { FeatureCard } from "../components/common/FeatureCard";
import { ImageWithFallback } from "../components/common/ImageWithFallback";
import { SectionHeading } from "../components/common/SectionHeading";
import { buttonClassName } from "../components/common/Button";

const description =
  "Discover FarmEZE, an agriculture technology platform connecting farmers with agricultural marketplace opportunities, crop guidance and useful farming information.";

export const meta: MetaFunction = () => [
  { title: "FarmEZE – Smart Agriculture Platform for Farmers" },
  { name: "description", content: description },
  { property: "og:title", content: "FarmEZE – Smart Agriculture Platform for Farmers" },
  { property: "og:description", content: description },
  { property: "og:type", content: "website" },
  { property: "og:url", content: "https://farmeze.in/" },
  {
    property: "og:image",
    content: "https://farmeze.in/assets/images/farmer-field.webp",
  },
  {
    property: "og:image:alt",
    content: "An Indian farmer working in a lush green paddy field",
  },
  { name: "twitter:card", content: "summary_large_image" },
];

export const links: LinksFunction = () => [
  { rel: "canonical", href: "https://farmeze.in/" },
];

const featureCards = [
  {
    title: "Agricultural Marketplace",
    description:
      "Discover agricultural products, list products for sale, and connect with buyers or sellers.",
    icon: Store,
    image: "/assets/images/produce-market.webp",
    alt: "Fresh produce displayed at a street market in Delhi",
    width: 1320,
    height: 1000,
  },
  {
    title: "Crop Doctor",
    description:
      "Explore crop problem identification and agricultural guidance to better understand concerns in the field.",
    icon: Sprout,
    image: "/assets/images/crop-inspection.webp",
    alt: "A farmer inspecting coffee plants in a lush green plantation",
    width: 1100,
    height: 900,
  },
  {
    title: "Weather",
    description:
      "Use weather information to inform day-to-day farm planning and decisions about field activities.",
    icon: CloudSun,
    image: "/assets/images/weather-fields.webp",
    alt: "Green agricultural fields beneath a cloudy sky",
    width: 1200,
    height: 1000,
  },
] as const;

const benefits = [
  {
    title: "Agriculture-focused",
    description:
      "A digital platform shaped around agricultural work and the people behind it.",
    icon: Sprout,
  },
  {
    title: "Product connections",
    description:
      "A place for agricultural buyers and sellers to discover ways to connect.",
    icon: Handshake,
  },
  {
    title: "Useful information",
    description:
      "Farming resources and guidance brought together in one accessible place.",
    icon: BookOpen,
  },
  {
    title: "Designed with farmers in mind",
    description:
      "Practical technology intended to support the needs of farming communities.",
    icon: Leaf,
  },
] as const;

export default function Home() {
  return (
    <div className="home-page">
      <section aria-labelledby="home-hero-title" className="home-hero">
        <Container className="home-hero__inner">
          <div className="home-hero__copy">
            <p className="home-eyebrow">
              <span aria-hidden="true" className="home-eyebrow__mark">
                <Leaf size={16} />
              </span>
              Agriculture, connected
            </p>
            <h1 className="home-hero__title" id="home-hero-title">
              Smart Farming{" "}
              <br />
              Starts <span>Here</span>
            </h1>
            <p className="home-hero__description">
              FarmEZE brings agricultural marketplace connections, crop
              guidance and useful farming information together in one platform.
            </p>
            <div className="home-actions">
              <Link
                className={buttonClassName({ size: "large" })}
                to="/features/"
              >
                Explore Features <ArrowRight aria-hidden="true" size={18} />
              </Link>
              <Link
                className={buttonClassName({
                  variant: "outline",
                  size: "large",
                })}
                to="/about/"
              >
                Discover FarmEZE
              </Link>
            </div>
            <p className="home-hero__note">
              Built around the people and work behind agriculture.
            </p>
          </div>
          <div className="home-hero__visual">
            <img
              alt="An Indian farmer working among healthy green paddy crops"
              className="home-hero__image"
              decoding="async"
              fetchPriority="high"
              height={1000}
              src="/assets/images/farmer-field.webp"
              width={1200}
            />
            <div className="home-hero__image-note">
              <span aria-hidden="true" className="home-hero__image-icon">
                <Sprout size={19} />
              </span>
              <span>
                <strong>Rooted in agriculture</strong>
                <small>Made for a more connected farming community</small>
              </span>
            </div>
          </div>
        </Container>
      </section>

      <section
        aria-labelledby="home-intro-title"
        className="home-section home-intro"
      >
        <Container className="home-intro__grid">
          <div className="home-intro__visual">
            <ImageWithFallback
              alt="A farmer tending rice fields in India"
              className="home-intro__image"
              height={1680}
              src="/assets/images/farmer-paddy.webp"
              width={1440}
            />
            <span className="home-intro__image-label">
              A platform for agriculture
            </span>
          </div>
          <div className="home-intro__copy">
            <SectionHeading
              description="FarmEZE aims to bring agricultural resources, product connections and digital farming assistance into one accessible platform."
              eyebrow="Introducing FarmEZE"
              id="home-intro-title"
              title="Technology That Works for Farmers"
            />
            <p className="home-body-copy">
              From finding agricultural products to exploring crop guidance and
              useful farming information, FarmEZE is designed to make digital
              resources feel closer to everyday agricultural needs.
            </p>
            <Link className="home-text-link" to="/about/">
              Get to know FarmEZE <ArrowRight aria-hidden="true" size={17} />
            </Link>
          </div>
        </Container>
      </section>

      <section
        aria-labelledby="home-features-title"
        className="home-section home-features"
      >
        <Container>
          <SectionHeading
            align="center"
            description="Explore practical digital tools and information for different parts of the agricultural journey."
            eyebrow="What you can explore"
            id="home-features-title"
            title="Everything Connected to Farming"
          />
          <div className="home-feature-grid">
            {featureCards.map((feature) => (
              <article className="home-feature" key={feature.title}>
                <ImageWithFallback
                  alt={feature.alt}
                  className="home-feature__image"
                  height={feature.height}
                  src={feature.image}
                  width={feature.width}
                />
                <FeatureCard
                  className="home-feature__content"
                  description={feature.description}
                  href="/features/"
                  icon={feature.icon}
                  title={feature.title}
                />
              </article>
            ))}
          </div>
        </Container>
      </section>

      <section
        aria-labelledby="home-market-title"
        className="home-section home-promotion home-market"
      >
        <Container className="home-promotion__grid">
          <div className="home-promotion__copy">
            <SectionHeading
              description="FarmEZE brings agricultural buyers and sellers closer through product discovery and seller listings, helping people find relevant connections."
              eyebrow="A marketplace for agriculture"
              id="home-market-title"
              title="Connect. Discover. Trade."
            />
            <ul className="home-check-list">
              <li>
                <Store aria-hidden="true" size={19} />
                Discover agricultural products
              </li>
              <li>
                <Leaf aria-hidden="true" size={19} />
                List products for sale
              </li>
              <li>
                <Handshake aria-hidden="true" size={19} />
                Bring buyers and sellers together
              </li>
            </ul>
            <Link
              className={buttonClassName({ size: "large" })}
              to="/features/"
            >
              Explore marketplace features{" "}
              <ArrowRight aria-hidden="true" size={18} />
            </Link>
          </div>
          <div className="home-promotion__visual">
            <ImageWithFallback
              alt="Fresh produce displayed at a street market in Delhi"
              className="home-promotion__image"
              height={1000}
              src="/assets/images/produce-market.webp"
              width={1320}
            />
            <div className="home-image-caption">
              <span aria-hidden="true" className="home-image-caption__icon">
                <Store size={18} />
              </span>
              Agricultural products and people, in one connected space
            </div>
          </div>
        </Container>
      </section>

      <section
        aria-labelledby="home-crop-title"
        className="home-section home-promotion home-crop"
      >
        <Container className="home-promotion__grid home-promotion__grid--reverse">
          <div className="home-promotion__copy">
            <SectionHeading
              description="Crop Doctor introduces a way to explore crop problem identification and agricultural guidance, helping farmers better understand what they may be seeing in the field."
              eyebrow="Crop Doctor"
              id="home-crop-title"
              title="Understand Your Crop Better"
            />
            <p className="home-body-copy">
              It is a starting point for learning about crop concerns and
              finding relevant guidance—not a substitute for expert assessment
              or a promise of an online diagnosis.
            </p>
            <Link
              className={buttonClassName({ variant: "outline", size: "large" })}
              to="/features/"
            >
              Explore Crop Doctor{" "}
              <ArrowRight aria-hidden="true" size={18} />
            </Link>
          </div>
          <div className="home-promotion__visual home-crop__visual">
            <ImageWithFallback
              alt="A farmer inspecting coffee plants in a lush green plantation"
              className="home-promotion__image"
              height={900}
              src="/assets/images/crop-inspection.webp"
              width={1100}
            />
            <div className="home-image-caption">
              <span aria-hidden="true" className="home-image-caption__icon">
                <Sprout size={18} />
              </span>
              Attentive observation is part of understanding crop health
            </div>
          </div>
        </Container>
      </section>

      <section
        aria-labelledby="home-weather-title"
        className="home-section home-promotion home-weather"
      >
        <Container className="home-promotion__grid">
          <div className="home-promotion__copy">
            <SectionHeading
              description="Weather awareness can help farmers think ahead about field work, irrigation and other day-to-day activities."
              eyebrow="Weather information"
              id="home-weather-title"
              title="Plan Your Farming with Weather Information"
            />
            <p className="home-body-copy">
              FarmEZE brings weather information into the wider picture of
              farming resources. This page does not display live forecasts.
            </p>
            <Link
              className={buttonClassName({ variant: "outline", size: "large" })}
              to="/features/"
            >
              Explore Weather Features{" "}
              <ArrowRight aria-hidden="true" size={18} />
            </Link>
          </div>
          <div className="home-promotion__visual home-weather__visual">
            <ImageWithFallback
              alt="Green fields beneath a cloudy sky"
              className="home-promotion__image"
              height={1000}
              src="/assets/images/weather-fields.webp"
              width={1200}
            />
            <div className="home-image-caption">
              <span aria-hidden="true" className="home-image-caption__icon">
                <CloudSun size={18} />
              </span>
              Weather awareness for everyday farm planning
            </div>
          </div>
        </Container>
      </section>

      <section
        aria-labelledby="home-benefits-title"
        className="home-section home-benefits"
      >
        <Container>
          <SectionHeading
            align="center"
            description="A thoughtful mix of connections, resources and digital assistance for the agricultural community."
            eyebrow="Why FarmEZE"
            id="home-benefits-title"
            title="Built Around Agricultural Needs"
          />
          <div className="home-benefit-grid">
            {benefits.map(({ description: benefitDescription, icon: Icon, title }) => (
              <article className="home-benefit" key={title}>
                <span aria-hidden="true" className="home-benefit__icon">
                  <Icon size={23} strokeWidth={1.8} />
                </span>
                <h3>{title}</h3>
                <p>{benefitDescription}</p>
              </article>
            ))}
          </div>
        </Container>
      </section>

      <section
        aria-labelledby="home-app-title"
        className="home-section home-app"
      >
        <Container className="home-app__grid">
          <div className="home-app__copy">
            <p className="home-eyebrow">
              <Smartphone aria-hidden="true" size={17} />
              FarmEZE for Android
            </p>
            <h2 id="home-app-title">Take FarmEZE with You</h2>
            <p>
              The FarmEZE Android application brings the platform’s
              agriculture-focused experience to mobile. Its official Google
              Play listing is not available yet.
            </p>
            <span className="home-app__availability">
              Coming Soon on Google Play
            </span>
          </div>
          <div className="home-app__visual">
            <ImageWithFallback
              alt="A person holding a smartphone while standing in a green wheat field"
              className="home-app__image"
              height={1300}
              src="/assets/images/farmer-mobile.webp"
              width={1000}
            />
            <div className="home-app__image-note">
              <Smartphone aria-hidden="true" size={18} />
              <span>FarmEZE on the go</span>
            </div>
          </div>
        </Container>
      </section>

      <section aria-labelledby="home-cta-title" className="home-final-cta">
        <Container className="home-final-cta__inner">
          <div>
            <p className="home-final-cta__eyebrow">Explore FarmEZE</p>
            <h2 id="home-cta-title">Let&apos;s Make Farming More Connected</h2>
            <p>
              Discover how FarmEZE brings agricultural tools, information and
              opportunities together.
            </p>
          </div>
          <Link
            className={buttonClassName({
              variant: "secondary",
              size: "large",
            })}
            to="/features/"
          >
            Explore Features <ArrowRight aria-hidden="true" size={18} />
          </Link>
        </Container>
      </section>
    </div>
  );
}
