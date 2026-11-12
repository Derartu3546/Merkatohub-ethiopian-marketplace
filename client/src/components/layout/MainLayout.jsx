import { Outlet, useLocation } from "react-router-dom";
import ErrorBoundary from "../routing/ErrorBoundary.jsx";
import Header from "./Header.jsx";
import Footer from "./Footer.jsx";

export default function MainLayout() {
  const { pathname } = useLocation();
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1">
        <ErrorBoundary key={pathname}>
          <Outlet />
        </ErrorBoundary>
      </main>
      <Footer />
    </div>
  );
}