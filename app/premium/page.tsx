import Link from "next/link";
import type { ComponentType } from "react";
import type { Metadata } from "next";
import {
  ArrowRight,
  Award,
  Compass,
  History,
  Lock,
  Network,
  PenLine,
  Snowflake,
  Sparkles,
  TriangleAlert,
} from "lucide-react";
import { getVerifiedUserId } from "@/lib/supabase/server";
import { hasPremiumAccess } from "@/lib/premium";
import { premiumEnabled } from "@/lib/features";
import { subjectStyles } from "@/lib/subject-styles";
import { pageMetadata, PRIVATE_PAGE, SPEC } from "@/lib/metadata";
import {
  CatastropheMotif,
  MarkBracketsMotif,
  MarkedScriptMotif,
  TimelineMotif,
} from "@/components/premium/FeatureMotifs";

// Indexable only once premium is switched on for this environment. While the
// flag is off the page redirects to / anyway (see middleware.ts), so no
// crawler can reach it - this is the second lock, same reasoning as the
// per-student pages. Tying it to the flag rather than hard-coding noindex
// means launch is still just the one environment variable: this page and the
// sitemap entry in app/sitemap.ts both follow it, with nothing to remember.
export const metadata: Metadata = {
  ...pageMetadata({
    title: "Premium",
    description: `Premium revision tools for ${SPEC}.`,
    path: "/premium",
  }),
  ...(premiumEnabled ? {} : { robots: PRIVATE_PAGE }),
};

// How a feature card is coloured. The three subject-specific features take
// their subject's accent straight from lib/subject-styles.ts, so the premium
// grid speaks the same colour language as the free sections: blue is anatomy
// wherever you are on the site. The two cross-subject features have no
// subject, so they take the two non-subject brand colours instead - the
// premium amber and the site-wide violet. Every class is written out in full,
// for the same reason subject-styles.ts does it: Tailwind can't see class
// names built at runtime.
type Accent = {
  /** Solid fill for the icon tile and the card's top rule. */
  solidBg: string;
  /** Icon colour that reads on solidBg. */
  onSolidIcon: string;
  /** Text for the small subject chip on each card. */
  label: string;
  /** Start of the header's wash of colour, which fades to the white card. */
  fade: string;
  /** Colour of the header artwork, drawn over that fade. */
  motif: string;
};

const ANATOMY = subjectStyles["anatomy-physiology"];
const PSYCHOLOGY = subjectStyles["sports-psychology"];
const SOCIETY = subjectStyles["sport-society-history"];

const ACCENTS = {
  anatomy: {
    solidBg: ANATOMY.solidBg,
    onSolidIcon: ANATOMY.onSolidIcon,
    label: "Anatomy & Physiology",
    fade: "from-subject-anatomy/20",
    motif: "text-subject-anatomy/60",
  },
  psychology: {
    solidBg: PSYCHOLOGY.solidBg,
    onSolidIcon: PSYCHOLOGY.onSolidIcon,
    label: "Sports Psychology",
    fade: "from-subject-psychology/35",
    motif: "text-subject-psychology",
  },
  society: {
    solidBg: SOCIETY.solidBg,
    onSolidIcon: SOCIETY.onSolidIcon,
    label: "Sport, Society & History",
    fade: "from-subject-society/25",
    motif: "text-subject-society/80",
  },
  premium: {
    solidBg: "bg-amber-500",
    onSolidIcon: "text-amber-950",
    label: "Every subject",
    fade: "from-amber-400/25",
    motif: "text-amber-500/80",
  },
  highlight: {
    solidBg: "bg-blue-600",
    onSolidIcon: "text-white",
    label: "Every subject",
    fade: "from-blue-600/15",
    motif: "text-blue-600/60",
  },
} satisfies Record<string, Accent>;

