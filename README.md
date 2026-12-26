# Print Marketplace Starter

A mobile-first marketplace MVP for ordering prints from local copy shops. Customers upload documents, choose print options, see a server-verified quote, pay through Razorpay Checkout, and collect with a one-time pickup code. Shop owners can register, manage incoming orders, and verify pickup; admins can approve shops and manage the platform fee.

## Project structure

```text
src/
  app/
    shops/               # Searchable nearby shop listing
    contact/              # Support contact page
    faq/                  # FAQ page with FAQPage structured data
    api/
      admin/              # Fee, shop approval, overview, complaints, refunds
      complaints/         # Customer complaint submission
      cron/               # Expired document cleanup
      orders/             # Order creation and signed-upload finalization
      payments/           # Razorpay create, signature verification, webhooks
      shop/               # Registration, prices, order status, file links, availability
      shops/              # Public approved-shop catalogue
    globals.css
    layout.tsx
    page.tsx              # Responsive customer, shop, and admin experiences
  components/
    landing/              # Header, hero, benefits, services, preview, and footer
    shops/                # Search, location, map, filters, cards, and results
    FAQ.jsx               # Reusable homepage and FAQ-page accordion
    HowItWorks.jsx        # Reusable printing steps and options
  lib/
    pricing.ts            # Shared quote and page-range helpers
    pickup-code.ts        # HMAC-protected pickup code storage/verification
    shops.ts              # Demo catalogue
    supabase/              # Browser and server Supabase clients
  config/
    brand.config.ts       # Placeholder brand name, tagline, and empty logo slot
    theme.config.ts       # Shared palette and font tokens
supabase/
  schema.sql              # Tables, indexes, RLS, and private storage bucket
  nearby-search.sql       # PostGIS, full-text search, saved locations, and rate limits
  seed.sql                # Five example shops around Bengaluru
```

## Local setup

Requirements: Node.js 20.9+, npm, and a modern browser.

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). With `NEXT_PUBLIC_DEMO_MODE=true`, the customer flow, shop dashboard, and admin approval screen use in-memory demo data and work without external accounts. Demo changes are not persisted.

## Landing page

The homepage is composed from reusable sections in `src/components/landing`: `Header`, `Hero`, `TrustStrip`, `HowItWorks`, `Services`, `ShopPreview`, `Features`, `ShopOwnerCTA`, `Testimonials`, `FAQ`, and `Footer`. Shared `Reveal` and `SectionHeading` components provide reduced-motion-aware scroll reveals. The existing document upload and nearby-shop flows remain connected to the page.

The wordmark, primary and secondary taglines, complete palette, and blank logo-slot path are centralized in `src/config/brand.config.ts`. Update that file to rebrand the UI; the logo slot intentionally stays empty until you provide an asset. `src/config/theme.config.ts` and `tailwind.config.ts` expose those shared design tokens to Tailwind. The English/Tamil toggle is managed by `LanguageContext` and persisted in local storage. CSS animations and an `IntersectionObserver` power the floating mock order and scroll reveals without shipping an animation library. The layout loads Outfit, Inter, and Noto Sans Tamil with `font-display: swap`; Tamil is not preloaded. Run the app with `npm run dev`; use `npm run typecheck` and `npm run build` to validate changes.

## Homepage and FAQ

The homepage imports and renders the shared sections from `src/components`:

```jsx
import FAQ from "@/components/FAQ";
import HowItWorks from "@/components/HowItWorks";

// Place these in the homepage where the sections should appear.
<HowItWorks />
<FAQ />
```

The same `<FAQ />` component is rendered at `/faq`. Its questions and answers are stored in an array in `FAQ.jsx`, and the page includes matching FAQPage JSON-LD structured data. Update the support details in `src/app/contact/page.tsx` if they change.

Useful commands:

```bash
npm run typecheck
npm run build
npm start
```

## Supabase and live mode

1. Create a Supabase project. In **Project Settings → API**, copy the project URL, anon key, and service-role key into `.env.local`.
2. Run `supabase/schema.sql` once in the Supabase SQL Editor. It creates the tables and the private `print-files` bucket. Never expose the service-role key to the browser.
3. Run `supabase/nearby-search.sql` after the base schema. It enables PostGIS and `pg_trgm`, creates the spatial/search indexes and nearby-search RPC, and adds database-backed API rate limits.
4. Configure Supabase Auth email OTP and/or an SMS provider under **Authentication → Providers**. The app uses Supabase `signInWithOtp`; phone authentication requires an enabled SMS provider.
5. Create two accounts through the sign-in UI: `shopowner@example.test` and `student@example.test`. Use inboxes/phone numbers you control to receive OTPs.
6. Run `supabase/seed.sql` in the SQL Editor. It creates five approved sample shops around Bengaluru for the owner account. To grant your own administrator account access, run:

   ```sql
   update public.profiles
   set role = 'admin'
   where id = (select id from auth.users where email = 'admin@your-domain.test');
   ```

