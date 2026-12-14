"use client";

import { messages } from "@/data/translations";

import { Github, Instagram, Linkedin, Mail, MessageCircleMore } from "lucide-react";
import { useCallback, useState, type CSSProperties } from "react";
import { useContent } from "./content-provider";
import { PortraitMotion } from "./portrait-motion";

const heroSocialIcons = {
  whatsapp: MessageCircleMore,
  instagram: Instagram,
  email: Mail,
  github: Github,
  linkedin: Linkedin,
};

const graphemeSegmenter = new Intl.Segmenter("en", { granularity: "grapheme" });

function HeroBiography({ text }: { text: string }) {
  const characters: string[] = [];
  for (const { segment, index } of graphemeSegmenter.segment(text)) {
    if (characters.length === 239) {
      characters.push(text.slice(index));
      break;
    }
    characters.push(segment);
  }

  return <p>
    <span className="sr-only">{text}</span>
    <span className="hero-typewriter" aria-hidden="true" style={{ "--hero-character-interval": `${Math.min(12, 1100 / Math.max(1, characters.length))}ms` } as CSSProperties}>
      {characters.map((character, index) => (
        <span key={index} style={{ "--hero-character-index": index } as CSSProperties}>{character}</span>
      ))}
    </span>
  </p>;
}

export function Hero({ onContact }: { onContact: () => void }) {
  const copy = messages.en;
  const { profile } = useContent();
  const [photoReady, setPhotoReady] = useState(false);
  const markPhotoReady = useCallback(() => setPhotoReady(true), []);
  const roleLines = profile.role.includes("|")
    ? profile.role.split(/\s*\|\s*/)
    : profile.role.split(/(?=\s&\s)/).map(role => role.trim());

  return (
    <section className="reference-hero" id="beranda" aria-labelledby="hero-title">
      <div className="reference-hero-inner">
        <div className="reference-hero-copy">
          <div><p className="reference-greeting">{copy.hello} <mark>{profile.name}</mark></p></div>
          <div>
            <h1 id="hero-title" className={profile.role.includes("|") ? "reference-title reference-title--stacked" : "reference-title"} aria-label={roleLines.join(" ")}>
              {roleLines.map((role, index) => (
                <span key={index} className="reference-title-line" aria-hidden="true">
                  <span style={{ "--hero-enter-index": index } as CSSProperties}>{role}</span>
                </span>
              ))}
            </h1>
          </div>
          <div className="reference-socials" aria-label={copy.socialLabel}>
            {profile.socialLinks.map((social, index) => {
              const Icon = heroSocialIcons[social.icon];
              const href = social.icon === "email" && profile.email ? `mailto:${profile.email}` : social.href;
              const icon = <Icon size={18} strokeWidth={1.8} />;
              const style = { "--hero-enter-index": index } as CSSProperties;
              return href
                ? <a key={social.label} style={style} href={href} target={href.startsWith("http") ? "_blank" : undefined} rel={href.startsWith("http") ? "noreferrer" : undefined} aria-label={social.label} title={social.label}>{icon}</a>
                : <button key={social.label} style={style} type="button" onClick={onContact} aria-label={`${social.label}, ${copy.socialUnavailable}`} title={social.label}>{icon}</button>;
            })}
          </div>
          <div className="reference-biography"><HeroBiography text={profile.bio} /></div>
          <div className="reference-hero-actions">
            <a className="profile-pill" href="#proyek">{copy.viewProjects}</a>
          </div>
        </div>
        {profile.heroPortrait && <div className="reference-hero-portrait">
          <noscript><style>{`.hero-portrait-entrance[data-photo-ready="false"] { opacity: 1 !important; }`}</style></noscript>
          <div className="hero-portrait-entrance" data-photo-ready={photoReady}>
            <PortraitMotion src={profile.heroPortrait} alt={`${copy.portraitAlt} ${profile.name}`} onHeroImageReady={markPhotoReady} />
          </div>
        </div>}
      </div>
    </section>
  );
}
