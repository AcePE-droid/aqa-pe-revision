import type { ContentBlock, ContentItem } from "@/lib/models-in-depth-content";
import { subjectStyles } from "@/lib/subject-styles";

const PSYCHOLOGY = subjectStyles["sports-psychology"];

function ItemText({ item }: { item: ContentItem }) {
  return (
    <>
      {item.label && <strong className="font-semibold text-slate-900">{item.label}</strong>}
      {item.label && " "}
      {item.text}
    </>
  );
}

function Table({ block }: { block: Extract<ContentBlock, { type: "table" }> }) {
  // Tables with sentences in their cells don't fit a phone: squeezed, they
  // become one-word columns; scrolled, half the table is out of sight. So on
  // a phone each row becomes its own card, headed by its first cell, with the
  // other cells listed under their column headings. A grid of short labels,
  // like Weiner's, fits as it is and stays a table everywhere.
  const wordy = block.rows.some((row) => row.some((cell) => cell.length > 30));

  const table = (
    <div className={`overflow-x-auto rounded-xl border border-slate-200 ${wordy ? "hidden sm:block" : ""}`}>
      <table className="w-full border-collapse text-left text-sm">
        <thead className={PSYCHOLOGY.lightBg}>
          <tr>
            {block.headers.map((header, i) => (
              <th key={i} scope="col" className="px-4 py-3 font-semibold text-slate-900">
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {block.rows.map((row, r) => (
            <tr key={r} className="border-t border-slate-200 align-top">
              {row.map((cell, c) =>
                c === 0 && block.rowHeadings ? (
                  <th key={c} scope="row" className="px-4 py-3 font-semibold text-slate-900">
                    {cell}
                  </th>
                ) : (
                  <td key={c} className="px-4 py-3 leading-6 text-slate-700">
                    {cell}
                  </td>
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  if (!wordy) return table;

  return (
    <>
      {table}
      <ul className="space-y-3 sm:hidden">
        {block.rows.map((row, r) => (
          <li key={r} className="overflow-hidden rounded-xl border border-slate-200">
            <p className={`px-4 py-2.5 text-sm font-semibold text-slate-900 ${PSYCHOLOGY.lightBg}`}>{row[0]}</p>
            <dl className="space-y-2 px-4 py-3 text-sm">
              {row.slice(1).map((cell, c) => (
                <div key={c}>
                  <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">{block.headers[c + 1]}</dt>
                  <dd className="mt-0.5 leading-6 text-slate-700">{cell}</dd>
                </div>
              ))}
            </dl>
          </li>
        ))}
      </ul>
    </>
  );
}

function Block({ block }: { block: ContentBlock }) {
  switch (block.type) {
    case "paragraph":
      return <p className="leading-7 text-slate-700">{block.text}</p>;

    case "bullets":
      return (
        <ul className="space-y-3">
          {block.items.map((item, i) => (
            <li key={i} className="flex gap-3 leading-7 text-slate-700">
              <span aria-hidden="true" className={`mt-[0.7rem] h-2 w-2 shrink-0 rounded-full ${PSYCHOLOGY.solidBg}`} />
              <span>
                <ItemText item={item} />
              </span>
            </li>
          ))}
        </ul>
      );

    case "steps":
      return (
        <ol className="space-y-3">
          {block.items.map((item, i) => (
            <li key={i} className="flex gap-3 leading-7 text-slate-700">
              <span
                aria-hidden="true"
                className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${PSYCHOLOGY.solidBg} ${PSYCHOLOGY.onSolidText}`}
              >
                {i + 1}
              </span>
              <span>
                <ItemText item={item} />
              </span>
            </li>
          ))}
        </ol>
      );

    case "table":
      return <Table block={block} />;
  }
}

export default function ModelContentBlocks({ blocks }: { blocks: ContentBlock[] }) {
  return (
    <div className="space-y-5">
      {blocks.map((block, i) => (
        <Block key={i} block={block} />
      ))}
    </div>
  );
}
