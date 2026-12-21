import { Link } from "react-router";
import { Container } from "../common/Container";

export function Footer() {
  return (
    <footer className="site-footer">
      <Container>
        <nav aria-label="Footer legal links" className="site-footer__links">
          <Link to="/privacy-policy/">Privacy Policy</Link>
          <Link to="/terms/">Terms &amp; Conditions</Link>
        </nav>

        <div className="site-footer__bottom">
          <p>© 2026 FarmEZE. All rights reserved.</p>
        </div>
      </Container>
    </footer>
  );
}
