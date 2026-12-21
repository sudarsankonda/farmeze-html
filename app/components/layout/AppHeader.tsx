import { Menu, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router";
import { useAuth } from "../../lib/auth/AuthProvider";
import { Container } from "../common/Container";

const navigationLinks = [
  { label: "Marketplace", to: "/marketplace/" },
  { label: "Dashboard", to: "/account/" },
  { label: "Listings", to: "/account/listings/" },
  { label: "Enquiries", to: "/account/enquiries/" },
] as const;

function normalize(path: string) {
  return path.replace(/\/+$/, "") || "/";
}

export function AppHeader() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const { pathname } = useLocation();
  const { firebaseUser, isAuthenticated, loading, logout } = useAuth();
  const [logoutError, setLogoutError] = useState(false);

  useEffect(() => {
    if (!isMenuOpen) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsMenuOpen(false);
        menuButtonRef.current?.focus();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isMenuOpen]);

  async function handleLogout() {
    setLogoutError(false);
    try {
      await logout();
      setIsMenuOpen(false);
    } catch {
      setLogoutError(true);
    }
  }

  return (
    <header className="app-header">
      <Container className="app-header__inner">
        <Link aria-label="FarmEZE marketplace" className="brand" to="/marketplace/" onClick={() => setIsMenuOpen(false)}>
          Farm<span className="brand__accent">EZE</span>
        </Link>
        <nav aria-label="Application navigation" className={`app-nav${isMenuOpen ? " app-nav--open" : ""}`} id="application-navigation">
          {navigationLinks.map(({ label, to }) => {
            const active = normalize(pathname) === normalize(to) || normalize(pathname).startsWith(`${normalize(to)}/`);
            return (
              <Link
                aria-current={active ? "page" : undefined}
                className={`app-nav__link${active ? " app-nav__link--active" : ""}`}
                key={to}
                onClick={() => setIsMenuOpen(false)}
                to={to}
              >
                {label}
              </Link>
            );
          })}
          {!loading && isAuthenticated ? (
            <button className="app-nav__link app-nav__logout" onClick={() => void handleLogout()} type="button">
              Log out
            </button>
          ) : !loading && firebaseUser ? (
            <button className="app-nav__link app-nav__logout" onClick={() => void handleLogout()} type="button">
              Log out
            </button>
          ) : (
            <Link className="app-nav__link" onClick={() => setIsMenuOpen(false)} to="/login/">
              Login
            </Link>
          )}
          {logoutError && <span className="app-nav__error" role="alert">Could not log out. Please try again.</span>}
        </nav>
        <button
          aria-controls="application-navigation"
          aria-expanded={isMenuOpen}
          aria-label={isMenuOpen ? "Close navigation menu" : "Open navigation menu"}
          className="app-menu-toggle"
          onClick={() => setIsMenuOpen((open) => !open)}
          ref={menuButtonRef}
          type="button"
        >
          {isMenuOpen ? <X aria-hidden="true" size={22} /> : <Menu aria-hidden="true" size={22} />}
        </button>
      </Container>
    </header>
  );
}
