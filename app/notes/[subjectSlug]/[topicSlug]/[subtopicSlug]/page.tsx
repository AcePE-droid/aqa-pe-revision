import Link from "next/link";
import { notFound } from "next/navigation";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  getSubjects,
  getSubjectBySlug,
  getTopicsBySubject,
  getTopicBySlug,
  getSubtopicBySlug,
  getSubtopicsByTopicId,
  getPaperById,
  getNotesMarkdown,
  getNotesBlocks,
  getFlashcards,
  getQuestions,
} from "@/lib/content";
import { getSubjectStyle } from "@/lib/subject-styles";
import { slugify } from "@/lib/slug";
import { NoteBlockRenderer } from "@/components/notes/NoteBlocks";
import type { Metadata } from "next";
import { pageMetadata, SPEC } from "@/lib/metadata";

// Prebuild every notes page. These are read from files that are fixed at
// build time, so there was never a reason to render them per request - and
// rendering on demand meant a click waited on a server round trip (plus the
// Supabase session check in middleware.ts) before anything appeared on
// screen, with nothing useful for Next to prefetch. Prebuilt, a click uses
// the prefetched payload and lands immediately.
export function generateStaticParams() {
  return getSubjects().flatMap((subject) =>
    getTopicsBySubject(subject.name).flatMap((topic) =>
      getSubtopicsByTopicId(topic.id).map((subtopic) => ({
        subjectSlug: subject.slug,
        topicSlug: topic.slug,
        subtopicSlug: subtopic.slug,
      }))
    )
  );
}

export async function generateMetadata(
  props: PageProps<"/notes/[subjectSlug]/[topicSlug]/[subtopicSlug]">
): Promise<Metadata> {
  const { subjectSlug, topicSlug, subtopicSlug } = await props.params;
  const subject = getSubjectBySlug(subjectSlug);
  const topic = getTopicBySlug(topicSlug);
  const subtopic = getSubtopicBySlug(subtopicSlug);
  if (
    !subject ||
    !topic ||
    !subtopic ||
    topic.subject !== subject.name ||
    subtopic.topicId !== topic.id
  ) {
    return {};
  }

  return pageMetadata({
    title: `${subtopic.name} Revision Notes`,
    description: `Condensed revision notes on ${subtopic.name}, part of ${topic.name}, for ${SPEC}.`,
    path: `/notes/${subject.slug}/${topic.slug}/${subtopic.slug}`,
  });
}