7. Copy the following values into `.env.local` and set `NEXT_PUBLIC_DEMO_MODE=false`:

   ```dotenv
   NEXT_PUBLIC_SITE_URL=https://yourdomain.in
   NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
   SUPABASE_SERVICE_ROLE_KEY=YOUR_SERVER_ONLY_SERVICE_ROLE_KEY
   PICKUP_CODE_SECRET=YOUR_LONG_RANDOM_SERVER_SECRET
   RAZORPAY_KEY_ID=rzp_test_...
   RAZORPAY_KEY_SECRET=YOUR_RAZORPAY_TEST_SECRET
   RAZORPAY_WEBHOOK_SECRET=YOUR_WEBHOOK_SECRET
   CRON_SECRET=YOUR_LONG_RANDOM_CRON_SECRET
   NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=YOUR_RESTRICTED_BROWSER_KEY
   GOOGLE_PLACES_API_KEY=YOUR_SERVER_ONLY_PLACES_API_KEY
   GOOGLE_PLACES_DAILY_QUOTA=500
   ```

   `PICKUP_CODE_SECRET` should be a high-entropy random value (32+ bytes). If omitted, the server-only Supabase service-role key is used to HMAC pickup codes.
8. Google Maps is optional. The browser map uses `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` (restrict it by HTTP referrer and the Maps JavaScript API). Places search/photos use `GOOGLE_PLACES_API_KEY` only on the server. Enable billing and **Places API (New)** in Google Cloud; restrict the server key to that API and your server's fixed outbound IP address. Do not apply an HTTP-referrer restriction to the server key. If the host has dynamic outbound IPs, route server requests through a fixed-egress gateway before using a production Places key. Set the Google Cloud daily request quota no higher than `GOOGLE_PLACES_DAILY_QUOTA`; the app also enforces that daily cap in Supabase, including photo fetches. Places results are request-only, sent with `no-store`, and are not written to the database; invitations store only the provider ID. Without a server Places key, nearby discovery uses Overpass/OpenStreetMap. Restart Next.js after changing environment variables.
9. Restart `npm run dev` after changing environment variables. Sign in as the sample customer, upload files, select the seeded shop, and complete payment using Razorpay test credentials. For the shop portal, sign in as the seeded shop owner. Promote a separate account to `admin` for the admin panel.

Order creation uses short-lived Supabase signed upload tokens; the browser uploads straight into the private bucket. The server verifies file signatures and PDF page counts before creating a Razorpay payment. Shop downloads are separate 60-second signed URLs and are only issued after checking the authenticated owner and shop/order relationship.

## Demo test flow

1. Start locally with `NEXT_PUBLIC_DEMO_MODE=true`.
2. In **Find a shop**, upload a PDF (PDF page counts are detected in the browser), choose B&W/color, A4/A3, sides, copies, page range, and optional finishing. Confirm the price breakdown changes.
3. Choose **Continue to payment**. Demo mode creates an order and shows a six-digit pickup code without taking payment.
4. Open **Shop portal**. Move a sample order through Received → Printing → Ready. Enter its displayed code in **Verify a pickup** to mark it collected.
5. Open **Admin** and approve/reject the sample pending shop applications. These demo actions are local to the current page session.

For a persistent test, use the seeded Supabase shops and accounts above, then use Razorpay test mode. The seed creates five approved sample shops around Bengaluru and one customer OTP account for the customer test.

## Nearby shop search

The homepage and `/shops` share `NearbyShops`. `LocationProvider` in `src/components/shops/LocationContext.jsx` is the only component that accesses browser geolocation. It stores validated `{lat, lng, areaName, source}` values in the single `marketplace-location` Local Storage key, and exposes `detectLocation()`, `setManualLocation()`, and `clearLocation()`. GPS is requested only after the user presses **Use my current location**. A high-accuracy timeout gets one low-accuracy retry; failures preserve a manual-picker option and permission-specific guidance.

The location picker uses Nominatim search and a draggable Leaflet/OpenStreetMap pin. Nearby registered shops are merged with server-side Google Places results when `GOOGLE_PLACES_API_KEY` is configured; otherwise Overpass/OpenStreetMap is used. Google Maps JavaScript is loaded only when a map is shown and uses the separate, referrer-restricted `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY`. Confirmed coordinates immediately refresh the shop results.

