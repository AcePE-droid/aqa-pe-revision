"use client";

import Link from "next/link";
import { useLayoutEffect, useRef, useState } from "react";
import { ArrowRight, BookOpen, ChevronDown } from "lucide-react";
import type { Era, EraId, EraSection } from "@/lib/history-timeline";

// One colour per era, from the --color-era-* tokens in app/globals.css. Lime
// and coral are too pale to carry text on white, so they are only ever fills,
// with dark text on top. Every class is written out in full because Tailwind
// can't see class names built at runtime.
type EraStyle = { solidBg: string; onSolid: string; onSolidIcon: string; tint: string; border: string };

const ERA_STYLES: Record<EraId, EraStyle> = {
  "pre-industrial": {
    solidBg: "bg-era-pre-industrial",
    onSolid: "text-slate-900",
    onSolidIcon: "bg-slate-900/10",
    tint: "bg-era-pre-industrial/25",
    border: "border-era-pre-industrial",
  },
  industrial: {
    solidBg: "bg-era-industrial",
    onSolid: "text-slate-900",
    onSolidIcon: "bg-slate-900/10",
    tint: "bg-era-industrial/15",
    border: "border-era-industrial",
  },
  modern: {
    solidBg: "bg-era-modern",
    onSolid: "text-white",
    onSolidIcon: "bg-white/15",
    tint: "bg-era-modern/10",
    border: "border-era-modern",
  },
};

// The line itself. Solid where one era runs straight into the next, dashed
// where it doesn't: before the first era, which has no start date, and across
// 1900-1950, which none of the three covers.
const SOLID = "border-slate-400";
const DASHED = "border-dashed border-slate-400";
const LINE: Record<EraId, { before: string; after: string }> = {
  "pre-industrial": { before: DASHED, after: SOLID },
  industrial: { before: SOLID, after: DASHED },
  modern: { before: DASHED, after: SOLID },
};

// Space kept above a card when it is scrolled to, so it clears the sticky site
// header (components/Header.tsx: 77px, or 61px from lg). At lg there is also the
// 48px timeline above the cards to keep in view.
const headerClearance = () => (window.matchMedia("(min-width: 64rem)").matches ? 120 : 96);
// How much of a newly opened panel has to be on screen before it is left alone.
const MIN_PANEL_VISIBLE = 220;

