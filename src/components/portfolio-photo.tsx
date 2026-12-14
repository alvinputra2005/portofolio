import Image from "next/image";
import { imageUrl } from "@/lib/image-url";
import type { CSSProperties } from "react";

const bundledCoverWidths: Readonly<Record<string, number | undefined>> = {
  "/images/projects/waspadai-cover.webp": 960,
  "/images/projects/sarastra/cover-phone-aligned.webp": 1200,
  "/images/projects/sobatnira/cover-phone-aligned.webp": 1200,
  "/images/projects/finable/cover-round-face.webp": 960,
  "/images/projects/sukomulyo/cover.webp": 1440,
  "/images/projects/siroma/cover-round.webp": 1440,
  "/images/projects/panenin/cover-photo-lowered-v2.webp": 1200,
  "/images/projects/recipematch/cover-photo-lowered-v2.webp": 1200,
  "/images/projects/anabool/cover-photo-overlay.webp": 1200,
};
const bundledExperienceSizes: Readonly<Record<string, { width: number; height: number } | undefined>> = {
  "/images/experience/asprak-alpro.jpeg": { width: 960, height: 1280 },
  "/images/experience/asprak-basdat.jpeg": { width: 960, height: 1280 },
  "/images/experience/sistem-informasi/asprak-si-4.jpeg": { width: 1280, height: 720 },
};
const mediaWidths = [384, 704, 960] as const;

export function PortfolioPhoto({ src, alt, sizes, cropY, eager, intrinsic }: {
  src: string;
  alt: string;
  sizes: string;
  cropY?: number;
  eager?: boolean;
  intrinsic?: boolean;
}) {
  const fallback = imageUrl(src, 960);
  const bundledWidth = bundledCoverWidths[src];
  const sourceSet = bundledWidth
    ? `${src.replace(/\.webp$/, "-384.webp")} 384w, ${src.replace(/\.webp$/, "-704.webp")} 704w, ${src} ${bundledWidth}w`
    : fallback !== src
      ? mediaWidths.map(width => `${imageUrl(src, width)} ${width}w`).join(", ")
      : undefined;

  const knownSize = bundledWidth ? { width: bundledWidth, height: bundledWidth } : bundledExperienceSizes[src];
  const dimensions = intrinsic
    ? knownSize ?? { width: 960, height: 720 }
    : { fill: true };
  const style: CSSProperties & { "--portfolio-photo-ratio"?: number } = {
    objectPosition: cropY === undefined ? undefined : `center ${cropY}%`,
    "--portfolio-photo-ratio": intrinsic && knownSize ? knownSize.width / knownSize.height : undefined,
  };
  const image = <Image src={fallback} alt={alt} {...dimensions} sizes={sizes}
    loading={eager ? "eager" : "lazy"} fetchPriority={eager ? "high" : undefined}
    data-known-size={intrinsic && knownSize ? "true" : undefined} style={style} />;

  return sourceSet ? <picture style={intrinsic ? undefined : { position: "absolute", inset: 0 }}>
    <source srcSet={sourceSet} sizes={sizes} />{image}
  </picture> : image;
}
