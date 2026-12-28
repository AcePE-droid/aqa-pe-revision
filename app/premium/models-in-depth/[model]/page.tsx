import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { ArrowLeft, ArrowRight, BookOpen, Trophy, TriangleAlert } from "lucide-react";
import { getVerifiedUserId } from "@/lib/supabase/server";
import { hasPremiumAccess } from "@/lib/premium";
import { PRIVATE_PAGE } from "@/lib/metadata";
import { getModelBySlug, MODELS, type ModelInDepth } from "@/lib/models-in-depth";
import { getModelGroups, getModelNotesHref } from "@/lib/models-in-depth-groups";
import { getModelContent } from "@/lib/models-in-depth-content";
import { subjectStyles } from "@/lib/subject-styles";
import { CatastropheMotif } from "@/components/premium/FeatureMotifs";
import ModelContentBlocks from "@/components/premium/models/ModelContentBlocks";

const PSYCHOLOGY = subjectStyles["sports-psychology"];

export async function generateMetadata({ params }: PageProps<"/premium/models-in-depth/[model]">): Promise<Metadata> {
  const { model: slug } = await params;
  const model = getModelBySlug(slug);
  return {
    title: model ? `${model.name} - Models in depth` : "Models in depth",
    robots: PRIVATE_PAGE,
  };
}

function NeighbourLink({ model, direction }: { model: ModelInDepth; direction: "previous" | "next" }) {
  const next = direction === "next";
  return (
    <Link
      href={`/premium/models-in-depth/${model.slug}`}
      className={`group flex min-h-[44px] flex-1 flex-col rounded-xl border border-slate-200 bg-white px-4 py-3 transition-colors hover:border-subject-psychology ${
        PSYCHOLOGY.hoverBg
      } ${next ? "items-end text-right" : ""}`}
    >
      <span className="inline-flex items-center gap-1 text-xs font-medium uppercase tracking-wide text-slate-500">
        {!next && <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />}
        {next ? "Next" : "Previous"}
        {next && <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />}
      </span>
      <span className="mt-1 text-sm font-medium text-slate-900">{model.name}</span>
    </Link>
  );
}

