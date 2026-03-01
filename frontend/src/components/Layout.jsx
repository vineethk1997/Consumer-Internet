import React from "react";
import { Link, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";

const navItems = [
  { label: "Home", path: "/" },
  { label: "Genres", path: "/genres" },
  { label: "Create", path: "/books/new" },
  { label: "Profile", path: "/profile" },
];

const Layout = ({ children }) => {
  const { user, logout } = useAuth();
  const location = useLocation();
  const selectedGenre = localStorage.getItem("readerdebate_genre") || "Not set";

  return (
    <div className="min-h-screen bg-stone-50 text-stone-950">
      <nav
        data-testid="main-navigation"
        className="sticky top-0 z-40 w-full border-b border-stone-200 bg-white/90 backdrop-blur"
      >
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4 sm:px-6">
          <div className="flex items-center gap-4">
            <Link
              to="/"
              data-testid="nav-logo-link"
              className="font-heading text-xl tracking-tight text-stone-950"
            >
              ReaderDebate
            </Link>
            <span
              data-testid="nav-genre-indicator"
              className="hidden rounded-none border border-stone-200 bg-stone-100 px-3 py-1 font-ui text-xs uppercase tracking-wider text-stone-600 sm:inline-flex"
            >
              Genre: {selectedGenre}
            </span>
          </div>
          <div className="flex items-center gap-3">
            {navItems.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                data-testid={`nav-link-${item.label.toLowerCase()}`}
                className={`font-ui text-xs uppercase tracking-wider transition-colors ${
                  location.pathname === item.path
                    ? "text-stone-950"
                    : "text-stone-500 hover:text-stone-900"
                }`}
              >
                {item.label}
              </Link>
            ))}
            <div className="hidden items-center gap-2 border-l border-stone-200 pl-4 sm:flex">
              <span
                data-testid="nav-user-name"
                className="font-ui text-xs uppercase tracking-wider text-stone-500"
              >
                {user?.name}
              </span>
              <Button
                data-testid="nav-logout-button"
                variant="outline"
                size="sm"
                onClick={logout}
              >
                Logout
              </Button>
            </div>
          </div>
        </div>
        <div className="flex items-center justify-between border-t border-stone-100 px-4 py-3 sm:hidden">
          <span
            data-testid="nav-user-name-mobile"
            className="font-ui text-xs uppercase tracking-wider text-stone-500"
          >
            {user?.name}
          </span>
          <Button
            data-testid="nav-logout-button-mobile"
            variant="outline"
            size="sm"
            onClick={logout}
          >
            Logout
          </Button>
        </div>
      </nav>
      <main className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
        {children}
      </main>
    </div>
  );
};

export default Layout;