`GET /api/search?q=&lat=&lng=&radius=` is the Google-style search endpoint; `radius` is in metres (3,000 by default). It parses service, distance, open-now, and place intent on the server. If no shop matches inside the requested radius, the result expands through 3, 5, 10, and 25 km until at least three options are available, and reports the requested and actual radii separately. `/api/shops?lat=&lng=&radius=&q=` remains available for the existing marketplace flow. PostGIS uses `ST_DWithin` with the `shops_location_gist_idx` geography index and `ST_MakePoint(longitude, latitude)`; `supabase/nearby-search.sql` creates the columns, indexes, and RPC. Local demo mode uses the sample catalogue without Supabase credentials.

For the browser map, enable billing plus **Maps JavaScript API**, set `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY`, and restrict it to your site's HTTP referrers and that API. For Google shop results, enable **Places API (New)** and set `GOOGLE_PLACES_API_KEY` as a server-only secret (never prefix it with `NEXT_PUBLIC_`); restrict it to Places API and your server's fixed outbound IP. Set `GOOGLE_PLACES_DAILY_QUOTA` to the desired cap (1–10,000). The cap is enforced by the shared Supabase counter created in `nearby-search.sql`, so apply the base schema and that SQL before enabling Google search. Google place content and photos are fetched request-by-request and not cached; OpenStreetMap responses are cached in server memory for 60 seconds. Without a Google key, search uses Overpass/OpenStreetMap and shows its required attribution. Live registered-shop search also requires `NEXT_PUBLIC_SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`.

#### Search verification checklist

1. Search `xerox shop near me within 1 km` at a location with shops; verify the 1 km chip, distance ordering within Xeroz listings, and real distances.
2. Repeat at a location with no shops inside 1 km; verify the no-results notice, automatic 3/5/10/25 km expansion to three results when available, and notify/invite actions.
3. Search `photocopy open now`; verify only shops with confirmed open status appear.
4. Search `lamination in Dharmapuri`; verify the place is geocoded, the area/state label changes, and service details are only shown when present in the shop data.
5. Deny browser location permission, then press **Use precise location**; verify the prior area label remains, the permission message appears, and the manual picker opens.
6. Use **Change**, search a place, drag the map pin, and confirm; verify the selected location and results persist after reload.
7. At a narrow viewport, verify the list/map toggle, filter controls, and shop cards remain usable without horizontal overflow.

### Imported Dharmapuri shop listings

After applying `schema.sql` and `nearby-search.sql`, apply `supabase/migrations/20261203000000_imported_shop_listings.sql`, then run `supabase/seed-dharmapuri-shops.sql` in the Supabase SQL Editor. The seed is idempotent on imported shop name and pincode. Imported records stay unclaimed, unavailable for orders, and excluded from public results until their coordinates are confirmed.

Run `npm run geocode:dharmapuri` to geocode the supplied addresses. The script uses `GOOGLE_GEOCODING_API_KEY` when present; otherwise it uses Nominatim and retries, in order, the full address, shop name/area/pincode, a bracketed landmark/city, then the address without house number/bracketed text. Results must be within 25 km of Dharmapuri. It writes `supabase/dharmapuri-geocoding-results.json` and reports any listings that need a manual pin. To store successful coordinates on already-seeded rows, set `NEXT_PUBLIC_SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` in the server environment and run `npm run geocode:dharmapuri -- --apply`. Keep the service-role key private.

The admin tools are at `/admin/listings`. Administrators can edit, hide, or delete imports, review claims and correction/removal requests, and place a manual pin for any listing flagged **Needs manual pin**. Select **Drop map pin**, then click the exact point or drag and release the marker; the pin saves automatically. Unclaimed listings have Call/Directions links only; orders, ratings, and unverified hours are not shown.

#### Imported listing test checklist

1. Apply the migration and seed SQL twice; confirm there are exactly ten manual imports.
2. Run the geocoder and review its result file. Confirm precise points are within 25 km of Dharmapuri; place pins in `/admin/listings` for all entries still flagged for review.
3. Set the location to Dharmapuri and radius to 10 km; verify all ten appear in distance order with muted unclaimed labels. Set a different city and a 3 km radius; confirm none appear.
4. Toggle **Xeroz shops only** and **All shops**, then verify imported pins appear on the map only in the all-shops view.
5. On a phone, use Call and Directions; verify unclaimed cards have no print/order action and show no ratings or hours.
6. Submit a phone-OTP claim and a correction/removal request; review both from `/admin/listings`.

### Local results test checklist

1. **Allow GPS:** select **Use my current location**, allow the browser prompt, and confirm the area chip and results update.
2. **Deny GPS:** block location access and retry; confirm the clear permission message and manual picker appear.
3. **Timeout/unavailable:** simulate an unavailable location in browser sensors; confirm retry/manual guidance and no page crash.
4. **Manual location:** search an area or landmark, choose a result, move the draggable pin, confirm, then reload and verify the selection persists.
5. **No nearby shops:** choose a location/radius with no results; verify the larger-radius guidance and notify-me action.
6. **Mobile:** verify list/map toggle, map pin selection and card scroll, invitation share action, and filter/radius controls on a narrow viewport.

