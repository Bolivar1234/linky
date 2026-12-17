export function HandleChangeNotice({
  saved,
  draft,
}: {
  saved: string;
  draft: string;
}) {
  return (
    <div role="status" aria-live="polite">
      {saved && draft !== saved && (
        <p className="mt-2 text-sm text-amber-800 dark:text-amber-300">
          Saving a new handle releases your old one. Someone else could claim it
          and receive visitors from your old links and QR codes. Replace them
          after saving.
        </p>
      )}
    </div>
  );
}
