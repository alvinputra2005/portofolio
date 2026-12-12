"use client";

import { messages } from "@/data/translations";

import { useEffect, useState } from "react";
import Image from "next/image";
import { MotionConfig } from "motion/react";
import { Mail, MessageCircleMore } from "lucide-react";
import { portfolioContact } from "@/data/portfolio";
import { useContent } from "./content-provider";
import { Dialog } from "./dialog";
import { SiteHeader } from "./site-header";
import { Hero } from "./hero";
import { About } from "./about";
import { Experience } from "./experience";
import { Projects } from "./projects";
import { Achievements } from "./achievements";
import { Credentials } from "./credentials";
import { SkillExperience } from "./skill-experience";
import { SmoothScroll } from "./smooth-scroll";

export function Portfolio() {
  const copy = messages.en;
  const { profile, profilePresent, settings } = useContent();
  const [activeSection, setActiveSection] = useState("#beranda");
  const [contactOpen, setContactOpen] = useState(false);
  const email = profile.email || portfolioContact.email;
  const whatsapp = profile.socialLinks.find(link => link.icon === "whatsapp")?.href || portfolioContact.whatsapp;

  useEffect(() => {
    const footerVisible = () => window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 4;
    const updateFooter = () => {
      if (footerVisible()) setActiveSection("#kontak");
      else setActiveSection(current => current === "#kontak" ? "#tech-stack" : current);
    };
    const observer = new IntersectionObserver(entries => {
      if (footerVisible()) { setActiveSection("#kontak"); return; }
      for (const entry of entries) if (entry.isIntersecting) setActiveSection(`#${entry.target.id}`);
    }, { rootMargin: "-20% 0px -55% 0px", threshold: 0 });
    document.querySelectorAll("main > section[id]").forEach(section => observer.observe(section));
    updateFooter();
    window.addEventListener("scroll", updateFooter, { passive: true });
    return () => { observer.disconnect(); window.removeEventListener("scroll", updateFooter); };
  }, []);

  useEffect(() => { document.title = settings.title; }, [settings.title]);

  return (
    <MotionConfig reducedMotion="user">
      <SmoothScroll />
      <a className="skip-link" href="#main">{copy.skip}</a>
      <SiteHeader activeSection={activeSection} onNavigate={setActiveSection} />
      <main id="main" className="portfolio-main">
        {profilePresent && <Hero onContact={() => setContactOpen(true)} />}

        {profilePresent && <About />}

        <Experience />

        <Projects />

        <Achievements />

        <Credentials />

        <SkillExperience />

      </main>

      <footer className="site-footer" id="kontak" aria-labelledby="contact-title">
        <picture itemScope itemType="https://schema.org/ImageObject" itemRef="footer-city-credit">
          <source media="(max-width: 900px)" srcSet="/images/footer-jakarta-1536.webp" />
          <Image itemProp="contentUrl" className="footer-city" src="/images/footer-jakarta-3840.webp" alt="" fill sizes="100vw" />
        </picture>
        <div className="container footer-inner">
          <div className="footer-main">
            <div><h2 id="contact-title">{settings.footerTitle}</h2><p>{settings.footerDescription}<span className="footer-invite-note">{settings.footerNote}</span></p></div>
          </div>
        </div>
        <span id="footer-city-credit" hidden>
          <a itemProp="creditText" href="/images/footer-jakarta-credits.txt">Robin Widjaja · Cropped and resized</a>
          <a itemProp="license" href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>
        </span>
      </footer>

      <Dialog open={contactOpen} onClose={() => setContactOpen(false)} title={copy.contactTitle} className="contact-dialog">
        <div className="dialog-content">
          <h2>{copy.contactTitle}</h2>
          <div className="contact-dialog-actions">
            <a className="button button-outline" href={`mailto:${email}`}><Mail size={16} aria-hidden="true" />Email</a>
            <a className="button button-primary" href={whatsapp} target="_blank" rel="noreferrer"><MessageCircleMore size={16} aria-hidden="true" />WhatsApp</a>
          </div>
        </div>
      </Dialog>
    </MotionConfig>
  );
}
