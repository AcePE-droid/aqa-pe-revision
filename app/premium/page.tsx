import Link from "next/link";
import type { Metadata } from "next";
import { Award, Compass, Lock, Snowflake } from "lucide-react";
import { getVerifiedUserId } from "@/lib/supabase/server";
import { hasPremiumAccess } from "@/lib/premium";
import { premiumEnabled } from "@/lib/features";
import { CARD_BASE_CLASSES, CARD_BORDER_DEFAULT } from "@/lib/styles";
import { pageMetadata, PRIVATE_PAGE, SPEC } from "@/lib/metadata";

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

// The paid toolkit, as listed in CLAUDE.md. `href` stays null until a feature
// actually exists: each one lands in its own PR behind this same flag, and
// flips to a real route when it does.
const PREMIUM_FEATURES: {
  name: string;
  description: string;
  icon: typeof Compass;
  href: string | null;
}[] = [
  {
    name: "Anatomy explorer",
    description:
      "Work through the musculoskeletal and cardiorespiratory systems visually, instead of scrolling a wall of text.",
    icon: Compass,
    href: null,
  },
  {
    name: "Streak-freeze tokens",
    description: "Miss a day without losing the streak you have spent weeks building.",
    icon: Snowflake,
    href: null,
  },
  {
    name: "Exclusive badges",
    description: "Badges only available on the paid toolkit, shown on your profile and leaderboards.",
    icon: Award,
    href: null,
  },
];

function FeatureCard({ feature }: { feature: (typeof PREMIUM_FEATURES)[number] }) {
  const Icon = feature.icon;

  const inner = (
    <>
      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-amber-500">
        <Icon className="h-5 w-5 text-amber-900" />
      </span>
      <h3 className="mt-4 font-serif text-lg font-semibold tracking-tight text-slate-900">
        {feature.name}
      </h3>
      <p className="mt-2 text-sm text-slate-600">{feature.description}</p>
      {!feature.href && (
        // mt-auto, with the card a flex column below, pins this to the bottom
        // of whichever card it is in. The three descriptions are different
        // lengths, so without it the labels sit at three different heights.
        <p className="mt-auto pt-3 text-xs font-medium text-amber-700">Coming soon</p>
      )}
    </>
  );

  // Deliberately not a link while href is null: a card that looks clickable
  // and does nothing reads as a broken page rather than an unfinished one.
  return feature.href ? (
    <Link
      href={feature.href}
      className={`${CARD_BASE_CLASSES} ${CARD_BORDER_DEFAULT} flex h-full flex-col hover:border-slate-300 hover:shadow-md`}
    >
      {inner}
    </Link>
  ) : (
    <div className={`${CARD_BASE_CLASSES} ${CARD_BORDER_DEFAULT} flex h-full flex-col`}>{inner}</div>
  );
}

export default async function PremiumPage() {
  const userId = await getVerifiedUserId();
  const hasAccess = await hasPremiumAccess(userId);

  return (
    <div className="py-8 md:py-12">
      {/* Hero. Amber rather than the site-wide violet, matching the gold
          accent already used for the paid toolkit badge in lib/badges.ts, so
          premium reads as its own place the moment you land on it. */}
      <section className="rounded-2xl border border-amber-100 bg-gradient-to-br from-amber-50 via-white to-slate-50 px-6 py-10 text-center md:px-10 md:py-12">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-500">
          {hasAccess ? (
            <Award className="h-6 w-6 text-amber-900" />
          ) : (
            <Lock className="h-6 w-6 text-amber-900" />
          )}
        </span>
        <h1 className="mt-5 font-serif text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
          Premium
        </h1>
        <p className="mx-auto mt-3 max-w-xl text-slate-600">
          {hasAccess
            ? "You have the full toolkit. Everything below is yours."
            : "Extra tools on top of the flashcards, notes and practice questions, which stay free for everyone."}
        </p>

        {!hasAccess && (
          <div className="mt-7">
            {userId ? (
              <p className="text-sm text-slate-500">
                Premium isn&rsquo;t on sale yet &ndash; this is where it will be.
              </p>
            ) : (
              <Link
                href="/login"
                className="inline-flex min-h-[44px] items-center rounded-lg bg-blue-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-blue-700"
              >
                Log in to continue
              </Link>
            )}
          </div>
        )}
      </section>

      <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
        {PREMIUM_FEATURES.map((feature) => (
          <FeatureCard key={feature.name} feature={feature} />
        ))}
      </div>

      {!hasAccess && (
        <p className="mt-8 text-center text-sm text-slate-500">
          The free sections of AcePE stay free. Premium only ever adds to them.
        </p>
      )}
    </div>
  );
}
