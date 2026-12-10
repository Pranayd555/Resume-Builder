import React, { useState, useEffect, useRef } from "react";
import { Link, NavLink, useNavigate, useLocation } from "react-router-dom";
import { Bars3Icon, XMarkIcon, ArrowRightOnRectangleIcon } from "@heroicons/react/24/outline";
import { useAuth } from "../contexts/AuthContext";
import { useDarkMode } from "../contexts/DarkModeContext";
import { apiHelpers } from "../services/api";
import { BRAND_NAME } from "../constants/brand";
import { ThemeToggle } from "./public/PublicHeader";
import { Button, Modal } from "./ui";

// Header for the signed-in app (paper in light mode, navy in dark mode, like
// the public site). Fixed, 64px high: app pages keep `pt-16` for it.

// Profile picture URL from the user record (avatar, uploaded photo or the
// legacy string/url shapes).
function profilePictureUrl(user) {
  const pic = user?.profilePicture;
  if (!pic) return null;
  if (pic.type === "avatar" && pic.avatarUrl) return pic.avatarUrl;
  if (pic.type === "uploaded" && pic.uploadedPhoto) {
    return apiHelpers.normalizeUrl(pic.uploadedPhoto.thumbnailUrl || pic.uploadedPhoto.avatarUrl);
  }
  if (typeof pic === "string") return pic;
  return pic.thumbnailUrl || pic.url || null;
}

function Avatar({ user, size = "h-8 w-8" }) {
  const url = profilePictureUrl(user);
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [url]);
  const initial = (user.firstName || user.email || "?").charAt(0).toUpperCase();
  return (
    <span className={`${size} inline-flex flex-shrink-0 items-center justify-center overflow-hidden rounded-full bg-night text-sm font-semibold text-night-ink dark:bg-highlight dark:text-night`}>
      {url && !failed
        ? <img src={url} alt="" className="h-full w-full object-cover" onError={() => setFailed(true)} />
        : initial}
    </span>
  );
}

// AI token balance: a small mono chip with a highlighter dot.
function TokenChip({ balance, className = "" }) {
  const detail = balance.bonus > 0 ? `${balance.purchased} purchased + ${balance.bonus} bonus` : "AI token balance";
  return (
    <Link
      to="/payment"
      title={`${detail}. Buy more tokens`}
      className={`inline-flex h-8 items-center gap-2 rounded-full border border-line bg-surface px-3 font-mono text-xs text-ink transition-colors duration-150 ease-out hover:border-line-strong hover:bg-raised ${className}`}
    >
      <span className="h-2 w-2 rounded-full bg-highlight ring-2 ring-highlight/30" aria-hidden="true" />
      <span className="tabular-nums">{balance.total}</span>
      <span className="text-ink-2">{balance.total === 1 ? "token" : "tokens"}</span>
    </Link>
  );
}

const navLink = ({ isActive }) =>
  `rounded-control px-3 py-2 text-sm transition-colors duration-150 ease-out ${
    isActive ? "bg-raised font-medium text-ink" : "text-ink-2 hover:bg-raised hover:text-ink"
  }`;

