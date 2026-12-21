"use client";

// Loads the 3D viewer in the browser only. `ssr: false` has to be set from a
// client component in the App Router, which is the whole reason this file
// exists. It also keeps three.js (~600 KB) out of every other page's bundle:
// it is only downloaded when someone actually opens the explorer.
//
// Licensed CC BY-SA 4.0 with the rest of this directory - see LICENSE.md.

import dynamic from "next/dynamic";

const AnatomyExplorer = dynamic(() => import("./AnatomyExplorer"), {
  ssr: false,
  loading: () => (
    <div className="flex h-[70vh] min-h-[420px] max-h-[760px] items-center justify-center rounded-2xl bg-brand-ink text-sm text-slate-300">
      Loading the explorer&hellip;
    </div>
  ),
});

export default function AnatomyExplorerLoader() {
  return <AnatomyExplorer />;
}
