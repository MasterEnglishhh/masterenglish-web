"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { AccountMenu, useAuthSession } from "@/features/auth";
import { NAV_LINKS } from "../../content.data";
import { BrandLogo } from "@/components/shared/brand";
import { PrimaryCta } from "../conversion/primary-cta";

export function NavbarSection() {
  const { user } = useAuthSession();
  const [open, setOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const close = () => setOpen(false);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        toggleRef.current?.focus();
      }
    };
    const onPointerDown = (event: PointerEvent) => {
      if (
        headerRef.current &&
        event.target instanceof Node &&
        !headerRef.current.contains(event.target)
      ) {
        setOpen(false);
      }
    };
    const mq = window.matchMedia("(min-width: 768px)");
    const onDesktop = (event: MediaQueryListEvent) => {
      if (event.matches) setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    mq.addEventListener("change", onDesktop);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
      mq.removeEventListener("change", onDesktop);
    };
  }, [open]);

  return (
    <header ref={headerRef} className="lp-nav">
      <div className="lp-wrap lp-nav-bar">
        <Link
          href="/"
          className="lp-nav-brand"
          aria-label="masterenglish, về đầu trang"
        >
          <BrandLogo />
        </Link>
        <nav
          id="lp-menu"
          className={`lp-nav-links ${open ? "is-open" : ""}`}
          aria-label="Điều hướng chính"
        >
          {NAV_LINKS.map((l) => (
            <a key={l.href} href={l.href} onClick={close}>
              {l.label}
            </a>
          ))}
          {!user && (
            <div className="lp-nav-extra">
              <Link className="lp-nav-login" href="/login" onClick={close}>
                Đăng nhập
              </Link>
              <PrimaryCta />
            </div>
          )}
        </nav>
        <div className="lp-nav-actions">
          {user ? (
            <AccountMenu />
          ) : (
            <Link className="lp-nav-login" href="/login">
              Đăng nhập
            </Link>
          )}
          <PrimaryCta className="lp-btn-sm" />
          <button
            ref={toggleRef}
            type="button"
            className="lp-nav-toggle"
            aria-expanded={open}
            aria-controls="lp-menu"
            aria-label={open ? "Đóng menu" : "Mở menu"}
            onClick={() => setOpen((o) => !o)}
          >
            <span />
            <span />
          </button>
        </div>
      </div>
    </header>
  );
}
