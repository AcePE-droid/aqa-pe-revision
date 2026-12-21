import Link from "next/link";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";
import { getVerifiedUserId } from "@/lib/supabase/server";
import { hasPremiumAccess } from "@/lib/premium";
import { PRIVATE_PAGE } from "@/lib/metadata";
import AnatomyExplorerLoader from "@/components/premium/anatomy/AnatomyExplorerLoader";

// A paid tool rather than a page anyone could land on from search, so it stays
// out of the index even after premium launches. The /premium hub is the page
// that gets indexed.
export const metadata: Metadata = {
  title: "Anatomy explorer",
  description: "Explore the bones, joints and muscles of the human body in 3D.",
  robots: PRIVATE_PAGE,
};

export default async function AnatomyExplorerPage() {
  // The real paywall. middleware.ts only decides whether /premium exists in
  // this environment at all; this decides whether this person may use it.
  const userId = await getVerifiedUserId();
  if (!(await hasPremiumAccess(userId))) redirect("/premium");

  return (
    <div className="py-8 md:py-12">
      <Link
        href="/premium"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Premium
      </Link>
      <h1 className="mt-4 font-serif text-3xl font-semibold tracking-tight text-slate-900">
        Anatomy explorer
      </h1>
      <p className="mt-2 max-w-2xl text-slate-600">
        The full skeleton, from the cranium to the phalanges, and the muscles of the body. Spin the model
        round and click a bone to identify it, or a joint marker to see its type, articulating bones and
        muscle pairs. Switch to Muscles to pick out the specification muscles and their antagonistic pairs.
      </p>

      <div className="mt-8">
        <AnatomyExplorerLoader />
      </div>

      {/* Required by both licences. Keep it on the page. */}
      <p className="mt-6 text-xs leading-5 text-slate-500">
        3D model from{" "}
        <a href="https://www.z-anatomy.com" className="underline hover:text-slate-700">
          Z-Anatomy
        </a>
        , licensed{" "}
        <a href="https://creativecommons.org/licenses/by-sa/4.0/" className="underline hover:text-slate-700">
          CC BY-SA 4.0
        </a>
        , based on BodyParts3D, &copy; The Database Center for Life Science, licensed{" "}
        <a href="https://creativecommons.org/licenses/by/4.0/" className="underline hover:text-slate-700">
          CC BY 4.0
        </a>
        . Adapted for AcePE: reduced to the bones of the skeleton and the muscles. The
        explorer and its adapted model are shared under CC BY-SA 4.0.
      </p>
    </div>
  );
}
