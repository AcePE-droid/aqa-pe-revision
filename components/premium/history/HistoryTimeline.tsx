"use client";

import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type MouseEvent } from "react";
import { ArrowLeft, ArrowRight, BookOpen, Minus, Plus } from "lucide-react";
import type { StretchId, TimelinePoint, TimelineStretch } from "@/lib/history-timeline";

// One colour per era, from the --color-era-* tokens in app/globals.css, and a
// plain grey for the years between them. Lime and coral are too pale to carry
// text on white, so they are only ever fills, with dark text on top. Every
// class is written out in full because Tailwind can't see class names built at
// runtime.
type StretchStyle = { solidBg: string; onSolid: string; tint: string };

const STYLES: Record<StretchId, StretchStyle> = {
  "pre-industrial": {
    solidBg: "bg-era-pre-industrial",
    onSolid: "text-slate-900",
    tint: "bg-era-pre-industrial/25",
  },
  industrial: { solidBg: "bg-era-industrial", onSolid: "text-slate-900", tint: "bg-era-industrial/15" },
  background: { solidBg: "bg-slate-500", onSolid: "text-white", tint: "bg-slate-100" },
  modern: { solidBg: "bg-era-modern", onSolid: "text-white", tint: "bg-era-modern/10" },
};

// Must match the lg: classes below, where the line turns from vertical to
// horizontal.
const HORIZONTAL = "(min-width: 64rem)";
const isHorizontal = () => window.matchMedia(HORIZONTAL).matches;
const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const scrollBehavior = (): ScrollBehavior => (reducedMotion() ? "instant" : "smooth");

// How long a point takes to enlarge or shrink. Must match the duration-300 in
// GLIDE below: the scroll position is steered alongside those transitions.
const DURATION = 300;
const GLIDE = "motion-safe:duration-300 motion-safe:ease-in-out";

// Space kept around the point being steered: clear of the sticky site header
// (and, on a phone, the era buttons under it), and off the bottom edge.
const clearance = () => (isHorizontal() ? 96 : 152);
const BOTTOM_GAP = 24;

