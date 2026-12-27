export function getSiteUrl(): URL {
  const configuredUrl = process.env.NEXT_PUBLIC_SITE_URL;
  if (!configuredUrl) {
    if (process.env.NODE_ENV === "development") {
      return new URL("http://localhost:3000");
    }

    throw new Error(
      "NEXT_PUBLIC_SITE_URL is required outside development. Set it to the canonical production origin, for example https://yourdomain.in."
    );
  }

  let url: URL;
  try {
    url = new URL(configuredUrl);
  } catch {
    throw new Error("NEXT_PUBLIC_SITE_URL must be a valid absolute URL.");
  }

  if (url.username || url.password || url.pathname !== "/" || url.search || url.hash) {
    throw new Error("NEXT_PUBLIC_SITE_URL must contain only the canonical origin (no path, query, or credentials).");
  }

  if (url.protocol !== "https:" && process.env.NODE_ENV !== "development") {
    throw new Error("NEXT_PUBLIC_SITE_URL must use HTTPS in production.");
  }

  return new URL(url.origin);
}
