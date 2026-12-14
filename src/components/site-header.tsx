"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion, useScroll } from "motion/react";
import { Menu, X } from "lucide-react";
import { navigation } from "@/data/portfolio";
import { useContent } from "./content-provider";
import { messages, navigationLabels } from "@/data/translations";

export function SiteHeader({ activeSection, onNavigate, homeLinks = false }: { activeSection: string; onNavigate?: (section: string) => void; homeLinks?: boolean }) {
  const copy = messages.en;
  const { profile } = useContent();
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const header = useRef<HTMLElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const { scrollYProgress } = useScroll({ trackContentSize: true });
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    const updateScroll = () => setScrolled(window.scrollY > 24);
    updateScroll();
    window.addEventListener("scroll", updateScroll, { passive: true });
    const desktop = window.matchMedia("(min-width: 1101px)");
    const closeOnDesktop = () => { if (desktop.matches) setMenuOpen(false); };
    desktop.addEventListener("change", closeOnDesktop);
    return () => {
      window.removeEventListener("scroll", updateScroll);
      desktop.removeEventListener("change", closeOnDesktop);
    };
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") { setMenuOpen(false); toggle.current?.focus(); }
    };
    const onPointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && !header.current?.contains(event.target)) setMenuOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [menuOpen]);

  function navigate(section: string) { onNavigate?.(section); setMenuOpen(false); }
  function linkLabel(href: string, fallback: string) { return navigationLabels.en[href as keyof typeof navigationLabels.en] ?? fallback; }
  const NavigationLink = homeLinks ? Link : "a";
  const href = (anchor: string) => homeLinks ? `/${anchor}` : anchor;
  const name = profile.name || "Alvin";

  return (
    <header ref={header} className={`reference-header${scrolled ? " is-scrolled" : ""}`}>
      <div className="reference-navbar">
        <div className="container navbar-inner">
          <NavigationLink className="wordmark navbar-wordmark" href={href("#beranda")} aria-label={`${name} — ${copy.home}`} onClick={() => navigate("#beranda")}>{name.toLowerCase()}<span>.</span></NavigationLink>
          <div className="navbar-actions">
            <nav className="pill-desktop-nav" aria-label={copy.mainNav}>
              {navigation.map((link) => <NavigationLink key={link.href} href={href(link.href)} className={activeSection === link.href ? "active" : ""} aria-current={activeSection === link.href ? "location" : undefined} onClick={() => navigate(link.href)}>{linkLabel(link.href, link.label)}</NavigationLink>)}
            </nav>
            <button ref={toggle} id="menu-toggle" className="pill-menu-toggle" aria-label={menuOpen ? copy.closeMenu : copy.openMenu} aria-expanded={menuOpen} aria-controls="mobile-navigation" onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? <X size={24} /> : <Menu size={24} />}</button>
          </div>
        </div>
        <motion.span className="navbar-scroll-progress" style={{ scaleX: scrollYProgress }} aria-hidden="true" />
      </div>
      <div className="mobile-navigation-reveal" inert={!menuOpen}>
        <AnimatePresence initial={false}>
          {menuOpen && <motion.nav id="mobile-navigation" data-lenis-prevent className="pill-mobile-nav" aria-label={copy.mobileNav} initial={{ y: "-100%" }} animate={{ y: 0 }} exit={{ y: "-100%" }} transition={{ duration: reducedMotion ? 0 : 0.24, ease: [0.22, 1, 0.36, 1] }}>
            {navigation.map((link) => <NavigationLink key={link.href} href={href(link.href)} className={activeSection === link.href ? "active" : ""} aria-current={activeSection === link.href ? "location" : undefined} onClick={() => navigate(link.href)}>{linkLabel(link.href, link.label)}</NavigationLink>)}
          </motion.nav>}
        </AnimatePresence>
      </div>
    </header>
  );
}