function PointDetail({ point, style }: { point: TimelinePoint; style: StretchStyle }) {
  return (
    // At lg the width is fixed at the open card's, so the text doesn't re-wrap
    // while the card around it is still changing size.
    <div className="px-4 pb-4 lg:w-[calc(28.5rem-2px)] lg:px-5 lg:pb-5">
      <ul className="space-y-2">
        {point.detail.map(({ lead, text }) => (
          <li key={text} className="flex gap-2.5 text-sm leading-6 text-slate-700">
            <span aria-hidden="true" className={`mt-2 h-2 w-2 shrink-0 rounded-full ${style.solidBg}`} />
            <span>
              {lead && <strong className="font-semibold text-slate-900">{lead}: </strong>}
              {text}
            </span>
          </li>
        ))}
      </ul>

      {point.compare && (
        <div className="mt-4 overflow-hidden rounded-xl border border-slate-200">
          <table className="w-full table-fixed text-left text-sm leading-5">
            <caption className="sr-only">{point.compare.columns.join(" compared with ")}</caption>
            <thead>
              <tr className={style.tint}>
                {point.compare.columns.map((column) => (
                  <th
                    key={column}
                    scope="col"
                    className="px-3 py-2 font-serif font-semibold text-slate-900 first:border-r first:border-slate-200"
                  >
                    {column}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {point.compare.rows.map((row) => (
                <tr key={row[0]} className="border-t border-slate-200">
                  {row.map((cell) => (
                    <td
                      key={cell}
                      className="px-3 py-2 align-top text-slate-700 first:border-r first:border-slate-200"
                    >
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Link
        href={point.notes.href}
        className="mt-2 inline-flex min-h-[44px] items-center gap-2 text-sm font-medium text-blue-700 hover:text-blue-800"
      >
        <BookOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>
          <span className="sr-only">Read in the notes: </span>
          <span className="underline underline-offset-2">{point.notes.label}</span>
        </span>
      </Link>
    </div>
  );
}

export default function HistoryTimeline({ stretches }: { stretches: TimelineStretch[] }) {
  // One point enlarged at a time, so the line stays readable as a line.
  const [openId, setOpenId] = useState<string | null>(null);
  const [edges, setEdges] = useState({ start: true, end: false });
  const scroller = useRef<HTMLDivElement>(null);
  const cards = useRef(new Map<string, HTMLElement>());
  const sections = useRef(new Map<StretchId, HTMLElement>());
  // The point to steer by through the change just made, and where it was.
  const anchor = useRef<{ id: string; top: number; centre: number } | null>(null);

  function updateEdges() {
    const el = scroller.current;
    if (!el) return;
    const start = el.scrollLeft < 8;
    const end = el.scrollLeft + el.clientWidth > el.scrollWidth - 8;
    setEdges((current) => (current.start === start && current.end === end ? current : { start, end }));
  }

  useEffect(() => {
    updateEdges();
    window.addEventListener("resize", updateEdges);
    return () => window.removeEventListener("resize", updateEdges);
  }, []);

  function change(next: string | null) {
    const id = next ?? visibleAnchor();
    const box = id && cards.current.get(id)?.getBoundingClientRect();
    anchor.current = id && box ? { id, top: box.top, centre: box.left + box.width / 2 } : null;
    setOpenId(next);
  }

  // What to hold still while the open point shrinks: the point itself, or if it
  // has been scrolled out of sight, whichever one is nearest the middle.
  function visibleAnchor(): string | null {
    const view = scroller.current?.getBoundingClientRect();
    if (!view) return openId;
    const horizontal = isHorizontal();
    const [from, to] = horizontal ? [view.left, view.right] : [clearance(), window.innerHeight];
    let nearest: { id: string; distance: number } | null = null;
    for (const [id, card] of cards.current) {
      const box = card.getBoundingClientRect();
      const [start, end] = horizontal ? [box.left, box.right] : [box.top, box.bottom];
      if (id === openId && end > from && start < to) return id;
      const distance = Math.abs((start + end) / 2 - (from + to) / 2);
      if (id !== openId && (!nearest || distance < nearest.distance)) nearest = { id, distance };
    }
    return nearest?.id ?? openId;
  }

  // Opening or closing a point resizes its card and its stretch of line, which
  // moves everything after it. CSS transitions do the resizing; this keeps the
  // scroll position in step on every frame, so the anchor stays put, or glides
  // to the middle if it is the one opening, instead of being thrown sideways.
  useLayoutEffect(() => {
    const from = anchor.current;
    anchor.current = null;
    const card = from && cards.current.get(from.id);
    const el = scroller.current;
    if (!from || !card || !el) return;
    const opening = openId === from.id;

    const steer = (progress: number) => {
      const box = card.getBoundingClientRect();
      const top = clearance();
      if (isHorizontal()) {
        const view = el.getBoundingClientRect();
        const target = opening ? view.left + view.width / 2 : from.centre;
        const wanted = from.centre + (target - from.centre) * progress;
        el.scrollBy({ left: box.left + box.width / 2 - wanted, behavior: "instant" });
        if (opening) {
          const below = Math.max(0, box.bottom + BOTTOM_GAP - window.innerHeight);
          window.scrollBy({ top: Math.min(below, box.top - top) * progress, behavior: "instant" });
        }
      } else {
        const lowest = opening ? window.innerHeight - BOTTOM_GAP - box.height : Infinity;
        const target = Math.max(top, Math.min(from.top, lowest));
        const wanted = from.top + (target - from.top) * progress;
        window.scrollBy({ top: box.top - wanted, behavior: "instant" });
      }
    };

    if (reducedMotion()) {
      steer(1);
      updateEdges();
      return;
    }

    let frame = 0;
    let start: number | null = null;
    const tick = (now: number) => {
      start ??= now;
      const t = Math.min(1, (now - start) / DURATION);
      steer(t * t * (3 - 2 * t));
      // One extra frame's grace, so the last one runs after the transitions end.
      if (now - start < DURATION + 40) frame = requestAnimationFrame(tick);
      else updateEdges();
    };
    frame = requestAnimationFrame(tick);

    // Let go the moment the person scrolls for themselves.
    const stop = () => cancelAnimationFrame(frame);
    window.addEventListener("wheel", stop, { passive: true });
    window.addEventListener("touchmove", stop, { passive: true });
    return () => {
      stop();
      window.removeEventListener("wheel", stop);
      window.removeEventListener("touchmove", stop);
    };
  }, [openId]);

  // A click anywhere on the timeline that isn't on a card or a control.
  function closeFromBackground(event: MouseEvent) {
    if (!openId || (event.target as Element).closest("article, button, a")) return;
    // Dragging to select a card's text can end out here; that isn't a click off.
    if (window.getSelection()?.toString()) return;
    change(null);
  }

  // The keyboard's equivalent. Focus goes back to the point's button if it was
  // inside the detail that is about to disappear.
  function closeFromKeyboard(event: KeyboardEvent) {
    if (event.key !== "Escape" || !openId) return;
    const card = cards.current.get(openId);
    if (card?.contains(document.activeElement)) card.querySelector("button")?.focus({ preventScroll: true });
    change(null);
  }

  function jumpTo(id: StretchId) {
    const section = sections.current.get(id);
    if (!section) return;
    if (isHorizontal()) {
      const el = scroller.current;
      if (!el) return;
      const left = el.scrollLeft + section.getBoundingClientRect().left - el.getBoundingClientRect().left - 56;
      el.scrollTo({ left, behavior: scrollBehavior() });
    } else {
      section.scrollIntoView({ block: "start", behavior: scrollBehavior() });
    }
    section.querySelector("h2")?.focus({ preventScroll: true });
  }

  function step(direction: 1 | -1) {
    const el = scroller.current;
    el?.scrollBy({ left: direction * el.clientWidth * 0.7, behavior: scrollBehavior() });
  }

  const arrow =
    "hidden h-11 w-11 items-center justify-center rounded-full border border-slate-300 bg-white text-slate-900 transition-colors hover:border-slate-900 disabled:border-slate-200 disabled:text-slate-300 lg:flex";

  // Points alternate above and below the line, counting straight through from
  // one stretch to the next.
  const order = new Map(stretches.flatMap(({ points }) => points).map(({ id }, i) => [id, i]));

  return (
    <div onClick={closeFromBackground} onKeyDown={closeFromKeyboard}>
      {/* Stays under the site header on a phone, where the line is several
          screens long. The offset is the header's height below lg. */}
      <div className="sticky top-[77px] z-10 -mx-2 flex items-center gap-3 bg-background px-2 py-3 lg:static">
        <div role="group" aria-label="Jump to an era" className="flex flex-1 gap-2">
          {stretches
            .filter(({ id }) => id !== "background")
            .map(({ id, dates }) => (
              <button
                key={id}
                type="button"
                onClick={() => jumpTo(id)}
                className={`min-h-[44px] flex-1 cursor-pointer whitespace-nowrap rounded-full px-2 text-xs font-semibold transition-shadow hover:shadow-md sm:flex-none sm:px-4 sm:text-sm ${STYLES[id].solidBg} ${STYLES[id].onSolid}`}
              >
                {dates}
              </button>
            ))}
        </div>
        <button type="button" aria-label="Earlier" disabled={edges.start} onClick={() => step(-1)} className={arrow}>
          <ArrowLeft className="h-5 w-5" aria-hidden="true" />
        </button>
        <button type="button" aria-label="Later" disabled={edges.end} onClick={() => step(1)} className={arrow}>
          <ArrowRight className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      {/* From lg up this scrolls sideways. Everything in it shares four rows
          through nested subgrids: era label, points above the line, the line,
          points below. That keeps the line level however tall a card gets.

          overflow-anchor off: the browser's own scroll anchoring would correct
          for the same shift as the effect above, moving the page twice. */}
      <div
        ref={scroller}
        onScroll={updateEdges}
        className="mt-2 [overflow-anchor:none] lg:overflow-x-auto lg:rounded-3xl lg:border lg:border-slate-200 lg:bg-white/60"
      >
        <div className="lg:grid lg:w-max lg:grid-flow-col lg:grid-rows-[auto_minmax(6.25rem,auto)_4rem_minmax(6.25rem,auto)] lg:px-14 lg:py-6">
          {stretches.map((stretch) => {
            const style = STYLES[stretch.id];
            return (
              <section
                key={stretch.id}
                ref={(el) => {
                  if (el) sections.current.set(stretch.id, el);
                  return () => void sections.current.delete(stretch.id);
                }}
                aria-labelledby={`stretch-${stretch.id}`}
                className="scroll-mt-[152px] pb-6 lg:row-span-4 lg:grid lg:grid-rows-subgrid lg:pb-0"
              >
                {/* Follows the scroll while its stretch of line is on screen. */}
                <div className="pb-4 lg:sticky lg:left-4 lg:w-fit lg:pb-5 lg:pr-10">
                  <h2
                    id={`stretch-${stretch.id}`}
                    tabIndex={-1}
                    className="font-serif text-lg font-semibold leading-6 tracking-tight text-slate-900 outline-none"
                  >
                    {stretch.title} <span className="whitespace-nowrap text-slate-500">{stretch.dates}</span>
                  </h2>
                  {stretch.summary && <p className="text-sm leading-6 text-slate-600">{stretch.summary}</p>}
                </div>

                <ol className="lg:row-span-3 lg:grid lg:grid-flow-col lg:grid-rows-subgrid">
                  {stretch.points.map((point) => {
                    const open = openId === point.id;
                    const above = (order.get(point.id) ?? 0) % 2 === 0;
                    return (
                      <li
                        key={point.id}
                        className={`relative pb-3 pl-9 lg:grid lg:row-span-3 lg:grid-cols-1 lg:grid-rows-subgrid lg:pb-0 lg:pl-0 motion-safe:transition-[width] ${GLIDE} ${
                          open ? "lg:w-[30rem]" : "lg:w-[6.5rem]"
                        }`}
                      >
                        {/* The line, vertical. */}
                        <span aria-hidden="true" className="lg:hidden">
                          <span className={`absolute inset-y-0 left-[7px] w-1.5 ${style.solidBg}`} />
                          <span
                            className={`absolute left-0 top-4 h-5 w-5 rounded-full border-[3px] border-slate-900 motion-safe:transition-colors ${GLIDE} ${
                              open ? "bg-slate-900" : "bg-background"
                            }`}
                          />
                        </span>

                        {/* The line, horizontal, with a stem to the card. */}
                        <span aria-hidden="true" className="relative hidden lg:row-start-2 lg:block">
                          <span className={`absolute inset-x-0 top-[29px] h-1.5 ${style.solidBg}`} />
                          <span
                            className={`absolute left-1/2 h-1/2 w-0.5 -translate-x-1/2 motion-safe:transition-colors ${GLIDE} ${above ? "top-0" : "bottom-0"} ${
                              open ? "bg-slate-900" : "bg-slate-300"
                            }`}
                          />
                          <span
                            className={`absolute left-1/2 top-[22px] h-5 w-5 -translate-x-1/2 rounded-full border-[3px] border-slate-900 motion-safe:transition-colors ${GLIDE} ${
                              open ? "bg-slate-900" : "bg-background"
                            }`}
                          />
                        </span>

                        {/* Closed cards are wider than their stretch of line and
                            overlap into the neighbours' columns, which are free
                            on this side because points alternate. */}
                        <article
                          ref={(el) => {
                            if (el) cards.current.set(point.id, el);
                            return () => void cards.current.delete(point.id);
                          }}
                          className={`rounded-2xl border bg-white motion-safe:transition-[margin,box-shadow,border-color] lg:col-start-1 ${GLIDE} ${
                            above ? "lg:row-start-1 lg:self-end" : "lg:row-start-3 lg:self-start"
                          } ${
                            open
                              ? "border-slate-900 shadow-lg lg:mx-3"
                              : "border-slate-200 shadow-sm hover:shadow-md lg:-mx-10"
                          }`}
                        >
                          <div
                            className={`relative motion-safe:transition-[padding] ${GLIDE} ${open ? "p-4 lg:p-5 lg:pb-4" : "p-3"}`}
                          >
                            <h3>
                              {/* after:inset-0 stretches the button over the
                                  whole closed card, or an open one's header. */}
                              <button
                                type="button"
                                aria-expanded={open}
                                aria-controls={`point-${point.id}`}
                                onClick={() => change(open ? null : point.id)}
                                className="block w-full cursor-pointer pr-7 text-left outline-none after:absolute after:inset-0 after:rounded-2xl focus-visible:after:outline-3 focus-visible:after:outline-offset-2 focus-visible:after:outline-blue-600"
                              >
                                <span
                                  className={`inline-block rounded-full px-2.5 font-serif font-semibold leading-6 motion-safe:transition-[font-size] ${GLIDE} ${
                                    open ? "text-base" : "text-sm"
                                  } ${style.solidBg} ${style.onSolid}`}
                                >
                                  {point.when}
                                </span>{" "}
                                <span
                                  className={`mt-1.5 block font-semibold text-slate-900 motion-safe:transition-[font-size,line-height] ${GLIDE} ${
                                    open ? "text-lg leading-7" : "text-sm leading-5"
                                  }`}
                                >
                                  {point.title}
                                </span>
                              </button>
                            </h3>
                            <span aria-hidden="true" className="absolute right-3 top-3.5 text-slate-500">
                              {open ? <Minus className="h-5 w-5" /> : <Plus className="h-5 w-5" />}
                            </span>
                          </div>
                          {/* Opens by growing a grid row from nothing to its
                              content's height, which unlike height: auto can be
                              transitioned. inert while closed, so nothing in it
                              can be tabbed to or read out. */}
                          <div
                            id={`point-${point.id}`}
                            inert={!open}
                            className={`grid grid-cols-[minmax(0,1fr)] motion-safe:transition-[grid-template-rows,opacity] ${GLIDE} ${
                              open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
                            }`}
                          >
                            <div className="min-h-0 overflow-hidden">
                              <PointDetail point={point} style={style} />
                            </div>
                          </div>
                        </article>
                      </li>
                    );
                  })}
                </ol>
              </section>
            );
          })}
        </div>
      </div>
    </div>
  );
}
