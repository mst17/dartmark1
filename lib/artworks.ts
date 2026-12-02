import artworkData from "@/data/artworks.json";

export interface Artwork {
  readonly id: string;
  readonly slug: string;
  readonly title: string;
  readonly description: string;
  readonly pdf: string;
  readonly thumbnail?: string;
}

const artworks: readonly Artwork[] = artworkData;

export function getArtworks(): readonly Artwork[] {
  return artworks;
}