function Header() {
  const navigate = useNavigate();
  const location = useLocation();
  const { logout, user, isAuthenticated, balance } = useAuth();
  const { isDarkMode } = useDarkMode();
  const [showMenu, setShowMenu] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const mobileMenuRef = useRef(null);
  const mobileMenuButtonRef = useRef(null);

  useEffect(() => setShowMenu(false), [location.pathname]);

  // Close the mobile menu on an outside click or Escape.
  useEffect(() => {
    if (!showMenu) return undefined;
    const onPointer = (event) => {
      if (
        mobileMenuRef.current && !mobileMenuRef.current.contains(event.target) &&
        mobileMenuButtonRef.current && !mobileMenuButtonRef.current.contains(event.target)
      ) setShowMenu(false);
    };
    const onKey = (event) => {
      if (event.key === "Escape") {
        setShowMenu(false);
        mobileMenuButtonRef.current?.focus();
      }
    };
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("touchstart", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("touchstart", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [showMenu]);

  if (location.pathname === "/login" || location.pathname === "/register" || !isAuthenticated || !user) {
    return null;
  }

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await logout();
    } catch (error) {
      console.error("Logout failed:", error);
    } finally {
      setLoggingOut(false);
      setConfirmLogout(false);
      navigate("/");
    }
  };

  const showTokens = !user.isOwnApiKey;
  const name = user.firstName ? `${user.firstName} ${user.lastName || ""}`.trim() : user.email;
  const links = [
    { to: "/dashboard", label: "Resumes" },
    { to: "/analytics", label: "Analytics" },
    ...(showTokens ? [{ to: "/payment", label: "Buy tokens" }] : [])
  ];

  return (
    <header className="fixed left-0 right-0 top-0 z-50 border-b border-line bg-canvas">
      <div className="mx-auto flex h-16 max-w-page items-center gap-3 px-4 sm:px-6">
        <Link to="/dashboard" className="mr-2 inline-flex min-w-0 items-center gap-2.5 rounded-control">
          <img
            src={isDarkMode ? "/resume-builder-logo-192-dark.png" : "/resume-builder-logo-192-light.png"}
            width="28"
            height="28"
            alt=""
            className="h-7 w-7 flex-shrink-0 rounded-md"
          />
          <span className="truncate text-[15px] font-semibold tracking-tight text-ink">{BRAND_NAME}</span>
        </Link>

        <nav aria-label="App" className="hidden md:block">
          <ul className="flex items-center gap-1">
            {links.map((l) => (
              <li key={l.to}><NavLink to={l.to} className={navLink}>{l.label}</NavLink></li>
            ))}
          </ul>
        </nav>

        <div className="ml-auto hidden items-center gap-2 md:flex">
          {showTokens && <TokenChip balance={balance} />}
          <ThemeToggle />
          <Link
            to="/profile"
            title="Profile"
            className={`flex items-center gap-2 rounded-control py-1 pl-1 pr-2 text-sm transition-colors duration-150 ease-out hover:bg-raised ${
              location.pathname === "/profile" ? "bg-raised" : ""
            }`}
          >
            <Avatar user={user} />
            <span className="hidden max-w-[9rem] truncate text-ink lg:inline">{name}</span>
            <span className="sr-only lg:hidden">Profile</span>
          </Link>
          <button
            type="button"
            onClick={() => setConfirmLogout(true)}
            className="inline-flex h-9 items-center gap-1.5 rounded-control px-2.5 text-sm text-ink-2 transition-colors duration-150 ease-out hover:bg-raised hover:text-ink"
          >
            <ArrowRightOnRectangleIcon className="h-4 w-4" aria-hidden="true" />
            <span className="hidden lg:inline">Log out</span>
            <span className="sr-only lg:hidden">Log out</span>
          </button>
        </div>

        <div className="ml-auto flex items-center gap-1 md:hidden">
          {showTokens && <TokenChip balance={balance} />}
          <button
            type="button"
            ref={mobileMenuButtonRef}
            onClick={(e) => { e.stopPropagation(); setShowMenu((v) => !v); }}
            aria-label={showMenu ? "Close menu" : "Open menu"}
            aria-expanded={showMenu}
            aria-controls="mobile-menu"
            className="inline-flex h-9 w-9 items-center justify-center rounded-control text-ink-2 transition-colors duration-150 ease-out hover:bg-raised hover:text-ink"
          >
            {showMenu ? <XMarkIcon className="h-5 w-5" aria-hidden="true" /> : <Bars3Icon className="h-5 w-5" aria-hidden="true" />}
          </button>
        </div>
      </div>

      {showMenu && (
        <div id="mobile-menu" ref={mobileMenuRef} className="border-t border-line bg-canvas shadow-pop md:hidden">
          <div className="mx-auto max-w-page space-y-1 px-4 py-3 sm:px-6">
            <Link to="/profile" className="mb-2 flex items-center gap-3 rounded-control px-2 py-2 hover:bg-raised">
              <Avatar user={user} size="h-9 w-9" />
              <span className="min-w-0">
                <span className="block truncate text-sm font-medium text-ink">{name}</span>
                <span className="block truncate text-xs text-ink-3">{user.firstName ? user.email : "Profile"}</span>
              </span>
            </Link>
            {[...links, { to: "/profile", label: "Profile" }].map((l) => (
              <NavLink key={l.to} to={l.to} className={({ isActive }) => `block ${navLink({ isActive })}`}>{l.label}</NavLink>
            ))}
            <div className="flex items-center justify-between border-t border-line pt-2">
              <button
                type="button"
                onClick={() => setConfirmLogout(true)}
                className="inline-flex h-9 items-center gap-2 rounded-control px-3 text-sm text-ink-2 hover:bg-raised hover:text-ink"
              >
                <ArrowRightOnRectangleIcon className="h-4 w-4" aria-hidden="true" />
                Log out
              </button>
              <ThemeToggle />
            </div>
          </div>
        </div>
      )}

      <Modal
        open={confirmLogout}
        onClose={() => { if (!loggingOut) setConfirmLogout(false); }}
        title={`Log out of ${BRAND_NAME}?`}
        size="sm"
        footer={(
          <>
            <Button onClick={() => setConfirmLogout(false)} disabled={loggingOut}>Stay</Button>
            <Button variant="brand" onClick={handleLogout} loading={loggingOut}>Log out</Button>
          </>
        )}
      >
        Your resumes are saved. You can log back in any time.
      </Modal>
    </header>
  );
}

export default Header;