export default async function NotesSubtopicPage(
  props: PageProps<"/notes/[subjectSlug]/[topicSlug]/[subtopicSlug]">
) {
  const { subjectSlug, topicSlug, subtopicSlug } = await props.params;
  const subject = getSubjectBySlug(subjectSlug);
  const topic = getTopicBySlug(topicSlug);
  const subtopic = getSubtopicBySlug(subtopicSlug);
  if (!subject || !topic || !subtopic || topic.subject !== subject.name || subtopic.topicId !== topic.id) {
    notFound();
  }
  const paper = getPaperById(topic.paperId);
  if (!paper) notFound();

  // Prefer block-structured notes; fall back to the markdown document for
  // subtopics not yet converted.
  const noteSections = getNotesBlocks(paper.slug, topic.slug, subtopic.id);
  const notesMarkdown = noteSections ? null : getNotesMarkdown(paper.slug, topic.slug, subtopic.slug);
  const basePath = `/${paper.slug}/${topic.slug}/${subtopic.slug}`;
  const flashcardCount = getFlashcards(paper.slug, topic.slug, subtopic.slug).length;
  const questionCount = getQuestions(paper.slug, topic.slug, subtopic.slug).length;
  const style = getSubjectStyle(subject.slug);

  // Section number within its chapter (topic), textbook-style - "03" rather
  // than an internal ID, purely a reading aid for where this sits in the topic.
  const siblingSubtopics = getSubtopicsByTopicId(topic.id);
  const sectionNumber = siblingSubtopics.findIndex((s) => s.id === subtopic.id) + 1;

  return (
    <div className="py-16">
      <Link
        href={`/notes/${subject.slug}/${topic.slug}`}
        className="text-sm font-medium text-blue-600 hover:underline"
      >
        &larr; {topic.name}
      </Link>

      <div className="mt-6 max-w-[68ch]">
        <p className={`text-xs font-semibold uppercase tracking-widest ${style.icon}`}>
          {topic.name}
        </p>
        <div className="mt-2 flex items-baseline gap-4">
          <span className="font-serif text-4xl font-light text-slate-300 sm:text-5xl">
            {String(sectionNumber).padStart(2, "0")}
          </span>
          <h1 className="font-serif text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
            {subtopic.name}
          </h1>
        </div>
        <div className="mt-6 h-px w-full bg-slate-200" />
      </div>

      <div className="mt-8 max-w-[68ch]">
        {noteSections ? (
          <div>
            {noteSections.map((section, i) => (
              <section key={i} className={i > 0 ? "mt-16" : ""}>
                {/* The id lets other pages link to a section, e.g. the
                    anatomy explorer's "in the notes" links; scroll-mt keeps
                    the heading clear of the sticky header. */}
                <h2
                  id={slugify(section.heading)}
                  className="scroll-mt-24 font-serif text-2xl font-semibold tracking-tight text-slate-900"
                >
                  {section.heading}
                </h2>
                {section.blocks.map((block, bi) => (
                  <NoteBlockRenderer key={bi} block={block} style={style} />
                ))}
              </section>
            ))}
          </div>
        ) : notesMarkdown ? (
          <article className="prose prose-slate max-w-none text-lg leading-[1.8] prose-headings:font-serif prose-headings:tracking-tight prose-headings:text-slate-900 prose-h2:mt-14 prose-h2:text-2xl prose-h3:mt-10 prose-h3:text-xl prose-p:my-6 prose-li:my-1 prose-strong:text-slate-900 prose-a:text-blue-600">
            <ReactMarkdown
              remarkPlugins={[remarkGfm]}
              components={{
                blockquote: ({ children }) => (
                  <div className="not-prose my-8 flex gap-4">
                    <div className={`w-1 shrink-0 rounded-full ${style.progressBar}`} />
                    <blockquote className="font-serif text-xl italic leading-relaxed text-slate-700">
                      {children}
                    </blockquote>
                  </div>
                ),
                // Markdown tables don't reflow on narrow screens - wrapped in a
                // scroll container so a wide table degrades to horizontal
                // scroll instead of overflowing the page (see PastPapersTable
                // for the same fix applied to a hand-built table).
                table: ({ children }) => (
                  <div className="my-6 overflow-x-auto">
                    <table>{children}</table>
                  </div>
                ),
              }}
            >
              {notesMarkdown}
            </ReactMarkdown>
          </article>
        ) : (
          <div>
            <p className="text-slate-500">Notes for this subtopic haven&apos;t been written yet.</p>
            <Link
              href={`/notes/${subject.slug}/${topic.slug}`}
              className="mt-3 inline-block text-sm font-medium text-blue-600 hover:underline"
            >
              &larr; Back to {topic.name}
            </Link>
          </div>
        )}
      </div>

      {(flashcardCount > 0 || questionCount > 0) && (
        <div className="mt-12 max-w-[68ch]">
          <p className="text-xs font-semibold uppercase tracking-widest text-slate-500">Also study</p>
          <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {flashcardCount > 0 && (
              <Link
                href={`${basePath}/flashcards`}
                className="rounded-xl border border-slate-200 bg-white p-5 hover:border-slate-300 hover:bg-slate-50"
              >
                <p className="text-sm font-semibold text-slate-900">Flashcards</p>
                <p className="mt-1 text-sm text-slate-500">
                  {flashcardCount} card{flashcardCount === 1 ? "" : "s"} ready
                </p>
              </Link>
            )}
            {questionCount > 0 && (
              <Link
                href={`${basePath}/questions`}
                className="rounded-xl border border-slate-200 bg-white p-5 hover:border-slate-300 hover:bg-slate-50"
              >
                <p className="text-sm font-semibold text-slate-900">Practice questions</p>
                <p className="mt-1 text-sm text-slate-500">
                  {questionCount} question{questionCount === 1 ? "" : "s"} ready
                </p>
              </Link>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
