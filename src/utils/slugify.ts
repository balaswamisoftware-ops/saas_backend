/** Converts a name into a URL-safe slug (matches the frontend's `[slug]` routes). */
export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/**
 * Ensures slug uniqueness by appending a numeric suffix when needed.
 * `exists` is an async predicate (typically a repository lookup).
 */
export async function uniqueSlug(
  base: string,
  exists: (slug: string) => Promise<boolean>
): Promise<string> {
  const root = slugify(base) || "tenant";
  let candidate = root;
  let i = 1;
  while (await exists(candidate)) {
    candidate = `${root}-${i++}`;
  }
  return candidate;
}
