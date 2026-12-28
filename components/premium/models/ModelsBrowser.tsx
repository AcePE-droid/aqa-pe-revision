"use client";

import Link from "next/link";
import { useId, useState } from "react";
import { ArrowRight, BookOpen, Search, X } from "lucide-react";
import { MODELS, type ModelInDepth } from "@/lib/models-in-depth";
import type { ModelGroupInfo } from "@/lib/models-in-depth-groups";
import { subjectStyles } from "@/lib/subject-styles";

const PSYCHOLOGY = subjectStyles["sports-psychology"];

type PaperFilter = "all" | 1 | 2;

// Tile columns inside a bucket panel. Wide panels put every model on one row
// at lg; half-width panels go two across from sm. Written out in full because
// Tailwind can't see class names built at runtime.
const WIDE_COLUMNS: Record<number, string> = {
  1: "",
  2: "sm:grid-cols-2",
  3: "sm:grid-cols-2 lg:grid-cols-3",
  4: "sm:grid-cols-2 lg:grid-cols-4",
};

function matches(model: ModelInDepth, group: ModelGroupInfo, query: string): boolean {
  if (!query) return true;
  const haystack = `${model.name} ${group.name} ${group.topicName}`.toLowerCase();
  return query
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((word) => haystack.includes(word));
}

