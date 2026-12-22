import { getPaperById, getSubtopics, getTopics } from "@/lib/content";
import { slugify } from "@/lib/slug";
import { MODEL_GROUPS, type ModelInDepth } from "@/lib/models-in-depth";

// Server-side half of lib/models-in-depth.ts: looks each bucket up in
// content/ for its display names and notes link. Kept apart from the model
// list because lib/content.ts reads from disk, and the model list is also
// imported by the client-side browser.

export type ModelGroupInfo = {
  subtopicId: string;
  /** Bucket name, e.g. "Arousal". */
  name: string;
  /** Topic name, e.g. "Psychological Factors in Physical Activities". */
  topicName: string;
  paperNumber: 1 | 2;
  /** The bucket's notes page. */
  notesHref: string;
  wide: boolean;
};

export function getModelGroups(): ModelGroupInfo[] {
  const subtopics = getSubtopics();
  const topics = getTopics();

  return MODEL_GROUPS.map(({ subtopicId, wide }) => {
    const subtopic = subtopics.find((s) => s.id === subtopicId);
    const topic = subtopic && topics.find((t) => t.id === subtopic.topicId);
    const paper = topic && getPaperById(topic.paperId);
    // A bucket renamed or removed in content/ should fail the build loudly
    // rather than render a section with a broken heading and notes link.
    if (!subtopic || !topic || !paper) {
      throw new Error(`Models in depth: unknown subtopic bucket "${subtopicId}"`);
    }
    return {
      subtopicId,
      name: subtopic.name,
      topicName: topic.name,
      paperNumber: paper.number,
      notesHref: `/notes/${slugify(topic.subject)}/${topic.slug}/${subtopic.slug}`,
      wide,
    };
  });
}

export function getModelGroup(subtopicId: string): ModelGroupInfo | undefined {
  return getModelGroups().find((g) => g.subtopicId === subtopicId);
}

/** Deep link to the notes section that covers a model. */
export function getModelNotesHref(model: ModelInDepth, group: ModelGroupInfo): string {
  return `${group.notesHref}#${slugify(model.notesSection)}`;
}
