import {
  Accessibility,
  ArrowRight,
  Compass,
  Heart,
  Lightbulb,
  MapPin,
  RefreshCw,
  Sprout,
} from "lucide-react";
import type { LinksFunction, MetaFunction } from "react-router";
import { Link } from "react-router";
import { buttonClassName } from "../components/common/Button";
import { Container } from "../components/common/Container";
import { ImageWithFallback } from "../components/common/ImageWithFallback";
import { SectionHeading } from "../components/common/SectionHeading";

const description =
  "Learn about FarmEZE's mission to make agricultural tools, information and connections more accessible to the farming community.";

export const meta: MetaFunction = () => [
  {
    title: "About FarmEZE – Building a Connected Agricultural Platform",
  },
  { name: "description", content: description },
  {
    property: "og:title",
    content: "About FarmEZE – Building a Connected Agricultural Platform",
  },
  { property: "og:description", content: description },
  { property: "og:type", content: "website" },
  { property: "og:url", content: "https://farmeze.in/about/" },
  {
    property: "og:image",
    content: "https://farmeze.in/assets/images/farmer-paddy.webp",
  },
  {
    property: "og:image:alt",
    content: "A farmer tending crops in a green paddy field",
  },
  { name: "twitter:card", content: "summary_large_image" },
];

export const links: LinksFunction = () => [
  { rel: "canonical", href: "https://farmeze.in/about/" },
];

const values = [
  {
    title: "Farmer-focused thinking",
    description:
      "Keep the real needs and experiences of farming communities at the centre.",
    icon: Heart,
  },
  {
    title: "Practical technology",
    description:
      "Build useful digital tools that connect to everyday agricultural needs.",
    icon: Lightbulb,
  },
  {
    title: "Accessibility",
    description:
      "Make agricultural resources and connections easier to approach.",
    icon: Accessibility,
  },
  {
    title: "Continuous improvement",
    description:
      "Learn, listen and keep improving the platform over time.",
    icon: RefreshCw,
  },
] as const;