type Feature = {
  name: string;
  description: string;
  icon: typeof Compass;
  /** Header-band artwork, from components/premium/FeatureMotifs.tsx. */
  motif: ComponentType<{ className?: string }>;
  accent: Accent;
  /** Grid placement at md and lg. See the grid comment in the page body. */
  layout: string;
  href: string | null;
};

// The four features that sit around the flagship card. `href` stays null
// until a feature exists: each lands in its own PR behind the same flag, and
// flips to a real route when it does.
const FEATURES: Feature[] = [
  {
    name: "History timeline",
    description:
      "Pre-industrial Britain through to the present as one continuous timeline, rather than three separate topics you have to line up yourself.",
    icon: History,
    motif: TimelineMotif,
    accent: ACCENTS.society,
    layout: "",
    href: "/premium/history-timeline",
  },
  {
    name: "Models in depth",
    description:
      "Weiner, Vealey, Steiner, Hollander, catastrophe and drive theory - each one pulled apart properly, not reduced to a definition.",
    icon: Network,
    motif: CatastropheMotif,
    accent: ACCENTS.psychology,
    layout: "",
    href: "/premium/models-in-depth",
  },
  {
    name: "Common mistakes",
    description: "The answers examiners mark down most, and what the mark scheme wanted instead.",
    icon: TriangleAlert,
    motif: MarkedScriptMotif,
    accent: ACCENTS.premium,
    layout: "",
    href: null,
  },
  {
    name: "Answering each question type",
    description:
      "How to structure a 2-marker, an 8-marker and an extended response, against what AO1, AO2 and AO3 are actually asking for.",
    icon: PenLine,
    motif: MarkBracketsMotif,
    accent: ACCENTS.highlight,
    layout: "md:col-span-2",
    href: null,
  },
];

// Perks rather than features: worth listing so people know they are included,
// deliberately not given a card of their own alongside the five above.
const EXTRAS: { name: string; description: string; icon: typeof Compass }[] = [
  {
    name: "Streak-freeze tokens",
    description: "Miss a day without losing the streak you have spent weeks building.",
    icon: Snowflake,
  },
  {
    name: "Exclusive badges",
    description: "Badges only on the paid toolkit, shown on your profile and leaderboards.",
    icon: Award,
  },
];

// The body systems the anatomy explorer covers, matching its description.
// Kept to the three it promises rather than every Applied A&P subtopic.
const ANATOMY_SYSTEMS = ["Musculoskeletal", "Cardiovascular", "Respiratory"];

function ComingSoon({ className }: { className: string }) {
  return <p className={`mt-auto pt-4 text-xs font-semibold uppercase tracking-wide ${className}`}>Coming soon</p>;
}

// The anatomy explorer. Same size as the other four, but solid anatomy blue
// where they are white, so the one feature that most clearly isn't "more
// notes" still reads as the centrepiece.
// The explorer's first stage exists, so for anyone who has premium this card
// opens it. Everyone else still sees "Coming soon": the explorer page itself
// redirects them back here, so a link would only bounce.
const ANATOMY_EXPLORER_HREF = "/premium/anatomy-explorer";

