import { createClient } from "@/lib/supabase/server";

/**
 * Whether this user currently has premium access.
 *
 * The authoritative check, and the only one that gates anything that matters.
 * The `Lock` in the nav and the state of the /premium page are cosmetic; this
 * is what server components and route handlers must call before serving
 * anything paid.
 *
 * Reads through the request-scoped (anon-key) client, so Row Level Security
 * applies: the select policy on premium_access only exposes the caller's own
 * row, which means this can't be made to report on anyone else.
 *
 * Fails closed. A query error returns false rather than throwing, so a
 * Supabase blip shows a signed-in subscriber the locked page instead of an
 * error page - annoying, but never the other way round.
 */
export async function hasPremiumAccess(userId: string | null): Promise<boolean> {
  if (!userId) return false;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("premium_access")
    .select("user_id")
    .eq("user_id", userId)
    .maybeSingle();

  if (error) {
    console.warn("Could not read premium access, treating as not premium:", error.message);
    return false;
  }

  return data !== null;
}
