import Link from "next/link";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { ArrowLeft, Network } from "lucide-react";
import { getVerifiedUserId } from "@/lib/supabase/server";
import { hasPremiumAccess } from "@/lib/premium";
import { PRIVATE_PAGE } from "@/lib/metadata";
import { MODELS } from "@/lib/models-in-depth";
import { getModelGroups } from "@/lib/models-in-depth-groups";
import { MODEL_CONTENT } from "@/lib/models-in-depth-content";
import { subjectStyles } from "@/lib/subject-styles";
import { CatastropheMotif } from "@/components/premium/FeatureMotifs";
import ModelsBrowser from "@/components/premium/models/ModelsBrowser";

// A paid tool rather than a page anyone could land on from search, so it stays
// out of the index even after premium launches. The /premium hub is the page
// that gets indexed.
export const metadata: Metadata = {
  title: "Models in depth",
  description: "The sports psychology models and theories, each one pulled apart properly.",
  robots: PRIVATE_PAGE,
};

const PSYCHOLOGY = subjectStyles["sports-psychology"];

export default async function ModelsInDepthPage() {
  // The real paywall. middleware.ts only decides whether /premium exists in
  // this environment at all; this decides whether this person may use it.
  const userId = await getVerifiedUserId();
  if (!(await hasPremiumAccess(userId))) redirect("/premium");

  const groups = getModelGroups();
  const summaries = Object.fromEntries(Object.entries(MODEL_CONTENT).map(([slug, c]) => [slug, c.simply]));
  const papers = new Set(groups.map((g) => g.paperNumber));

  const stats = [
    { value: MODELS.length, label: "models" },
    { value: groups.length, label: "topics" },
    { value: papers.size, label: papers.size === 1 ? "paper" : "papers" },
  ];

  return (
    <div className="py-8 md:py-12">
      <Link
        href="/premium"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Premium
      </Link>

      {/* Hero. Solid psychology coral, so the section reads as the hub card it
          came from, blown up: the same catastrophe curve runs large across the
          right-hand side. */}
      <section
        className={`relative isolate mt-4 overflow-hidden rounded-3xl px-6 py-10 md:px-10 md:py-14 ${PSYCHOLOGY.solidBg}`}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10"
          style={{
            backgroundImage: "radial-gradient(rgba(15,23,42,0.08) 1px, transparent 1px)",
            backgroundSize: "22px 22px",
          }}
        />
        <CatastropheMotif className="pointer-events-none absolute -bottom-6 right-0 hidden sm:block -z-10 h-56 w-[38rem] max-w-[120%] text-slate-900/20 md:h-72" />

        <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-900/10 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-slate-900">
          <Network className="h-3.5 w-3.5" aria-hidden="true" />
          Sports Psychology
        </span>
        <h1
          className={`mt-5 font-serif text-4xl font-semibold tracking-tight sm:text-5xl ${PSYCHOLOGY.onSolidText}`}
        >
          Models in depth
        </h1>
        <p className={`mt-4 max-w-xl text-lg leading-8 ${PSYCHOLOGY.onSolidSubtext}`}>
          The psychology models and theories from both papers, each grouped with the ones you revise
          alongside it. Pick one to pull it apart.
        </p>

        <ul className="mt-8 flex flex-wrap gap-2 sm:gap-3">
          {stats.map(({ value, label }) => (
            <li
              key={label}
              className="flex items-baseline gap-1.5 rounded-xl bg-white/45 px-3 py-2 backdrop-blur-sm sm:px-4"
            >
              <span className="font-serif text-2xl font-semibold tabular-nums text-slate-900">{value}</span>
              <span className="text-sm text-slate-900/70">{label}</span>
            </li>
          ))}
        </ul>
      </section>

      <div className="mt-6">
        <ModelsBrowser groups={groups} summaries={summaries} />
      </div>
    </div>
  );
}