function WidgetCard({
  icon,
  iconTile,
  title,
  text,
  wide,
}: {
  icon: ReactNode;
  iconTile: string;
  title: string;
  text: string;
  /** Span both columns when the other card is missing. */
  wide: boolean;
}) {
  return (
    <section className={`rounded-2xl border border-slate-200 bg-white p-5 shadow-sm ${wide ? "sm:col-span-2" : ""}`}>
      <div className="flex items-center gap-3">
        <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${iconTile}`}>{icon}</span>
        <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500">{title}</h2>
      </div>
      <p className="mt-3 leading-7 text-slate-700">{text}</p>
    </section>
  );
}

export default async function ModelPage({ params }: PageProps<"/premium/models-in-depth/[model]">) {
  // The real paywall, as on every page under /premium.
  const userId = await getVerifiedUserId();
  if (!(await hasPremiumAccess(userId))) redirect("/premium");

  const { model: slug } = await params;
  const model = getModelBySlug(slug);
  if (!model) notFound();
  const content = getModelContent(model.slug);
  if (!content) notFound();

  const groups = getModelGroups();
  const group = groups.find((g) => g.subtopicId === model.subtopicId);
  if (!group) notFound();

  // The same order and numbering as the tiles on the landing page.
  const ordered = groups.flatMap((g) => MODELS.filter((m) => m.subtopicId === g.subtopicId));
  const index = ordered.findIndex((m) => m.slug === model.slug);
  const previous = index > 0 ? ordered[index - 1] : undefined;
  const next = index < ordered.length - 1 ? ordered[index + 1] : undefined;
  const siblings = ordered.filter((m) => m.subtopicId === model.subtopicId);

  const Icon = model.icon;

  return (
    <div className="py-8 md:py-12">
      <Link
        href="/premium/models-in-depth"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Models in depth
      </Link>

      {/* Hero: a lighter wash of the landing page's coral, so a model page
          reads as one step in from it. */}
      <section className="relative isolate mt-4 overflow-hidden rounded-3xl border border-slate-200 bg-gradient-to-br from-subject-psychology/40 via-subject-psychology/10 to-white px-6 py-8 md:px-10 md:py-12">
        <CatastropheMotif className="pointer-events-none absolute -bottom-4 right-0 hidden sm:block -z-10 h-40 w-[30rem] max-w-[110%] text-subject-psychology md:h-52" />

        <div className="flex items-start gap-4 sm:gap-5">
          <span
            className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl shadow-sm sm:h-16 sm:w-16 ${PSYCHOLOGY.solidBg}`}
          >
            <Icon className={`h-7 w-7 sm:h-8 sm:w-8 ${PSYCHOLOGY.onSolidIcon}`} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-medium uppercase tracking-wide text-slate-600">
              Paper {group.paperNumber} &middot; {group.topicName}
            </p>
            <h1 className="mt-2 font-serif text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
              {model.name}
            </h1>
            <p className="mt-2 text-sm text-slate-600">
              {group.name} &middot; Model {String(index + 1).padStart(2, "0")} of {ordered.length}
            </p>
          </div>
        </div>

        {/* The one-line version, as the first thing a student reads. */}
        <blockquote className="mt-8 max-w-2xl border-l-4 border-subject-psychology pl-4 sm:pl-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Simply</p>
          <p className="mt-1 font-serif text-xl leading-snug text-slate-900 sm:text-2xl">{content.simply}</p>
        </blockquote>

        <Link
          href={getModelNotesHref(model, group)}
          className="mt-8 inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-slate-300 bg-white/80 px-4 text-sm font-semibold text-slate-900 transition-colors hover:bg-white"
        >
          <BookOpen className="h-4 w-4" aria-hidden="true" />
          Read it in the notes
        </Link>
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <div className="min-w-0 space-y-6 lg:col-span-2">
          <section
            aria-labelledby="in-depth-heading"
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7"
          >
            <h2
              id="in-depth-heading"
              className="font-serif text-2xl font-semibold tracking-tight text-slate-900"
            >
              In depth
            </h2>
            <div className="mt-4">
              <ModelContentBlocks blocks={content.inDepth} />
            </div>
          </section>

          {(content.example || content.limitation) && (
            <div className="grid gap-6 sm:grid-cols-2">
              {content.example && (
                <WidgetCard
                  icon={<Trophy className={`h-5 w-5 ${PSYCHOLOGY.onSolidIcon}`} aria-hidden="true" />}
                  iconTile={PSYCHOLOGY.solidBg}
                  title="Sport example"
                  text={content.example}
                  wide={!content.limitation}
                />
              )}
              {content.limitation && (
                <WidgetCard
                  icon={<TriangleAlert className="h-5 w-5 text-slate-700" aria-hidden="true" />}
                  iconTile="bg-slate-100"
                  title="Limitation"
                  text={content.limitation}
                  wide={!content.example}
                />
              )}
            </div>
          )}
        </div>

        <aside aria-labelledby="siblings-heading" className="self-start rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 id="siblings-heading" className="text-xs font-medium uppercase tracking-wide text-slate-500">
            {siblings.length > 1 ? `Also in ${group.name}` : group.name}
          </h2>
          <ul className="mt-3 space-y-1">
            {siblings.map((m) => {
              const SiblingIcon = m.icon;
              const current = m.slug === model.slug;
              return (
                <li key={m.slug}>
                  <Link
                    href={`/premium/models-in-depth/${m.slug}`}
                    aria-current={current ? "page" : undefined}
                    className={`flex min-h-[44px] items-center gap-3 rounded-lg px-2 py-1.5 text-sm transition-colors ${
                      current ? `${PSYCHOLOGY.lightBg} font-semibold text-slate-900` : "text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    <SiblingIcon
                      className={`h-4 w-4 shrink-0 ${current ? "text-slate-900" : "text-slate-400"}`}
                      aria-hidden="true"
                    />
                    {m.name}
                  </Link>
                </li>
              );
            })}
          </ul>
          <Link
            href={group.notesHref}
            className="mt-4 inline-flex min-h-[44px] items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
          >
            <BookOpen className="h-4 w-4" aria-hidden="true" />
            {group.name} notes
          </Link>
        </aside>
      </div>

      {(previous || next) && (
        <nav aria-label="More models" className="mt-6 flex flex-col gap-3 sm:flex-row">
          {previous ? <NeighbourLink model={previous} direction="previous" /> : <div className="hidden flex-1 sm:block" />}
          {next ? <NeighbourLink model={next} direction="next" /> : <div className="hidden flex-1 sm:block" />}
        </nav>
      )}
    </div>
  );
}
