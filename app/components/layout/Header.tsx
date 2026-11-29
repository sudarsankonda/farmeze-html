import { Menu, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router";
import { buttonClassName } from "../common/Button";
import { Container } from "../common/Container";

const appInformationPath = "/contact/";

const navigationLinks = [
  { label: "Home", to: "/", end: true },
  { label: "Features", to: "/features/" },
  { label: "About Us", to: "/about/" },
  { label: "Contact", to: "/contact/" },
] as const;

function isNavigationLinkActive(pathname: string, to: string, end: boolean) {
  const normalize = (path: string) => path.replace(/\/+$/, "") || "/";
  const currentPath = normalize(pathname);
  const targetPath = normalize(to);

  return end
    ? currentPath === targetPath
    : currentPath === targetPath || currentPath.startsWith(`${targetPath}/`);
}

export function Header() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const { pathname } = useLocation();

  useEffect(() => {
    if (!isMenuOpen) {
      return;
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsMenuOpen(false);
        menuButtonRef.current?.focus();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isMenuOpen]);

  function closeMenu() {
    setIsMenuOpen(false);
  }

  return (
    <header className="site-header">
      <Container className="site-header__inner">
        <Link
          aria-label="FarmEZE home"
          className="brand"
          onClick={closeMenu}
          to="/"
        >
          Farm<span className="brand__accent">EZE</span>
        </Link>

        <nav
          aria-label="Main navigation"
          className={`site-nav${isMenuOpen ? " site-nav--open" : ""}`}
          id="primary-navigation"
        >
          {navigationLinks.map(({ label, to, ...options }) => {
            const isActive = isNavigationLinkActive(
              pathname,
              to,
              "end" in options ? options.end : false,
            );

            return (
              <Link
                aria-current={isActive ? "page" : undefined}
                className={`site-nav__link${isActive ? " site-nav__link--active" : ""}`}
                key={to}
                onClick={closeMenu}
                to={to}
              >
                {label}
              </Link>
            );
          })}
          <Link
            className={buttonClassName({
              variant: "primary",
              size: "small",
              className: "site-nav__cta",
            })}
            onClick={closeMenu}
            to={appInformationPath}
          >
            Get the App
          </Link>
        </nav>

        <button
          aria-controls="primary-navigation"
          aria-expanded={isMenuOpen}
          aria-label={isMenuOpen ? "Close navigation menu" : "Open navigation menu"}
          className="menu-toggle"
          onClick={() => setIsMenuOpen((open) => !open)}
          ref={menuButtonRef}
          type="button"
        >
          {isMenuOpen ? (
            <X aria-hidden="true" size={22} />
          ) : (
            <Menu aria-hidden="true" size={22} />
          )}
        </button>
      </Container>
    </header>
  );
}
