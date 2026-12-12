"use client";

import Image from "next/image";
import { useState, type PointerEvent } from "react";
import { ImagePlus } from "lucide-react";

const cardSummaryLimit = 150;
const sentenceSegmenter = new Intl.Segmenter("en", { granularity: "sentence" });
const rewrittenSummaries = [
  ["WaspadAI is an AI-assisted Android app that helps Gen Z users in rural Indonesia assess suspicious messages",
    "I designed WaspadAI’s verification flow to help young people in rural Indonesia check suspicious messages and misleading claims."],
  ["Assisting with Information Systems practical classes and helping students implement database designs",
    "Helped students build information systems from database designs to solve real problems in practical classes."],
  ["A space for your Supply Chain Management project.",
    "Show how your supply chain project manages inventory or distribution, and explain your contribution."],
  ["A space for your Enterprise Resource Planning project.",
    "Describe the business processes your ERP project connects, the modules it includes, and your contribution."],
] as const;

function shortenSummary(summary: string) {
  const text = summary.trim();
  const rewrite = rewrittenSummaries.find(([source]) => text.startsWith(source))?.[1];
  if (rewrite) return rewrite;
  if ([...text].length <= cardSummaryLimit) return text;

  for (const { segment } of sentenceSegmenter.segment(text)) {
    const sentence = segment.trim();
    if ([...sentence].length <= cardSummaryLimit && /[.!?]$/u.test(sentence)) return sentence;
  }
  return "";
}

export function DocumentationGallery({ photos, label, photoLabel, placeholder, layout = "grid", summary, cropY = 50 }: {
  photos: (string | null)[];
  label: string;
  photoLabel: string;
  placeholder: string;
  layout?: "grid" | "stacked" | "single" | "cover";
  summary?: string;
  cropY?: number;
}) {
  const [hoveredPhoto, setHoveredPhoto] = useState<number | null>(null);
  const cardSummary = shortenSummary(summary ?? "");

  function followPointer(event: PointerEvent<HTMLDivElement>, index: number) {
    // Hybrid laptops can report hover:none even when using a mouse.
    setHoveredPhoto(event.pointerType === "touch" ? null : index);
  }

  return <div className={`reference-experience-gallery${layout !== "grid" ? ` reference-experience-gallery--${layout}` : ""}`} role="group" aria-label={label}>
    {Array.from({ length: layout === "single" || layout === "cover" ? 1 : layout === "stacked" ? 2 : 4 }, (_, index) => {
      const photo = layout === "cover" ? photos.find(Boolean) : photos[index];
      const hasCaption = Boolean(cardSummary);
      return <div className={`reference-experience-photo${photo ? " has-image" : ""}${hasCaption ? " has-caption" : ""}`} key={index}
        data-hovered={hasCaption && hoveredPhoto === index ? "true" : undefined}
        onPointerEnter={hasCaption ? event => followPointer(event, index) : undefined}
        onPointerMove={hasCaption ? event => followPointer(event, index) : undefined}
        onPointerLeave={() => setHoveredPhoto(null)}
        onPointerCancel={() => setHoveredPhoto(null)}>
        {photo ? <Image src={photo} alt={layout === "cover" ? photoLabel : `${photoLabel} ${index + 1}`} fill style={{objectPosition:`center ${cropY}%`}} sizes={layout !== "grid" ? "(max-width: 650px) 90vw, (max-width: 900px) 45vw, 30vw" : "(max-width: 650px) 42vw, (max-width: 1000px) 23vw, 200px"} /> : <div className="experience-photo-placeholder">
          {layout !== "cover" && <span className="experience-photo-index" aria-hidden="true">0{index + 1}</span>}
          <ImagePlus size={30} strokeWidth={1.2} aria-hidden="true" />
          <span className="experience-photo-label">{placeholder}</span>
        </div>}
        {hasCaption && <div className="experience-photo-caption">
          <p className="experience-card-summary">{cardSummary}</p>
        </div>}
      </div>;
    })}
  </div>;
}
