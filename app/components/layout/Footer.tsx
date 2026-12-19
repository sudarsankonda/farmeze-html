import { Link } from "react-router";
import { Container } from "../common/Container";

const footerNavigation = [
  { label: "Features", to: "/features/" },
  { label: "About Us", to: "/about/" },
  { label: "Contact", to: "/contact/" },
  { label: "Privacy Policy", to: "/privacy-policy/" },
  { label: "Terms and Conditions", to: "/terms/" },
] as const;

export function Footer() {
  return (
    <footer className="site-footer">
      <Container>
        <div className="site-footer__main">
          <div className="site-footer__about">
            <Link aria-label="FarmEZE home" className="brand" to="/">
              Farm<span className="brand__accent">EZE</span>
            </Link>
            <p>
              Practical digital tools for a more connected agricultural
              community.
            </p>
            <a
              className="site-footer__email"
              href="mailto:admin.farmeze@gmail.com"
            >
              admin.farmeze@gmail.com
            </a>
          </div>

          <nav aria-label="Footer navigation" className="site-footer__links">
            <h2 className="site-footer__heading">Explore</h2>
            {footerNavigation.map(({ label, to }) => (
              <Link key={to} to={to}>
                {label}
              </Link>
            ))}
          </nav>
        </div>

        <div className="site-footer__bottom">
          <p>© {new Date().getFullYear()} FarmEZE. All rights reserved.</p>
        </div>
      </Container>
    </footer>
  );
}
