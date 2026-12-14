"use client";

import {useEffect, useState} from "react";
import {api, assetUrl, renewMediaImage} from "./api";
import {MediaField} from "./media-field";

type Item = {id: string; name: string; mime: string; size: number; url?: string};

export function MediaLibrary() {
  const [items, setItems] = useState<Item[]>([]);
  const [error, setError] = useState("");
  const [uploaded, setUploaded] = useState("");
  const [query, setQuery] = useState("");

  useEffect(() => {
    let active = true;
    api<{media: Item[]}>("/media").then(result => { if (active) setItems(result.media); })
      .catch(error => { if (active) setError((error as Error).message); });
    return () => { active = false; };
  }, [uploaded]);

  async function remove(item: Item) {
    if (!confirm(`Delete file “${item.name}” from storage?`)) return;
    try {
      await api(`/media/${item.id}`, {method: "DELETE"});
      const result = await api<{media: Item[]}>("/media");
      setItems(result.media);
    } catch (error) {
      setError((error as Error).message);
    }
  }

  const search = query.toLowerCase();
  return <>
    <header className="admin-page-heading"><h1>Media library</h1><p>Draft files become public when you publish the content that uses them.</p></header>
    {error && <p role="alert" className="admin-error">{error}</p>}
    <div className="admin-note"><MediaField value={uploaded} onChange={setUploaded}/></div>
    <input className="admin-library-search" aria-label="Search files" placeholder="Search files…" value={query} onChange={event => setQuery(event.target.value)}/>
    <div className="admin-media-grid">
      {items.filter(item => item.name.toLowerCase().includes(search)).map(item => <article key={item.id}>
        {item.mime.startsWith("image/") ?
          // Signed media URLs can expire; the native image supports renewal on error.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={item.url || assetUrl(`media:${item.id}`)} loading="lazy" onError={event => renewMediaImage(event.currentTarget, `media:${item.id}`)} alt={item.name}/> :
          <a href={assetUrl(`media:${item.id}`)} target="_blank" rel="noreferrer">PDF ↗</a>}
        <strong>{item.name}</strong><small>{(item.size / 1024).toFixed(0)} KB</small>
        <button className="admin-text-button danger" onClick={() => remove(item)}>Delete file</button>
      </article>)}
    </div>
  </>;
}
