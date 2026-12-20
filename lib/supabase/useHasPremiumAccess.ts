"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useAuthUserId } from "@/lib/supabase/useAuthUserId";

/**
 * Whether the signed-in user has premium, for the Header's lock icon.
 *
 * Cosmetic only. This decides whether "Premium" shows a padlock in the nav,
 * nothing more - anything actually paid is gated server-side by
 * hasPremiumAccess() in lib/premium.ts. Starts false so the first paint shows
 * the padlock and then drops it, rather than flashing unlocked at someone who
 * hasn't paid.
 *
 * Same shape as useIncomingFriendRequestCount: Header stays mounted across
 * client-side navigation, so the query reruns when the user id changes
 * (sign-in/out) rather than on every route change.
 */
export function useHasPremiumAccess(): boolean {
  const userId = useAuthUserId();
  const [hasAccess, setHasAccess] = useState(false);

  useEffect(() => {
    if (!userId) {
      setHasAccess(false);
      return;
    }

    let cancelled = false;
    const supabase = createClient();

    supabase
      .from("premium_access")
      .select("user_id")
      .eq("user_id", userId)
      .maybeSingle()
      .then(({ data }) => {
        if (!cancelled) setHasAccess(data !== null);
      });

    return () => {
      cancelled = true;
    };
  }, [userId]);

  return hasAccess;
}