function SectionBody({ section, style }: { section: EraSection; style: EraStyle }) {
  switch (section.kind) {
    case "points":
      return (
        <ul className="mt-3 space-y-2.5">
          {section.points.map(({ lead, text }) => (
            <li key={text} className="flex gap-3 text-base leading-7 text-slate-700">
              <span aria-hidden="true" className={`mt-2.5 h-2 w-2 shrink-0 rounded-full ${style.solidBg}`} />
              <span>
                {lead && <strong className="font-semibold text-slate-900">{lead}: </strong>}
                {text}
              </span>
            </li>
          ))}
        </ul>
      );

    case "statement":
      return (
        <p className={`mt-3 rounded-xl p-5 font-serif text-lg leading-8 text-slate-900 ${style.tint}`}>
          {section.text}
        </p>
      );

    case "dates":
      return (
        <ol className="mt-4 grid gap-x-6 sm:grid-cols-2 sm:gap-y-6 lg:grid-cols-4">
          {section.dates.map(({ date, text }) => (
            <li
              key={date}
              className={`border-l-2 pb-4 pl-4 last:pb-0 sm:border-l-0 sm:border-t-2 sm:pb-0 sm:pl-0 sm:pt-3 ${style.border}`}
            >
              <p className="font-serif text-xl font-semibold leading-none text-slate-900">{date}</p>
              <p className="mt-1.5 text-sm leading-6 text-slate-700">{text}</p>
            </li>
          ))}
        </ol>
      );

    case "compare":
      return (
        <div className="mt-4 overflow-hidden rounded-xl border border-slate-200">
          <table className="w-full table-fixed text-left text-sm leading-6 sm:text-base">
            <caption className="sr-only">{section.columns.join(" compared with ")}</caption>
            <thead>
              <tr className={style.tint}>
                {section.columns.map((column) => (
                  <th
                    key={column}
                    scope="col"
                    className="px-3 py-3 font-serif font-semibold text-slate-900 first:border-r first:border-slate-200 sm:px-5"
                  >
                    {column}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {section.rows.map((row) => (
                <tr key={row[0]} className="border-t border-slate-200">
                  {row.map((cell) => (
                    <td
                      key={cell}
                      className="px-3 py-3 align-top text-slate-700 first:border-r first:border-slate-200 sm:px-5"
                    >
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );

    case "topics":
      return (
        <ul className="mt-4 grid gap-4 md:grid-cols-3">
          {section.topics.map(({ name, facts }) => (
            <li key={name} className={`rounded-xl p-5 ${style.tint}`}>
              <h4 className="font-serif text-lg font-semibold text-slate-900">{name}</h4>
              <ul className="mt-2 space-y-3">
                {facts.map(({ text, background }) => (
                  <li key={text} className="text-sm leading-6 text-slate-700">
                    {background && (
                      <span className="mb-1 block w-fit rounded-full border border-slate-400 px-2 text-xs font-medium text-slate-600">
                        Background<span className="sr-only">: </span>
                      </span>
                    )}
                    {text}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      );
  }
}

function EraDetail({ era, style }: { era: Era; style: EraStyle }) {
  return (
    <>
      <div className="grid gap-8 lg:grid-cols-2">
        {era.sections.map((section) => (
          <section key={section.heading} className={section.wide ? "lg:col-span-2" : ""}>
            <h3 className="font-serif text-xl font-semibold tracking-tight text-slate-900">{section.heading}</h3>
            <SectionBody section={section} style={style} />
          </section>
        ))}
      </div>

      <div className="mt-8 border-t border-slate-200 pt-5">
        <Link
          href={era.notesHref}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-slate-700"
        >
          <BookOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
          {era.title} notes
          <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
        </Link>

        {era.notesElsewhere && (
          <div className="mt-4 text-sm leading-6 text-slate-600">
            <p>{era.notesElsewhere.intro}</p>
            <ul className="flex flex-wrap gap-x-5">
              {era.notesElsewhere.links.map(({ label, href }) => (
                <li key={href}>
                  <Link
                    href={href}
                    className="inline-flex min-h-[44px] items-center font-medium text-blue-700 underline underline-offset-2 hover:text-blue-800"
                  >
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </>
  );
}

export default function HistoryTimeline({ eras }: { eras: Era[] }) {
  // One era open at a time: at lg the detail sits in a shared space under the
  // row, and on a phone two open eras would push the third off the page.
  const [openId, setOpenId] = useState<EraId | null>(null);
  const cardRefs = useRef(new Map<EraId, HTMLElement>());
  const panelRefs = useRef(new Map<EraId, HTMLElement>());
  // Where the pressed card was on screen just before the change it caused.
  const pressed = useRef<{ id: EraId; top: number } | null>(null);

  function toggle(id: EraId) {
    const card = cardRefs.current.get(id);
    pressed.current = card ? { id, top: card.getBoundingClientRect().top } : null;
    setOpenId((current) => (current === id ? null : id));
  }

  // Opening an era closes the one above it, which on a phone would yank the
  // pressed card up the screen. Put it back where it was, then, if the detail
  // has opened mostly below the fold, bring it into view.
  useLayoutEffect(() => {
    const before = pressed.current;
    pressed.current = null;
    if (!before) return;
    const card = cardRefs.current.get(before.id);
    if (!card) return;

    window.scrollBy({ top: card.getBoundingClientRect().top - before.top, behavior: "instant" });

    const panel = openId === before.id ? panelRefs.current.get(before.id) : null;
    if (panel && window.innerHeight - panel.getBoundingClientRect().top < MIN_PANEL_VISIBLE) {
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      window.scrollBy({
        top: card.getBoundingClientRect().top - headerClearance(),
        behavior: reduced ? "instant" : "smooth",
      });
    }
  }, [openId]);

  return (
    // overflow-anchor off: the browser's own scroll anchoring would correct
    // for the same shift as the effect above, moving the page twice.
    <div className="[overflow-anchor:none] lg:grid lg:grid-cols-3 lg:gap-x-5">
      {eras.map((era, i) => {
        const style = ERA_STYLES[era.id];
        const line = LINE[era.id];
        const open = openId === era.id;
        const last = i === eras.length - 1;
        return (
          // At lg this wrapper drops out of the layout (display: contents), so
          // the three cards share a row and order-last sends the open panel
          // underneath. In the DOM each panel still directly follows its own
          // card, which is the order Tab and screen readers need.
          <div key={era.id} className={`relative pl-8 lg:contents ${last ? "" : "pb-6"}`}>
            {/* Vertical line and dot, below lg. */}
            <span
              aria-hidden="true"
              className={`absolute left-[9px] top-0 h-7 border-l-2 lg:hidden ${line.before}`}
            />
            <span
              aria-hidden="true"
              className={`absolute bottom-0 left-[9px] top-7 border-l-2 lg:hidden ${line.after}`}
            />
            <span
              aria-hidden="true"
              className={`absolute left-0 top-[18px] h-5 w-5 rounded-full border-4 border-background shadow-[0_0_0_2px_var(--foreground)] lg:hidden ${style.solidBg}`}
            />

            <div className="flex flex-col">
              {/* Horizontal line and dot, from lg up. Each half reaches
                  half-way across the column gap to meet its neighbour. */}
              <div aria-hidden="true" className="relative hidden h-12 lg:block">
                <span
                  className={`absolute right-1/2 top-[19px] border-t-2 ${i === 0 ? "left-0" : "-left-2.5"} ${line.before}`}
                />
                <span
                  className={`absolute left-1/2 top-[19px] border-t-2 ${last ? "right-0" : "-right-2.5"} ${line.after}`}
                />
                <span
                  className={`absolute left-1/2 top-2.5 h-5 w-5 -translate-x-1/2 rounded-full border-4 border-background shadow-[0_0_0_2px_var(--foreground)] ${style.solidBg}`}
                />
              </div>

              <article
                ref={(el) => {
                  if (el) cardRefs.current.set(era.id, el);
                  return () => void cardRefs.current.delete(era.id);
                }}
                className={`group relative flex flex-1 flex-col rounded-2xl border bg-white shadow-sm transition-shadow duration-200 hover:shadow-lg ${
                  open ? "border-slate-900" : "border-slate-200"
                }`}
              >
                <div
                  className={`flex items-center justify-between rounded-t-[15px] px-5 py-4 ${style.solidBg} ${style.onSolid}`}
                >
                  <p id={`era-dates-${era.id}`} className="font-serif text-2xl font-semibold tracking-tight">
                    {era.dates}
                  </p>
                  <span
                    aria-hidden="true"
                    className={`flex h-9 w-9 items-center justify-center rounded-full ${style.onSolidIcon}`}
                  >
                    <ChevronDown
                      className={`h-5 w-5 motion-safe:transition-transform motion-safe:duration-200 ${
                        open ? "rotate-180" : ""
                      }`}
                    />
                  </span>
                </div>

                <div className="flex flex-1 flex-col px-5 pb-5 pt-4">
                  <h2 className="font-serif text-xl font-semibold leading-7 tracking-tight text-slate-900">
                    {/* after:inset-0 stretches the button over the whole card,
                        so all of it is pressable while the button's name is
                        just the title, with the dates as its description. */}
                    <button
                      type="button"
                      id={`era-button-${era.id}`}
                      aria-expanded={open}
                      aria-controls={`era-panel-${era.id}`}
                      aria-describedby={`era-dates-${era.id}`}
                      onClick={() => toggle(era.id)}
                      className="cursor-pointer text-left outline-none after:absolute after:inset-0 after:rounded-2xl focus-visible:after:outline-3 focus-visible:after:outline-offset-2 focus-visible:after:outline-blue-600"
                    >
                      {era.title}
                    </button>
                  </h2>
                  <p className="mt-1.5 text-base leading-7 text-slate-600">{era.summary}</p>
                  <ul aria-label="Tags" className="mt-auto flex flex-wrap gap-1.5 pt-4">
                    {era.tags.map((tag) => (
                      <li key={tag} className={`rounded-full px-2.5 py-1 text-xs font-medium text-slate-800 ${style.tint}`}>
                        {tag}
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Joins the open card to its panel. */}
                {open && (
                  <span
                    aria-hidden="true"
                    className="absolute left-1/2 top-full h-4 w-0.5 -translate-x-1/2 bg-slate-900 lg:h-5"
                  />
                )}
              </article>
            </div>

            <div
              ref={(el) => {
                if (el) panelRefs.current.set(era.id, el);
                return () => void panelRefs.current.delete(era.id);
              }}
              id={`era-panel-${era.id}`}
              role="region"
              aria-labelledby={`era-button-${era.id}`}
              hidden={!open}
              className="era-panel-enter mt-4 rounded-2xl border border-slate-900 bg-white p-5 shadow-sm sm:p-6 lg:order-last lg:col-span-3 lg:mt-5 lg:p-8"
            >
              <EraDetail era={era} style={style} />
            </div>
          </div>
        );
      })}
    </div>
  );
}
