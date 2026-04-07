/** Max photos in the car detail gallery (carousel + thumbs). */
export const MAX_CAR_GALLERY_IMAGES = 10;

/** Dedupe, drop empties, cap count for UI. */
export function normalizeGalleryUrls(urls: readonly string[]): string[] {
  return [...new Set(urls.filter((u) => typeof u === "string" && u.length > 0))].slice(
    0,
    MAX_CAR_GALLERY_IMAGES
  );
}

/** First gallery image if present, otherwise legacy single imageUrl. */
export function pickCoverImage(car: {
  imageUrl: string | null;
  images?: string[] | null;
}): string | null {
  const urls = car.images?.filter((u) => typeof u === "string" && u.length > 0) ?? [];
  if (urls.length > 0) return urls[0] ?? null;
  if (car.imageUrl && car.imageUrl.length > 0) return car.imageUrl;
  return null;
}
