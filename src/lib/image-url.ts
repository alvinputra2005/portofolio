export function imageUrl(source: string, width: 128 | 384 | 704 | 960) {
  return source.startsWith("/api/portfolio-media/")
    ? `${source.split("?")[0]}?width=${width}` : source;
}