Geolocation requires HTTPS or localhost. This repository sets `Permissions-Policy: geolocation=(self)`, but cannot configure the preview host's parent iframe. If the site is embedded, the host iframe must grant `allow="geolocation"` and its Permissions-Policy must permit geolocation. If location still fails in a preview, open the URL in a full browser tab. A development-only debug panel displays secure-context status, browser permission state, coordinates/source, last API URL, results count, and the last error. Browser-console debug messages are development-only.

### Location test checklist

Test on `http://localhost:3000` or the deployed HTTPS domain:

1. **Allow GPS:** press **Use my current location**, allow the prompt, and confirm the area and nearby distance-sorted shops appear.
2. **Deny GPS:** clear the site's location permission and try again; verify the blocked message and manual picker.
3. **Block in site settings:** set Location to Block in the browser's site controls, retry, and verify the instructions and manual option.
4. **Timeout/unavailable:** in Chrome DevTools open **⋮ → More tools → Sensors**, choose a custom location or **Location unavailable**, and test the timeout/manual path. High-accuracy timeout retries once with low accuracy.
5. **Manual search:** search an area, landmark, college, or PIN; choose a result or a popular city and confirm. Without a Google key, submit the OSM search explicitly.
6. **Move pin:** drag the marker (or click the map), wait for the reverse-geocoded label, and confirm that results refresh.
7. **Switch source:** set a manual location after GPS and verify the header/results change.
8. **Reload:** confirm the validated location is restored from `marketplace-location`.
9. **Mobile:** repeat layout and permission checks in mobile Chrome and Safari. Inspect DevTools Console and Network for errors.

The automated build can check compilation and API input validation, but GPS permissions, iframe delegation, physical-device behavior, and the visual mobile Safari/Chrome layout require a real browser and cannot be verified from a terminal-only run.

## Deployment

1. Push the repository to GitHub and import it into Vercel.
2. Set `NEXT_PUBLIC_SITE_URL` to the exact canonical HTTPS origin (choose either the `www` or non-`www` host). Production requests to other hosts and HTTP are permanently redirected to it. Preview deployments are blocked from indexing.
3. Add every variable from `.env.example` in Vercel **Project Settings → Environment Variables**. For Production, use `NEXT_PUBLIC_DEMO_MODE=false`, production Supabase values, live Razorpay keys (`rzp_live_`), and unique secrets. For Preview/Development, use test Razorpay keys (`rzp_test_`) and non-production credentials.
4. Configure Supabase Auth redirect/site URLs for the canonical domain and enable the desired OTP providers. Apply `schema.sql` and `nearby-search.sql` so the approved-shop sitemap can read `shops.updated_at`.
5. Configure Razorpay web credentials and its checkout/UPI settings. Keep the key secret server-only.
6. Deploy. The included `vercel.json` schedules `/api/cron/purge-files` daily. Vercel sends the `CRON_SECRET` bearer token; set the same secret in Vercel. On other hosting providers, configure the same daily authenticated request.
7. Supply the approved brand assets before release: `public/favicon.ico` (multi-resolution, including 16×16 and 32×32), `src/app/icon.png` (512×512), `src/app/apple-icon.png` (180×180), and `public/site.webmanifest`. Do not use a generated placeholder; the favicon and install icons are not included yet.

## MVP notes and follow-ups

- PDFs are counted exactly and previewable in the browser. DOC/DOCX/PPT/PPTX and images are safely accepted, but this MVP treats each non-PDF file as one page. Server-side LibreOffice conversion and exact Office slide/page counting should be added before using Office documents for production quotes.
- Demo shop search uses five Bengaluru sample shops and calculates distances locally. Browser GPS requires localhost/HTTPS and may require opening an embedded preview in a full browser tab. Google Maps is optional; the OSM map and location-search fallback work without a Google key.
- Supabase SQL includes shop prices, payouts, reviews, notifications, complaints, and payments. The MVP UI focuses on ordering, owner order handling, pickup verification, and shop approval; WhatsApp/SMS status notifications, payout automation, ratings UI, and customer cancellation/reorder screens remain follow-up work.
- Full admin refunds are supported through the protected `/api/admin/refund` endpoint; partial refunds are deliberately not supported in this MVP. Admin fee management and complaint triage are available through protected API routes.
- Uploaded objects are private. The cleanup cron removes documents one hour after collection or after seven days for other orders. Verify the cron is active after deployment.
