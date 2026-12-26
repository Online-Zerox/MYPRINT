/** @type {import('next').NextConfig} */
const isProductionDeployment = process.env.VERCEL_ENV
  ? process.env.VERCEL_ENV === "production"
  : process.env.NODE_ENV === "production" && process.env.NEXT_PUBLIC_DEMO_MODE === "false";

if (process.env.NODE_ENV === "production" && !process.env.NEXT_PUBLIC_SITE_URL) {
  throw new Error(
    "NEXT_PUBLIC_SITE_URL is required for production builds. Set it to the canonical HTTPS origin, for example https://yourdomain.in."
  );
}

if (isProductionDeployment) {
  const requiredVariables = [
    "NEXT_PUBLIC_SITE_URL",
    "NEXT_PUBLIC_DEMO_MODE",
    "NEXT_PUBLIC_SUPABASE_URL",
    "NEXT_PUBLIC_SUPABASE_ANON_KEY",
    "SUPABASE_SERVICE_ROLE_KEY",
    "PICKUP_CODE_SECRET",
    "RAZORPAY_KEY_ID",
    "RAZORPAY_KEY_SECRET",
    "RAZORPAY_WEBHOOK_SECRET",
    "CRON_SECRET"
  ];
  const missingVariables = requiredVariables.filter((name) => !process.env[name]);

  if (missingVariables.length) {
    throw new Error(
      `Missing required production environment variables: ${missingVariables.join(", ")}. Configure them in your hosting dashboard.`
    );
  }

  if (process.env.NEXT_PUBLIC_DEMO_MODE !== "false") {
    throw new Error("NEXT_PUBLIC_DEMO_MODE must be set to false in production.");
  }

  for (const name of ["PICKUP_CODE_SECRET", "CRON_SECRET"]) {
    if (process.env[name].length < 32) {
      throw new Error(`${name} must be at least 32 characters long in production.`);
    }
  }
}

const razorpayKeyId = process.env.RAZORPAY_KEY_ID;
if (razorpayKeyId) {
  const expectedPrefix = isProductionDeployment ? "rzp_live_" : "rzp_test_";
  if (!razorpayKeyId.startsWith(expectedPrefix)) {
    throw new Error(
      `RAZORPAY_KEY_ID must use the ${expectedPrefix} prefix for this deployment environment.`
    );
  }
}

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
let supabaseImagePattern;
if (supabaseUrl) {
  try {
    const parsedUrl = new URL(supabaseUrl);
    if (parsedUrl.protocol !== "https:") {
      throw new Error("NEXT_PUBLIC_SUPABASE_URL must use HTTPS.");
    }
    supabaseImagePattern = {
      protocol: "https",
      hostname: parsedUrl.hostname,
      pathname: "/storage/v1/object/public/**"
    };
  } catch (error) {
    throw new Error(
      `NEXT_PUBLIC_SUPABASE_URL must be a valid HTTPS URL: ${error instanceof Error ? error.message : "invalid URL"}`
    );
  }
}

const nonProductionDeployment = !isProductionDeployment;

const nextConfig = {
  poweredByHeader: false,
  compress: true,
  experimental: {
    serverActions: { bodySizeLimit: "20mb" }
  },
  images: {
    formats: ["image/avif", "image/webp"],
    remotePatterns: [
      { protocol: "https", hostname: "images.unsplash.com" },
      ...(supabaseImagePattern ? [supabaseImagePattern] : [])
    ]
  },
  async headers() {
    return [{
      source: "/:path*",
      headers: [
        { key: "Permissions-Policy", value: "geolocation=(self)" },
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "X-Frame-Options", value: "DENY" },
        ...(nonProductionDeployment
          ? [{ key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" }]
          : [])
      ]
    }];
  }
};

export default nextConfig;
