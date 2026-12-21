import {
  ArrowRight,
  CalendarDays,
  CloudSun,
  GraduationCap,
  Leaf,
  ScanSearch,
  Smartphone,
  Sprout,
  Store,
  Wrench,
} from "lucide-react";
import type { LinksFunction, MetaFunction } from "react-router";
import { Link } from "react-router";
import { buttonClassName } from "../components/common/Button";
import { Container } from "../components/common/Container";
import { SectionHeading } from "../components/common/SectionHeading";

const description =
  "FarmEZE connects farmers with agricultural products, crop resources, weather information, farming services and educational opportunities through one digital platform.";

export const meta: MetaFunction = () => [
  { title: "FarmEZE | Everything for Farming, in One Place" },
  { name: "description", content: description },
  { property: "og:title", content: "FarmEZE | Everything for Farming, in One Place" },
  { property: "og:description", content: description },
  { property: "og:type", content: "website" },
  { property: "og:url", content: "https://farmeze.in/" },
  {
    property: "og:image",
    content: "https://farmeze.in/assets/images/farmer-field.webp",
  },
  {
    property: "og:image:alt",
    content: "An Indian farmer working among healthy green paddy crops",
  },
  { name: "twitter:card", content: "summary_large_image" },
];

export const links: LinksFunction = () => [
  { rel: "canonical", href: "https://farmeze.in/" },
];

const features = [
  {
    title: "Marketplace",
    description:
      "Discover agricultural products and connect with sellers through the FarmEZE marketplace.",
    availability: "Better Pricing",
    icon: Store,
  },
  {
    title: "Crop Doctor",
    description:
      "Explore crop health information, visual guides and resources to better understand common crop problems.",
    availability: "Crop Health",
    icon: ScanSearch,
  },
  {
    title: "Weather",
    description:
      "Access agricultural weather information to stay informed about conditions that matter to your farm.",
    availability: "Weather Updates",
    icon: CloudSun,
  },
  {
    title: "Farm Services",
    description:
      "Find information and contact options for agricultural services and support for your farming needs.",
    availability: "Farm Support",
    icon: Wrench,
  },
  {
    title: "Learn",
    description:
      "Expand your farming knowledge with educational content, practical insights and agricultural learning resources.",
    availability: "Agricultural Education",
    icon: GraduationCap,
  },
  {
    title: "Farm Events",
    description:
      "Discover farming events, activities and opportunities to connect with the agricultural community.",
    availability: "Socialize & Connect",
    icon: CalendarDays,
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
              Everything you need for farming, <span>in one place.</span>
            </h1>
            <p className="home-hero__description">
              FarmEZE connects farmers with agricultural products, crop
              resources, weather information, farming services and educational
              opportunities through one digital platform.
            </p>
            <div className="home-actions">
              <Link className={buttonClassName({ size: "large" })} to="/login/">
                Get Started <ArrowRight aria-hidden="true" size={18} />
              </Link>
              <a
                className={buttonClassName({ variant: "outline", size: "large" })}
                href="#farm-eze-features"
              >
                Explore Features
              </a>
            </div>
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
                <strong>For everyday farming</strong>
                <small>Discover, learn and connect</small>
              </span>
            </div>
          </div>
        </Container>
      </section>

      <section
        aria-labelledby="farm-eze-features-title"
        className="home-section home-features"
        id="farm-eze-features"
      >
        <Container>
          <SectionHeading
            align="center"
            description="Explore practical tools and information for your farm."
            eyebrow="FarmEZE features"
            id="farm-eze-features-title"
            title="Tools and information for farming"
          />
          <div className="home-feature-grid home-feature-grid--six">
            {features.map(({ availability, description: featureDescription, icon: Icon, title }) => (
              <article className="home-feature-card" key={title}>
                <span aria-hidden="true" className="feature-card__icon">
                  <Icon size={24} strokeWidth={1.8} />
                </span>
                <h3>{title}</h3>
                <p>{featureDescription}</p>
                <span className="home-feature-card__status">{availability}</span>
              </article>
            ))}
          </div>
        </Container>
      </section>

      <section
        aria-labelledby="home-experience-title"
        className="home-section home-app"
        id="experience-farmeze"
      >
        <Container className="home-app__grid">
          <div className="home-app__copy">
            <p className="home-eyebrow">
              <Smartphone aria-hidden="true" size={17} />
              Accessible wherever you work
            </p>
            <h2 id="home-experience-title">FarmEZE, wherever you farm.</h2>
            <p>
              Access FarmEZE through the web and stay connected with your
              farming resources.
            </p>
            <div className="home-app__actions">
              <Link
                className={buttonClassName({ size: "large" })}
                to="/login/"
              >
                Web Login <ArrowRight aria-hidden="true" size={18} />
              </Link>
            </div>
          </div>
          <div className="home-app__visual">
            <img
              alt="A person holding a mobile phone while standing in a green wheat field"
              className="home-app__image"
              height={1300}
              loading="lazy"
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

      <section
        aria-labelledby="about-farmeze-title"
        className="home-section home-about"
        id="about-farmeze"
      >
        <Container className="home-about__inner">
          <div>
            <SectionHeading
              eyebrow="About FarmEZE"
              id="about-farmeze-title"
              title="Supporting a more connected farming community"
            />
          </div>
          <div className="home-about__copy">
            <p>
              FarmEZE aims to make useful agricultural resources easier to
              discover and access. Our vision is to bring farmers, agricultural
              products, knowledge and services closer together through digital
              technology.
            </p>
          </div>
        </Container>
      </section>
    </div>
  );
}
