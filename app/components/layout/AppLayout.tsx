import { Outlet } from "react-router";
import { Container } from "../common/Container";
import { AppHeader } from "./AppHeader";

export function AppLayout() {
  return (
    <>
      <a className="skip-link" href="#application-content">
        Skip to main content
      </a>
      <AppHeader />
      <main className="app-main" id="application-content" tabIndex={-1}>
        <Outlet />
      </main>
      <footer className="app-footer">
        <Container>
          <p>© {new Date().getFullYear()} FarmEZE. Marketplace and account services.</p>
        </Container>
      </footer>
    </>
  );
}

export default AppLayout;
