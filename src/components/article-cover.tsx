"use client";

import { useState, type PointerEvent } from "react";
import { PortfolioPhoto } from "./portfolio-photo";

export function ArticleCover({ src, title, caption }: { src: string; title: string; caption: string }) {
  const [hovered, setHovered] = useState(false);

  function followPointer(event: PointerEvent<HTMLElement>) {
    setHovered(event.pointerType !== "touch");
  }

  return <figure
    className={`article-cover article-cover-image${caption ? " has-caption" : ""}`}
    tabIndex={caption ? 0 : undefined}
    data-hovered={caption && hovered ? "true" : undefined}
    onPointerEnter={caption ? followPointer : undefined}
    onPointerMove={caption ? followPointer : undefined}
    onPointerLeave={caption ? () => setHovered(false) : undefined}
    onPointerCancel={caption ? () => setHovered(false) : undefined}
  >
    <PortfolioPhoto src={src} alt={title} sizes="(max-width: 760px) 90vw, (max-width: 1100px) 57vw, 650px" intrinsic eager />
    {caption && <figcaption className="experience-photo-caption">{caption}</figcaption>}
  </figure>;
}
