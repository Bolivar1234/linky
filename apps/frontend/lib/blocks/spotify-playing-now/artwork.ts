type Cover = { url?: string | null } | null;

export function spotifyArtwork(images?: Cover[] | null) {
  // Spotify orders covers largest first. Keep the usual thumbnail when present.
  return (
    images?.[2]?.url?.trim() ||
    images?.find((image) => image?.url?.trim())?.url?.trim()
  );
}