export default function About() {
  return (
    <div className="content-page about-page">
      <section aria-labelledby="about-hero-title" className="content-hero">
        <Container className="content-hero__inner">
          <div className="content-hero__copy">
            <p className="content-hero__eyebrow">
              <Sprout aria-hidden="true" size={16} />
              About FarmEZE
            </p>
            <h1 className="content-hero__title" id="about-hero-title">
              Technology with Agriculture at Its Heart
            </h1>
            <p className="content-hero__description">
              FarmEZE is being developed to make agricultural tools,
              information and connections more accessible to the farming
              community.
            </p>
            <div className="content-hero__actions">
              <Link
                className={buttonClassName({ size: "large" })}
                to="/features/"
              >
                Explore our features{" "}
                <ArrowRight aria-hidden="true" size={18} />
              </Link>
            </div>
          </div>
          <div className="content-hero__visual">
            <ImageWithFallback
              alt="A farmer tending crops in a green paddy field"
              className="content-hero__image"
              height={1680}
              fetchPriority="high"
              loading="eager"
              src="/assets/images/farmer-paddy.webp"
              width={1440}
            />
            <div className="content-hero__image-note">
              <span aria-hidden="true" className="content-hero__image-icon">
                <Heart size={19} />
              </span>
              <span>
                <strong>Agriculture at the heart</strong>
                <small>Built around the needs of the farming community</small>
              </span>
            </div>
          </div>
        </Container>
      </section>

      <section aria-labelledby="about-story-title" className="about-story">
        <Container className="about-story__grid">
          <div>
            <SectionHeading
              description="Agriculture depends on knowledge, access and relationships. Digital tools can help bring these closer to the people and businesses who need them."
              eyebrow="Our story"
              id="about-story-title"
              title="Bringing Useful Connections Closer"
            />
            <p className="about-story__body">
              Farmers and agricultural businesses need better access to useful
              information and meaningful connections. FarmEZE aims to bring
              agricultural product discovery, crop guidance and farming
              information together through technology—making digital resources
              more accessible to the wider farming community.
            </p>
          </div>
          <aside aria-label="What FarmEZE aims to bring together" className="about-story__panel">
            <div className="about-story__panel-heading">
              <span aria-hidden="true">
                <Compass size={22} />
              </span>
              <h2>What we’re bringing together</h2>
            </div>
            <ul>
              <li>
                <MapPin aria-hidden="true" size={18} />
                <span>Agricultural product connections</span>
              </li>
              <li>
                <Sprout aria-hidden="true" size={18} />
                <span>Crop guidance and information</span>
              </li>
              <li>
                <Heart aria-hidden="true" size={18} />
                <span>A more accessible digital experience</span>
              </li>
            </ul>
          </aside>
        </Container>
      </section>

      <section aria-label="Our mission and vision" className="about-purpose">
        <Container className="about-purpose__grid">
          <article className="about-purpose__card">
            <span aria-hidden="true" className="about-purpose__icon">
              <Sprout size={24} />
            </span>
            <p className="about-purpose__eyebrow">Our mission</p>
            <h2>Making Agriculture More Connected</h2>
            <p>
              Build a practical and accessible agriculture technology platform
              that brings useful tools, information and connections closer to
              the farming community.
            </p>
          </article>
          <article className="about-purpose__card about-purpose__card--vision">
            <span aria-hidden="true" className="about-purpose__icon">
              <Compass size={24} />
            </span>
            <p className="about-purpose__eyebrow">Our vision</p>
            <h2>A More Connected Agricultural Ecosystem</h2>
            <p>
              Support a future where farmers and agricultural businesses can
              access helpful resources and connect more easily through
              technology.
            </p>
          </article>
        </Container>
      </section>

      <section aria-labelledby="about-focus-title" className="about-focus">
        <Container className="about-focus__inner">
          <div className="about-focus__copy">
            <SectionHeading
              description="FarmEZE’s initial geographical focus is Andhra Pradesh and Telangana."
              eyebrow="Our focus"
              id="about-focus-title"
              title="Starting with Our Farming Communities"
            />
            <p>
              This regional focus guides our work as FarmEZE develops. It does
              not represent a claim of current operational coverage across
              either state.
            </p>
          </div>
          <div aria-label="Initial focus regions" className="about-focus__regions">
            <div>
              <MapPin aria-hidden="true" size={20} />
              <span>Andhra Pradesh</span>
            </div>
            <div>
              <MapPin aria-hidden="true" size={20} />
              <span>Telangana</span>
            </div>
          </div>
        </Container>
      </section>

      <section aria-labelledby="about-values-title" className="about-values">
        <Container>
          <SectionHeading
            align="center"
            description="The principles that guide how we think about agriculture technology."
            eyebrow="Our values"
            id="about-values-title"
            title="Grounded in What Matters"
          />
          <div className="about-values__grid">
            {values.map(({ description: valueDescription, icon: Icon, title }) => (
              <article className="about-value" key={title}>
                <span aria-hidden="true" className="about-value__icon">
                  <Icon size={22} strokeWidth={1.8} />
                </span>
                <h3>{title}</h3>
                <p>{valueDescription}</p>
              </article>
            ))}
          </div>
        </Container>
      </section>

      <section aria-labelledby="about-cta-title" className="page-cta">
        <Container className="page-cta__inner">
          <div>
            <p className="page-cta__eyebrow">Discover the platform</p>
            <h2 id="about-cta-title">See What FarmEZE Is Building</h2>
            <p>
              Explore the capabilities designed to bring agriculture tools and
              connections together.
            </p>
          </div>
          <Link
            className={buttonClassName({
              variant: "secondary",
              size: "large",
            })}
            to="/features/"
          >
            Explore FarmEZE features{" "}
            <ArrowRight aria-hidden="true" size={18} />
          </Link>
        </Container>
      </section>
    </div>
  );
}
