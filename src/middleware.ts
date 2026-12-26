import { NextResponse, type NextRequest } from "next/server";
import { getSiteUrl } from "@/lib/site-url";

const isProduction = process.env.VERCEL_ENV
  ? process.env.VERCEL_ENV === "production"
  : process.env.NODE_ENV === "production" && process.env.NEXT_PUBLIC_DEMO_MODE === "false";

export function middleware(request: NextRequest) {
  if (!isProduction) return NextResponse.next();

  const canonicalUrl = getSiteUrl();
  const forwardedHost = request.headers.get("x-forwarded-host")?.split(",")[0].trim();
  const forwardedProtocol = request.headers.get("x-forwarded-proto")?.split(",")[0].trim();
  const currentHost = (forwardedHost || request.nextUrl.host).toLowerCase();
  const currentProtocol = (forwardedProtocol || request.nextUrl.protocol.replace(":", "")).toLowerCase();

  if (currentHost === canonicalUrl.host.toLowerCase() && currentProtocol === "https") {
    return NextResponse.next();
  }

  const destination = new URL(
    `${request.nextUrl.pathname}${request.nextUrl.search}`,
    canonicalUrl
  );
  return NextResponse.redirect(destination, 308);
}

export const config = {
  matcher: "/:path*"
};
