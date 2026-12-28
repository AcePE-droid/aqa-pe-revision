import Link from "next/link";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { ArrowLeft, History } from "lucide-react";
import { getVerifiedUserId } from "@/lib/supabase/server";
import { hasPremiumAccess } from "@/lib/premium";
import { PRIVATE_PAGE } from "@/lib/metadata";
import { ERAS } from "@/lib/history-timeline";
import { subjectStyles } from "@/lib/subject-styles";
import { TimelineMotif } from "@/components/premium/FeatureMotifs";
import HistoryTimeline from "@/components/premium/history/HistoryTimeline";

// A paid tool rather than a page anyone could land on from search, so it stays
// out of the index even after premium launches. The /premium hub is the page
// that gets indexed.
export const metadata: Metadata = {
  title: "History timeline",
  description: "Sport in Britain from before 1780 to the present, as one timeline.",
  robots: PRIVATE_PAGE,
};

const SOCIETY = subjectStyles["sport-society-history"];

export default async function HistoryTimelinePage() {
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

      {/* Hero, matching Models in depth: the subject's solid accent with the
          hub card's artwork run large. Kept short so the timeline itself is on
          screen without scrolling. */}
      <section
        className={`relative isolate mt-4 overflow-hidden rounded-3xl px-6 py-8 md:px-10 md:py-10 ${SOCIETY.solidBg}`}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10"
          style={{
            backgroundImage: "radial-gradient(rgba(15,23,42,0.08) 1px, transparent 1px)",
            backgroundSize: "22px 22px",
          }}
        />
        <TimelineMotif className="pointer-events-none absolute -right-4 top-1/2 -z-10 hidden h-48 w-[36rem] -translate-y-1/2 text-slate-900/20 md:block" />

        <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-900/10 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-slate-900">
          <History className="h-3.5 w-3.5" aria-hidden="true" />
          Sport, Society &amp; History
        </span>
        <h1 className={`mt-4 font-serif text-4xl font-semibold tracking-tight sm:text-5xl ${SOCIETY.onSolidText}`}>
          History timeline
        </h1>
        <p className="mt-3 max-w-lg text-lg leading-8 text-slate-900/80">
          Three eras on one line. Open a card to see the detail.
        </p>
      </section>

      <div className="mt-8 lg:mt-6">
        <HistoryTimeline eras={ERAS} />
      </div>
    </div>
  );
}
