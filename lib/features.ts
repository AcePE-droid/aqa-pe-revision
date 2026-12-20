// Launch switch for the premium section.
//
// Set NEXT_PUBLIC_PREMIUM_ENABLED to "true" in an environment to make the
// section exist there at all. It is off in Production while premium is being
// built, and on in Preview, so every PR can be walked through on its own
// preview URL without anything appearing on the live site.
//
// Deliberately compared against the literal string: a missing variable, a
// typo or an empty value all leave premium switched off. A launch flag has to
// fail closed, never open.
//
// This is NOT the paywall. It only answers "does the premium section exist in
// this environment yet". Whether a particular user may use it is a separate
// server-side entitlement check (lib/premium.ts), which outlives this flag -
// the flag gets deleted after launch, the entitlement check never does.
export const premiumEnabled = process.env.NEXT_PUBLIC_PREMIUM_ENABLED === "true";
