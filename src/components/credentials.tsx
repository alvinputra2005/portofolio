"use client";

import Image from "next/image";
import { useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { ChevronLeft, ChevronRight, FileBadge, ImagePlus } from "lucide-react";
import type { Credential } from "@/data/portfolio";
import localDocuments from "@/data/local-credentials.json";
import previewBounds from "@/data/credential-preview-bounds.json";
import { messages } from "@/data/translations";
import { articleCopy } from "@/lib/cms/articles";
import { newestFirstByDate } from "@/lib/date-order";
import type { ManagedCredential } from "@/lib/cms/content";
import { useContent } from "./content-provider";
import dynamic from "next/dynamic";

const CredentialDetail = dynamic(() => import("./credential-detail"));
import { Reveal } from "./reveal";

const bundledCredentials = localDocuments.credentials as ManagedCredential[];
const bundledIds = new Set(bundledCredentials.map(item => item.id));
const imageSizes: Record<string, { width: number; height: number }> = localDocuments.images;
const previewFrames: Record<string, { left: number; top: number; width: number; height: number }> = previewBounds;

export function Credentials() {
  const copy = messages.en;
  const { credentials } = useContent();
  const [filter, setFilter] = useState<Credential["kind"]>("certificate");
  const [group, setGroup] = useState(0);
  const [detail, setDetail] = useState<ManagedCredential | null>(null);
  const gesture = useRef<{ x: number; y: number; pointerId: number } | null>(null);
  const suppressClick = useRef(false);
  const documents = useMemo(() => newestFirstByDate([...bundledCredentials, ...credentials.filter(item => !item.isPlaceholder && !bundledIds.has(item.id))].filter(item => item.kind === filter)), [credentials, filter]);
  const cardsPerGroup = 3;
  const count = documents.length;
  const groupCount = Math.ceil(count / cardsPerGroup);
  const activeGroup = groupCount ? group % groupCount : 0;
  const first = activeGroup * cardsPerGroup;
  const visibleDocuments = documents.slice(first, first + cardsPerGroup);
  const categories = [
    ["certificate", copy.certificate], ["award", copy.award],
    ["activity", copy.activity],
  ] as const;
  const category = (kind: Credential["kind"]) => categories.find(([value]) => value === kind)?.[1];
  const summary = (document: ManagedCredential) => document.description || ({
    certificate: `Learning and training documentation for ${document.title}.`,
    award: `Certificate and documentation from ${document.title}.`,
    activity: `Workshop documentation: ${document.title}.`,
  })[document.kind];

  function move(direction: number) {
    if (groupCount > 1) setGroup((activeGroup + direction + groupCount) % groupCount);
  }
  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    event.currentTarget.focus({ preventScroll: true });
    if (event.key === "ArrowLeft") move(-1);
    else if (event.key === "ArrowRight") move(1);
    else setGroup(event.key === "Home" ? 0 : Math.max(groupCount - 1, 0));
  }
  function onPointerDown(event: PointerEvent<HTMLDivElement>) {
    if (!event.isPrimary || event.button !== 0) return;
    gesture.current = { x: event.clientX, y: event.clientY, pointerId: event.pointerId };
    suppressClick.current = false;
  }
  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    const start = gesture.current;
    if (!start || start.pointerId !== event.pointerId) return;
    const dx = Math.abs(event.clientX - start.x);
    if (dx > 12 && dx > Math.abs(event.clientY - start.y)) {
      suppressClick.current = true;
      event.currentTarget.setPointerCapture(event.pointerId);
    }
  }
  function onPointerUp(event: PointerEvent<HTMLDivElement>) {
    const start = gesture.current;
    if (!start || start.pointerId !== event.pointerId) return;
    gesture.current = null;
    const dx = event.clientX - start.x;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(event.clientY - start.y)) move(dx < 0 ? 1 : -1);
  }

  return <section className="reference-experience credentials-section" id="sertifikat" aria-labelledby="credentials-title">
    <div className="container credentials-layout">
      <Reveal><h2 className="reference-experience-title" id="credentials-title"><mark>{copy.credentialsTitle}</mark></h2></Reveal>
      <div className="credential-filters" role="group" aria-label={copy.credentialFilter}>
        {categories.map(([value, label]) => <button key={value} type="button" aria-pressed={filter === value} aria-controls="credential-gallery" onClick={() => { setFilter(value); setGroup(0); setDetail(null); }}>{label}</button>)}
      </div>
      <div id="credential-gallery" className="credential-gallery" role="group" aria-label={`${category(filter)}: ${copy.credentialsGallery}`} tabIndex={0} onKeyDown={onKeyDown}>
        <div className="reference-experience-grid credential-grid" data-group-index={activeGroup} data-columns={cardsPerGroup} style={{ "--credential-columns": cardsPerGroup } as CSSProperties} onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={() => { gesture.current = null; }} onLostPointerCapture={event => { if (event.target === event.currentTarget) gesture.current = null; }}>
          {visibleDocuments.map(document => {
            const cover = document.photos.find(Boolean);
            const coverSize = cover ? imageSizes[cover] : undefined;
            const frame = cover ? previewFrames[cover] : undefined;
            return <article className="credential-card reference-experience-column" key={document.id} data-document-id={document.id} aria-labelledby={`${document.id}-title`}>
              <div className="reference-experience-meta reference-experience-meta--with-range">
                <div className={`reference-experience-logo${document.logo ? " has-image" : ""}`}>
                  {document.logo ? <Image src={document.logo} alt={`${document.issuer} logo`} width={50} height={50} /> : <FileBadge size={24} strokeWidth={1.4} aria-hidden="true" />}
                </div>
                <div><h3 className="reference-experience-company" id={`${document.id}-title`} title={document.title}>{document.cardTitle || document.title}</h3><p className="reference-experience-period">{document.issuer || category(document.kind)}</p>{(document.dateRange || document.year) && <p className="reference-experience-date-range">{document.dateRange || document.year}</p>}</div>
              </div>
              <button className="article-card-link credential-card-button" type="button" aria-label={`${articleCopy.en.viewDetails}: ${document.title}`} aria-describedby={`${document.id}-summary`} onClick={event => {
                if (suppressClick.current && event.detail > 0) { suppressClick.current = false; return; }
                suppressClick.current = false;
                setDetail(document);
              }}>
                <span className="credential-card-preview" style={{ "--credential-cover-ratio": frame ? frame.width / frame.height : coverSize ? coverSize.width / coverSize.height : 4 / 3 } as CSSProperties}>
                  {cover ? <span className="credential-preview-viewport"><span className="credential-preview-image" style={frame && coverSize ? {width: `${coverSize.width / frame.width * 100}%`, height: `${coverSize.height / frame.height * 100}%`, left: `${-frame.left / frame.width * 100}%`, top: `${-frame.top / frame.height * 100}%`} : undefined}><Image src={cover} alt={document.title} fill sizes="(max-width: 650px) 90vw, (max-width: 900px) 45vw, 30vw" draggable={false} /></span></span> : <span className="credential-detail-placeholder"><ImagePlus size={32} aria-hidden="true" />{copy.credentialDocumentComing}</span>}
                  <span className="experience-photo-caption credential-card-caption" id={`${document.id}-summary`}><span className="experience-card-summary">{summary(document)}</span></span>
                </span>
                <span className="article-card-action" aria-hidden="true">{articleCopy.en.viewDetails}</span>
              </button>
            </article>;
          })}
        </div>
        {!count && <p className="credential-empty" role="status">{copy.credentialsComing}</p>}
        {groupCount > 1 && <>
          <div className="credential-controls">
            <button className="credential-control" type="button" aria-label={copy.credentialPrevious} onClick={() => move(-1)}><ChevronLeft size={21} aria-hidden="true" /></button>
            <div className="credential-dots" role="group" aria-label={copy.credentialChoose}>
              {Array.from({ length: groupCount }, (_, index) => <button key={index} type="button" aria-label={`${copy.credentialGoTo} ${index + 1}`} aria-current={index === activeGroup ? "true" : undefined} onClick={() => setGroup(index)} />)}
            </div>
            <button className="credential-control" type="button" aria-label={copy.credentialNext} onClick={() => move(1)}><ChevronRight size={21} aria-hidden="true" /></button>
          </div>
          <p className="credential-counter" role="status" aria-live="polite">{first + 1}–{Math.min(first + cardsPerGroup, count)} {copy.credentialOf} {count}</p>
        </>}
      </div>
      {detail && <CredentialDetail detail={detail} category={category(detail.kind) ?? ""} onClose={() => setDetail(null)} />}
    </div>
  </section>;
}
