import "server-only";
import { demoShops } from "@/lib/shops";
import { createAdminClient } from "@/lib/supabase/server";

export type PublicShop = {
  id: string;
  name: string;
  address: string;
  city: string;
  college_name: string | null;
  services: string[] | null;
  photo_url: string | null;
  is_open: boolean;
  ready_in_minutes: number;
  created_at: string;
  updated_at: string;
};

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Demo mode only when explicitly enabled
const isDemoMode = process.env.NEXT_PUBLIC_DEMO_MODE === "true";

export async function getApprovedShop(id: string): Promise<PublicShop | null> {
  if (isDemoMode) {
    const shop = demoShops.find((candidate) => candidate.id === id);
    if (!shop) return null;

    return {
      id: shop.id,
      name: shop.name,
      address: shop.area,
      city: "Bengaluru",
      college_name: null,
      services: shop.services ?? [],
      photo_url: shop.photoUrl ?? null,
      is_open: shop.isOpen !== false,
      ready_in_minutes: shop.readyInMinutes ?? 30,
      created_at: "2026-01-01T00:00:00.000Z",
      updated_at: "2026-01-01T00:00:00.000Z",
    };
  }

  // Avoid a Postgres "invalid input syntax for type uuid" error on bad ids
  if (!UUID_RE.test(id)) return null;

  // await works whether createAdminClient is sync or async
  const supabase = await createAdminClient();

  const { data, error } = await supabase
    .from("shops")
    .select(
      "id, name, address, city, college_name, services, photo_url, is_open, ready_in_minutes, created_at, updated_at"
    )
    .eq("id", id)
    .eq("status", "approved")
    .maybeSingle();

  if (error) {
    console.error(`Could not load approved shop ${id}:`, error);
    return null;
  }

  return (data as PublicShop | null) ?? null;
}
