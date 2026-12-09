"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { LogoMark } from "@/components/cognition-layout";
import { SiteGrain } from "@/components/site-appearance";
import { MailIcon, UIIcon, XIcon } from "@/components/icons";
import { CONTACT_MAILTO, NAV, X_PROFILE_URL } from "@/lib/site";
import { cn } from "@/lib/utils";

function isNavItemActive(pathname: string, href: string) {
  if (!href.startsWith("/")) return false;
  if (href === "/") return pathname === "/";
  if (href === "/lp" && pathname === "/lp-login") return true;
  return pathname === href || pathname.startsWith(`${href}/`);
}

/** The LP portal group: shown under the public links once someone is signed in. */
const PORTAL_LINKS = [
  { label: "Portfolio", href: "/lp" },
  { label: "Financials", href: "/lp/financials" },
  { label: "Investor Updates", href: "/lp/updates" },
];
const PUBLIC_NAV = NAV.filter((item) => item.href !== "/lp");
const PORTAL_SIGN_IN = NAV.find((item) => item.href === "/lp") ?? {
  label: "LP Portal",
  href: "/lp",
};

function portalHrefFor(pathname: string) {
  if (pathname.startsWith("/lp/updates")) return "/lp/updates";
  if (pathname.startsWith("/lp/financials")) return "/lp/financials";
  if (pathname === "/lp" || pathname.startsWith("/lp/")) return "/lp";
  return null;
}

// Static public pages cannot read the session on the server. The Supabase auth cookie is a
// hint only; the portal itself still checks access on every request.
const AUTH_COOKIE = /(?:^|;\s*)sb-[^=;]*-auth-token(?:\.\d+)?=/;
const subscribeNoop = () => () => {};
const readSignedInHint = () => AUTH_COOKIE.test(document.cookie);
const readServerHint = () => false;

const OVERLAY_EVENT = "machine-spirit-overlay-open";
// Separate thresholds keep the wordmark from flickering around a single scroll position.
const NAV_CONDENSE_Y = 48;
const NAV_EXPAND_Y = 16;

function ContactLinks({ onClick }: { onClick?: () => void }) {
  return (
    <div className="cog-nav-contacts">
      <a
        href={CONTACT_MAILTO}
        className="cog-nav-contact-link"
        aria-label="Email us"
        onClick={onClick}
      >
        <MailIcon animateOnHover />
      </a>
      <a
        href={X_PROFILE_URL}
        className="cog-nav-contact-link"
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Machine Spirit on X"
        onClick={onClick}
      >
        <XIcon animateOnHover />
      </a>
    </div>
  );
}

function NavLink({
  href,
  className,
  onClick,
  ariaCurrent,
  children,
}: {
  href: string;
  className?: string;
  onClick?: () => void;
  ariaCurrent?: "page";
  children: ReactNode;
}) {
  if (href.startsWith("/")) {
    return (
      <Link
        href={href}
        prefetch={!href.startsWith("/lp")}
        className={className}
        onClick={onClick}
        aria-current={ariaCurrent}
      >
        {children}
      </Link>
    );
  }

  return (
    <a href={href} className={className} onClick={onClick} aria-current={ariaCurrent}>
      {children}
    </a>
  );
}