function FlagshipCard({ locked }: { locked: boolean }) {
  const shape = `relative isolate flex flex-col overflow-hidden rounded-2xl p-6 shadow-sm ${ANATOMY.solidBg}`;

  const inner = (
    <>
      {/* Oversized faint icon bleeding off the top-right - decoration only.
          The same size as the other cards now, so it stands out by colour
          and this compass rather than by taking up more of the grid. */}
      <Compass
        aria-hidden="true"
        className="pointer-events-none absolute -right-12 -top-12 -z-10 h-52 w-52 text-white/10"
        strokeWidth={1.25}
      />

      <div className="flex items-start justify-between gap-4">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-white">
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          Flagship
        </span>
        {locked && <Lock className="h-4 w-4 text-white/70" aria-label="Locked" />}
      </div>

      {/* mt-auto pushes the copy to the bottom of the tile when a taller
          neighbour in the same grid row stretches it. Otherwise the card is
          only as tall as its content, so this is a no-op and pt-10 just keeps
          the text clear of the badge. */}
      <div className="mt-auto pt-10">
        <h3 className="font-serif text-2xl font-semibold tracking-tight text-white">
          Anatomy explorer
        </h3>
        <p className={`mt-3 max-w-md text-base leading-7 ${ANATOMY.onSolidSubtext}`}>
          Work through the musculoskeletal and cardiorespiratory systems visually, instead of scrolling a wall of
          text.
        </p>

        <ul className="mt-6 flex flex-wrap gap-2">
          {ANATOMY_SYSTEMS.map((system) => (
            <li key={system} className="rounded-full border border-white/25 px-3 py-1 text-sm text-white">
              {system}
            </li>
          ))}
        </ul>

        {locked ? (
          <ComingSoon className="text-white/70" />
        ) : (
          <p className="mt-auto inline-flex items-center gap-1.5 pt-4 text-sm font-semibold text-white">
            Open the explorer <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </p>
        )}
      </div>
    </>
  );

  return locked ? (
    <div className={shape}>{inner}</div>
  ) : (
    <Link
      href={ANATOMY_EXPLORER_HREF}
      className={`${shape} transition-[transform,box-shadow] duration-200 hover:shadow-lg motion-safe:hover:-translate-y-1`}
    >
      {inner}
    </Link>
  );
}

function FeatureCard({ feature, locked }: { feature: Feature; locked: boolean }) {
  const Icon = feature.icon;
  const Motif = feature.motif;

  const inner = (
    <>
      {/* Header: a wash of the feature's colour fading down into the white
          card, so there's no hard edge between header and body, with the
          artwork drawn over it in thin lines. */}
      <div className={`relative h-24 bg-gradient-to-b to-white ${feature.accent.fade}`}>
        <Motif className={`absolute inset-0 h-full w-full ${feature.accent.motif}`} />
        {locked && <Lock className="absolute right-4 top-4 h-4 w-4 text-slate-400" aria-label="Locked" />}
        <span
          className={`absolute bottom-0 left-6 flex h-11 w-11 items-center justify-center rounded-xl shadow-sm ${feature.accent.solidBg}`}
        >
          <Icon className={`h-5 w-5 ${feature.accent.onSolidIcon}`} aria-hidden="true" />
        </span>
      </div>

      <div className="flex flex-1 flex-col px-6 pb-6 pt-4">
        <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{feature.accent.label}</p>
        <h3 className="mt-1 font-serif text-lg font-semibold tracking-tight text-slate-900">{feature.name}</h3>
        <p className="mt-2 text-sm leading-6 text-slate-600">{feature.description}</p>
        {!feature.href && <ComingSoon className="text-amber-700" />}
      </div>
    </>
  );

  const shape = `relative flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm ${feature.layout}`;

  // Only real links lift on hover. A card that moves under the cursor and then
  // does nothing reads as a broken page rather than an unfinished one, so the
  // placeholders stay still until they have somewhere to go.
  return feature.href ? (
    <Link
      href={feature.href}
      className={`${shape} transition-[transform,box-shadow] duration-200 hover:shadow-lg motion-safe:hover:-translate-y-1`}
    >
      {inner}
    </Link>
  ) : (
    <div className={shape}>{inner}</div>
  );
}