function ModelTile({ model, number, summary }: { model: ModelInDepth; number: number; summary?: string }) {
  const Icon = model.icon;
  return (
    <li>
      <Link
        href={`/premium/models-in-depth/${model.slug}`}
        className={`group flex h-full min-h-[44px] items-center gap-3 rounded-xl border border-slate-200 bg-white p-3 transition-[border-color,background-color,box-shadow] duration-200 hover:border-subject-psychology hover:shadow-sm ${PSYCHOLOGY.hoverBg}`}
      >
        <span
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${PSYCHOLOGY.solidBg}`}
        >
          <Icon className={`h-5 w-5 ${PSYCHOLOGY.onSolidIcon}`} aria-hidden="true" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-serif text-xs text-slate-400">{String(number).padStart(2, "0")}</span>
          <span className="block text-sm font-medium leading-5 text-slate-900">{model.name}</span>
          {summary && <span className="mt-1 block text-xs leading-5 text-slate-500">{summary}</span>}
        </span>
        <ArrowRight
          className="h-4 w-4 shrink-0 text-slate-300 transition-[color,transform] duration-200 group-hover:text-slate-700 motion-safe:group-hover:translate-x-0.5"
          aria-hidden="true"
        />
      </Link>
    </li>
  );
}

function GroupPanel({
  group,
  models,
  numbers,
  summaries,
}: {
  group: ModelGroupInfo;
  models: ModelInDepth[];
  numbers: Map<string, number>;
  summaries: Record<string, string>;
}) {
  const columns = group.wide ? WIDE_COLUMNS[models.length] : models.length > 1 ? "sm:grid-cols-2" : "";
  return (
    <section
      aria-labelledby={`group-${group.subtopicId}`}
      className={`relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 ${
        group.wide ? "lg:col-span-2" : ""
      }`}
    >
      {/* Accent rule down the left edge: the psychology colour, as on every
          subject-scoped card across the site. */}
      <span aria-hidden="true" className={`absolute inset-y-0 left-0 w-1 ${PSYCHOLOGY.solidBg}`} />

      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{group.topicName}</p>
          <h3
            id={`group-${group.subtopicId}`}
            className="mt-1 font-serif text-xl font-semibold tracking-tight text-slate-900"
          >
            {group.name}
          </h3>
        </div>
        <Link
          href={group.notesHref}
          className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <BookOpen className="h-4 w-4" aria-hidden="true" />
          Notes
        </Link>
      </div>

      <ul className={`mt-4 grid gap-3 ${columns}`}>
        {models.map((model) => (
          <ModelTile
            key={model.slug}
            model={model}
            number={numbers.get(model.slug) ?? 0}
            summary={summaries[model.slug]}
          />
        ))}
      </ul>
    </section>
  );
}

export default function ModelsBrowser({
  groups,
  summaries,
}: {
  groups: ModelGroupInfo[];
  /** Each model's one-line "Simply", by slug. Passed in from the server so the
   *  full written content stays out of the browser bundle. */
  summaries: Record<string, string>;
}) {
  const [paper, setPaper] = useState<PaperFilter>("all");
  const [query, setQuery] = useState("");
  const searchId = useId();

  // Each model keeps the same number whatever is filtered, so "07" always
  // means the same tile, here and on its own page.
  const ordered = groups.flatMap((group) => MODELS.filter((m) => m.subtopicId === group.subtopicId));
  const numbers = new Map(ordered.map((m, i) => [m.slug, i + 1]));

  const countFor = (filter: PaperFilter) =>
    groups
      .filter((g) => filter === "all" || g.paperNumber === filter)
      .reduce((sum, g) => sum + MODELS.filter((m) => m.subtopicId === g.subtopicId).length, 0);

  const visible = groups
    .filter((g) => paper === "all" || g.paperNumber === paper)
    .map((group) => ({
      group,
      models: MODELS.filter((m) => m.subtopicId === group.subtopicId && matches(m, group, query.trim())),
    }))
    .filter(({ models }) => models.length > 0);

  const shown = visible.reduce((sum, { models }) => sum + models.length, 0);
  const papers = ([1, 2] as const).filter((n) => visible.some(({ group }) => group.paperNumber === n));

  const filters: { value: PaperFilter; label: string }[] = [
    { value: "all", label: "All" },
    { value: 1, label: "Paper 1" },
    { value: 2, label: "Paper 2" },
  ];

  return (
    <div>
      {/* Controls. From sm up they stick under the site header so the filters
          stay in reach while scrolling a long list; on a phone the stacked bar
          would take too much of the screen, so it scrolls away. The offsets
          are the header's height (components/Header.tsx): 77px with the menu
          button, 61px once the full nav shows at lg. */}
      <div className="z-20 sm:sticky sm:top-[77px] lg:top-[61px] -mx-2 bg-background px-2 py-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div role="group" aria-label="Filter by paper" className="flex flex-wrap gap-2">
            {filters.map(({ value, label }) => {
              const active = paper === value;
              return (
                <button
                  key={label}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setPaper(value)}
                  className={`inline-flex min-h-[44px] items-center gap-2 rounded-full border px-4 text-sm font-medium transition-colors ${
                    active
                      ? "border-slate-900 bg-slate-900 text-white"
                      : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:text-slate-900"
                  }`}
                >
                  {label}
                  <span
                    className={`rounded-full px-1.5 text-xs tabular-nums ${
                      active ? "bg-white/15 text-white" : "bg-slate-100 text-slate-500"
                    }`}
                  >
                    {countFor(value)}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="relative sm:w-72">
            <label htmlFor={searchId} className="sr-only">
              Search models
            </label>
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              id={searchId}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search models"
              autoComplete="off"
              className="min-h-[44px] w-full rounded-full border border-slate-200 bg-white pl-9 pr-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-400 focus:outline-none focus:ring-2 focus:ring-subject-psychology/50 [&::-webkit-search-cancel-button]:hidden"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear search"
                className="absolute right-1 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </div>

      <p aria-live="polite" className="sr-only">
        {shown === 1 ? "1 model shown" : `${shown} models shown`}
      </p>

      {papers.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-dashed border-slate-300 px-6 py-12 text-center">
          <p className="font-serif text-lg font-semibold text-slate-900">No models match &ldquo;{query.trim()}&rdquo;</p>
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setPaper("all");
            }}
            className="mt-3 inline-flex min-h-[44px] items-center text-sm font-medium text-blue-600 hover:text-blue-700"
          >
            Show all models
          </button>
        </div>
      ) : (
        papers.map((n) => (
          <div key={n} className="mt-8 first:mt-6">
            <div className="flex items-baseline gap-3">
              <h2 className="font-serif text-2xl font-semibold tracking-tight text-slate-900">Paper {n}</h2>
              <div aria-hidden="true" className="h-px flex-1 bg-slate-200" />
            </div>
            <div className="mt-4 grid gap-6 lg:grid-cols-2">
              {visible
                .filter(({ group }) => group.paperNumber === n)
                .map(({ group, models }) => (
                  <GroupPanel
                    key={group.subtopicId}
                    group={group}
                    models={models}
                    numbers={numbers}
                    summaries={summaries}
                  />
                ))}
            </div>
          </div>
        ))
      )}
    </div>
  );
}
