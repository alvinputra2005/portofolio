"use client";

import Image from "next/image";
import type {CSSProperties} from "react";
import {ExternalLink} from "lucide-react";
import {messages} from "@/data/translations";
import localDocuments from "@/data/local-credentials.json";
import type {ManagedCredential} from "@/lib/cms/content";
import {Dialog} from "./dialog";

const imageSizes: Record<string, {width:number;height:number}> = localDocuments.images;

export default function CredentialDetail({detail, category, onClose}: {detail:ManagedCredential;category:string;onClose:()=>void}) {
  const copy=messages.en;
  const detailPhotos = detail?.photos.filter((photo): photo is string => Boolean(photo)) ?? [];
  const detailRatio = Math.max(...detailPhotos.map(photo => imageSizes[photo] ? imageSizes[photo].width / imageSizes[photo].height : Math.SQRT2), .5);
  return (
      <Dialog open onClose={onClose} title={detail.title} className="credential-dialog" style={{ "--credential-dialog-ratio": detailRatio } as CSSProperties}>
        <>
          <div className="credential-detail-copy"><span className="credential-kind">{category}</span><h2>{detail.title}</h2>{(detail.issuer || detail.year || detail.dateRange) && <p>{[detail.issuer, detail.dateRange || detail.year].filter(Boolean).join(" · ")}</p>}{detail.description && <p>{detail.description}</p>}</div>
          <div className="credential-detail-pages">
            {detailPhotos.map((photo, index) => {
              const size = imageSizes[photo];
              return <figure className="credential-detail-page" key={`${photo}-${index}`}>
                <div className="credential-detail-image" style={{ "--document-ratio": size ? size.width / size.height : Math.SQRT2 } as CSSProperties}><Image src={photo} alt={`${detail.title} - ${copy.credentialPage} ${index + 1}`} width={size?.width ?? 1200} height={size?.height ?? 850} sizes="(max-width: 650px) 90vw, 640px" /></div>
                {detailPhotos.length > 1 && <figcaption>{copy.credentialPage} {index + 1} {copy.credentialOf} {detailPhotos.length}</figcaption>}
              </figure>;
            })}
          </div>
          {detail.document && <div className="credential-detail-actions"><a href={detail.document} target="_blank" rel="noreferrer" className="button button-primary">{copy.credentialOriginal}<ExternalLink size={16} aria-hidden="true" /></a></div>}
        </>
      </Dialog>
  );
}