export default async function PremiumPage() {
  const userId = await getVerifiedUserId();
  const hasAccess = await hasPremiumAccess(userId);

  return (
    <div className="py-8 md:py-12">
      {/* Hero. Dark ink rather than the cream every free page sits on, so
          walking into premium feels like stepping into a different room - the
          "separate section" it is meant to be. Amber carries over from the
          paid toolkit badge in lib/badges.ts as premium's own colour. */}
      <section className="relative isolate overflow-hidden rounded-3xl bg-brand-ink px-6 py-14 text-center md:px-12 md:py-20">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-32 left-1/2 -z-10 h-80 w-[40rem] max-w-[140%] -translate-x-1/2 rounded-full bg-amber-500/25 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-40 -right-24 -z-10 h-80 w-80 rounded-full bg-blue-600/25 blur-3xl"
        />
        {/* Faint dot grid. Inline style rather than an arbitrary Tailwind
            value: a gradient with spaces in it is easy to get subtly wrong as
            a class name, and this is a one-off. */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10"
          style={{
            backgroundImage: "radial-gradient(rgba(255,255,255,0.09) 1px, transparent 1px)",
            backgroundSize: "22px 22px",
          }}
        />

        <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-400/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-amber-300">
          {hasAccess ? (
            <Award className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          {hasAccess ? "You're Premium" : "AcePE Premium"}
        </span>

        <h1 className="mx-auto mt-6 max-w-3xl font-serif text-4xl font-semibold tracking-tight text-white sm:text-5xl md:text-6xl">
          Go further than{" "}
          {/* Same drawn underline as the homepage's "in one place", in amber.
              "the notes" has no descenders, so it doesn't need the homepage's
              .hero-skip-ink halo - which paints in the cream page colour and
              would show up as a smear on this dark background. */}
          <span className="relative inline-block">
            the notes
            <span
              aria-hidden="true"
              className="hero-underline absolute inset-x-0 -bottom-1 h-1 rounded-full bg-amber-400"
            />
          </span>
          .
        </h1>

        <p className="mx-auto mt-6 max-w-xl text-lg leading-8 text-slate-300">
          {hasAccess
            ? "You have the full toolkit. Everything below is yours."
            : "Five tools built on top of the flashcards, notes and practice questions, which stay free for everyone."}
        </p>

        {/* The three subjects premium spans, in their own colours. */}
        <ul className="mt-8 flex flex-wrap justify-center gap-2">
          {[ACCENTS.anatomy, ACCENTS.psychology, ACCENTS.society].map((accent) => (
            <li
              key={accent.label}
              className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-sm text-slate-200"
            >
              <span aria-hidden="true" className={`h-2 w-2 rounded-full ${accent.solidBg}`} />
              {accent.label}
            </li>
          ))}
        </ul>

        {!hasAccess && (
          <div className="mt-10">
            {userId ? (
              <p className="text-sm text-slate-400">Premium isn&rsquo;t on sale yet &ndash; this is where it will be.</p>
            ) : (
              // Amber rather than the site-wide violet: inside premium, the
              // call to action is premium's own colour.
              <Link
                href="/login"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-amber-400 px-6 text-sm font-semibold text-amber-950 transition-colors hover:bg-amber-300"
              >
                <Lock className="h-4 w-4" aria-hidden="true" />
                Log in to continue
              </Link>
            )}
          </div>
        )}
      </section>

      {/* Every card the same size. lg: the flagship, History and Models
          across the top, then Mistakes and a double-width Question-types card
          - six cells, no gaps. md: two pairs, then Question-types across the
          full width. Below md, one column in reading order. */}
      <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
        <FlagshipCard locked={!hasAccess} />
        {FEATURES.map((feature) => (
          <FeatureCard key={feature.name} feature={feature} locked={!hasAccess} />
        ))}
      </div>

      {/* The two perks, deliberately a quieter row under the five: they are
          included, but they are not what premium is for. */}
      <section className="mt-8 rounded-2xl border border-dashed border-slate-300 px-5 py-5 md:px-6">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Also included</h2>
        <ul className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          {EXTRAS.map((extra) => {
            const Icon = extra.icon;
            return (
              <li key={extra.name} className="flex items-start gap-3">
                <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-amber-500">
                  <Icon className="h-3.5 w-3.5 text-amber-950" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-sm font-medium text-slate-900">{extra.name}</p>
                  <p className="text-sm text-slate-600">{extra.description}</p>
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      {!hasAccess && (
        <p className="mt-8 text-center text-sm text-slate-500">
          The free sections of AcePE stay free. Premium only ever adds to them.
        </p>
      )}
    </div>
  );
}