function PortalGroup({
  variant,
  signedIn,
  pathname,
  activeHref,
  onSelect,
  onNavigate,
}: {
  variant: "desktop" | "mobile";
  signedIn: boolean;
  pathname: string;
  activeHref: string | null;
  onSelect: (href: string) => void;
  onNavigate?: () => void;
}) {
  const linkClass = variant === "desktop" ? "cog-nav-link" : "cog-mobile-menu-link";
  // The "LP Portal" item is rendered identically in both states: same element, text and classes.
  // Signed out it is the sign-in link (active on the login page); signed in it heads the tree.
  const portalActive = !signedIn && isNavItemActive(pathname, PORTAL_SIGN_IN.href);
  const labelId = `cog-nav-portal-${variant}`;
  return (
    <div className={cn("cog-nav-group", `cog-nav-group--${variant}`)}>
      <nav aria-label="LP Portal">
        <NavLink
          href={PORTAL_SIGN_IN.href}
          ariaCurrent={portalActive ? "page" : undefined}
          onClick={onNavigate}
          className={cn(linkClass, portalActive && "is-active")}
        >
          <span id={labelId}>{PORTAL_SIGN_IN.label}</span>
        </NavLink>
      </nav>
      {signedIn && (
        <nav aria-labelledby={labelId} className="cog-nav-tree">
          {PORTAL_LINKS.map((item) => {
            const active = activeHref === item.href;
            return (
              <NavLink
                key={item.href}
                href={item.href}
                ariaCurrent={active ? "page" : undefined}
                onClick={() => {
                  onSelect(item.href);
                  onNavigate?.();
                }}
                className={cn(linkClass, "cog-nav-tree-item", active && "is-active")}
              >
                <span className="cog-nav-tree-branch" aria-hidden="true" />
                <span className="cog-nav-tree-label">{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
      )}
    </div>
  );
}

function SignOut({ variant }: { variant: "desktop" | "mobile" }) {
  return (
    <form action="/api/lp/logout" method="post" className={cn("cog-nav-signout", `cog-nav-signout--${variant}`)}>
      <button type="submit" className="cog-nav-signout-button">
        Sign out
      </button>
    </form>
  );
}

export function SiteNav({
  showLogo = false,
  portalSignedIn,
}: {
  showLogo?: boolean;
  /** The LP layout passes true; public pages leave it to the cookie hint. */
  portalSignedIn?: boolean;
}) {
  void showLogo;

  const pathname = usePathname();
  const cookieHint = useSyncExternalStore(subscribeNoop, readSignedInHint, readServerHint);
  const signedIn = portalSignedIn ?? cookieHint;
  // The clicked portal link turns active on the click itself, not after the server answers.
  const [tapped, setTapped] = useState<{ from: string; href: string } | null>(null);
  const portalActiveHref =
    tapped && tapped.from === pathname ? tapped.href : portalHrefFor(pathname);
  const selectPortal = (href: string) => setTapped({ from: pathname, href });
  const [menu, setMenu] = useState({ pathname, open: false });
  const open = menu.pathname === pathname && menu.open;
  const mobileNavRef = useRef<HTMLDivElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const openFrameRef = useRef<number | null>(null);
  const restoreFocusRef = useRef(false);
  const [condensed, setCondensed] = useState(false);

  // Once the page scrolls, the wordmark folds into its symbol and reopens back at the top.
  useEffect(() => {
    let frame: number | null = null;
    const update = () => {
      frame = null;
      const y = window.scrollY;
      setCondensed((current) => (current ? y > NAV_EXPAND_Y : y > NAV_CONDENSE_Y));
    };
    const onScroll = () => {
      if (frame === null) frame = window.requestAnimationFrame(update);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (frame !== null) window.cancelAnimationFrame(frame);
    };
  }, []);

  // Route changes close the menu without a delayed, stale overlay or scroll lock.
  if (menu.pathname !== pathname) setMenu({ pathname, open: false });

  const closeMenu = useCallback((restoreFocus = false) => {
    if (openFrameRef.current !== null) {
      window.cancelAnimationFrame(openFrameRef.current);
      openFrameRef.current = null;
    }
    restoreFocusRef.current = restoreFocus;
    setMenu((current) => ({ ...current, open: false }));
  }, []);

  function toggleMenu() {
    if (open || openFrameRef.current !== null) {
      closeMenu(true);
      return;
    }
    window.dispatchEvent(new CustomEvent(OVERLAY_EVENT, { detail: "menu" }));
    // Let another overlay release its focus and scroll lock before taking ownership.
    openFrameRef.current = window.requestAnimationFrame(() => {
      openFrameRef.current = null;
      restoreFocusRef.current = false;
      setMenu({ pathname, open: true });
    });
  }

  useEffect(() => {
    const onOverlayOpen = (event: Event) => {
      if ((event as CustomEvent<string>).detail !== "menu") closeMenu();
    };
    const desktop = window.matchMedia("(min-width: 900px)");
    const onViewportChange = () => {
      if (desktop.matches) closeMenu();
    };
    window.addEventListener(OVERLAY_EVENT, onOverlayOpen);
    desktop.addEventListener("change", onViewportChange);
    return () => {
      window.removeEventListener(OVERLAY_EVENT, onOverlayOpen);
      desktop.removeEventListener("change", onViewportChange);
      if (openFrameRef.current !== null) {
        window.cancelAnimationFrame(openFrameRef.current);
      }
    };
  }, [closeMenu]);

  useEffect(() => {
    const dialog = mobileNavRef.current;
    if (!open || !dialog) return;

    const menuButton = menuButtonRef.current;
    const previousOverflow = document.body.style.overflow;
    const backgroundElements: { element: HTMLElement; inert: boolean }[] = [];
    // This dialog sits inside the page. Disable siblings at every ancestor level,
    // rather than making its own parent (and the menu) inert.
    let branch: HTMLElement = dialog;
    while (branch.parentElement) {
      const parent = branch.parentElement;
      for (const sibling of parent.children) {
        if (sibling instanceof HTMLElement && sibling !== branch) {
          backgroundElements.push({ element: sibling, inert: sibling.inert });
          sibling.inert = true;
        }
      }
      if (parent === document.body) break;
      branch = parent;
    }
    document.body.style.overflow = "hidden";
    const focusFrame = window.requestAnimationFrame(() => {
      dialog.querySelector<HTMLElement>(".cog-mobile-menu-link")?.focus();
    });

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        closeMenu(true);
        return;
      }
      if (event.key !== "Tab") return;
      const focusable = Array.from(
        dialog.querySelectorAll<HTMLElement>('a[href], button:not([disabled])'),
      );
      const first = focusable[0];
      const last = focusable.at(-1);
      if (!first || !last) return;
      const focusOutside = !dialog.contains(document.activeElement);
      if (event.shiftKey && (document.activeElement === first || focusOutside)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (document.activeElement === last || focusOutside)) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown);
    return () => {
      window.cancelAnimationFrame(focusFrame);
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
      backgroundElements.forEach(({ element, inert }) => {
        element.inert = inert;
      });
      if (restoreFocusRef.current && menuButton?.isConnected) menuButton.focus();
      restoreFocusRef.current = false;
    };
  }, [closeMenu, open]);

  return (
    <>
      <aside
        className={cn("cog-desktop-nav", condensed && "is-condensed")}
        aria-label="Primary"
      >
        <Link href="/" aria-label="Machine Spirit Capital home" className="cog-nav-logo">
          <LogoMark />
        </Link>

        <nav className="cog-nav-links" aria-label="Primary">
          {PUBLIC_NAV.map((item) => {
            const active = isNavItemActive(pathname, item.href);
            return (
              <NavLink
                key={item.label}
                href={item.href}
                ariaCurrent={active ? "page" : undefined}
                className={cn("cog-nav-link", active && "is-active")}
              >
                {item.label}
              </NavLink>
            );
          })}
        </nav>

        <PortalGroup
          variant="desktop"
          signedIn={signedIn}
          pathname={pathname}
          activeHref={portalActiveHref}
          onSelect={selectPortal}
        />

        <ContactLinks />
        {signedIn && <SignOut variant="desktop" />}
      </aside>

      <div
        ref={mobileNavRef}
        className={cn("cog-mobile-nav", condensed && "is-scrolled")}
        role={open ? "dialog" : undefined}
        aria-modal={open ? true : undefined}
        aria-label={open ? "Site menu" : undefined}
      >
        <header className="cog-mobile-header">
          <Link
            href="/"
            aria-label="Machine Spirit Capital home"
            className="cog-mobile-logo"
            onClick={() => closeMenu()}
          >
            <LogoMark />
          </Link>
          <button
            ref={menuButtonRef}
            type="button"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            aria-controls={open ? "site-mobile-menu" : undefined}
            aria-haspopup="dialog"
            onClick={toggleMenu}
            className="cog-mobile-menu-button"
          >
            <UIIcon name={open ? "close" : "menu"} />
          </button>
        </header>

        {open && (
          <div id="site-mobile-menu" className="cog-mobile-menu">
            <SiteGrain className="site-grain--surface" />
            <nav className="cog-mobile-menu-links" aria-label="Primary">
              {PUBLIC_NAV.map((item) => {
                const active = isNavItemActive(pathname, item.href);
                return (
                  <NavLink
                    key={item.label}
                    href={item.href}
                    ariaCurrent={active ? "page" : undefined}
                    onClick={() => closeMenu()}
                    className={cn("cog-mobile-menu-link", active && "is-active")}
                  >
                    {item.label}
                  </NavLink>
                );
              })}
            </nav>
            <PortalGroup
              variant="mobile"
              signedIn={signedIn}
              pathname={pathname}
              activeHref={portalActiveHref}
              onSelect={selectPortal}
              onNavigate={() => closeMenu()}
            />
            <ContactLinks onClick={() => closeMenu()} />
            {signedIn && <SignOut variant="mobile" />}
          </div>
        )}
      </div>
    </>
  );
}
