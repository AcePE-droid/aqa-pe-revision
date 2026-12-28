// The written content for each model in the premium "Models in depth" section,
// keyed by the model's slug in lib/models-in-depth.ts. Written by the site
// owner and kept word for word: edit the text here, not in the page.
//
// Every model has a one-line summary and an in-depth breakdown. The sport
// example and limitation are optional because two models carry them inside
// their table instead: Lewin's styles has a Weakness column, and Bandura's
// self-efficacy table has a sport example for each source.

/** A bullet or numbered item. `label` is shown in bold before the text. */
export type ContentItem = { label?: string; text: string };

export type ContentBlock =
  | { type: "paragraph"; text: string }
  | { type: "bullets"; items: ContentItem[] }
  | { type: "steps"; items: ContentItem[] }
  | {
      type: "table";
      headers: string[];
      rows: string[][];
      /** Treat the first cell of each row as a row heading (Weiner's grid). */
      rowHeadings?: boolean;
    };

export type ModelContent = {
  /** The one-line version. Also shown under the model's tile on the landing page. */
  simply: string;
  inDepth: ContentBlock[];
  example?: string;
  limitation?: string;
};

export const MODEL_CONTENT: Record<string, ModelContent> = {
  // Principles & Theories of Learning
  "operant-conditioning": {
    simply: "Behaviour that gets rewarded gets repeated.",
    inDepth: [
      {
        type: "paragraph",
        text: "The performer learns by trial and error, linking a stimulus to a response. The coach shapes behaviour by rewarding actions that get closer to the correct technique.",
      },
      {
        type: "bullets",
        items: [
          {
            label: "Positive reinforcement:",
            text: "adding something pleasant, such as praise, after a correct action.",
          },
          {
            label: "Negative reinforcement:",
            text: "removing something unpleasant, such as stopping criticism, once the action is correct.",
          },
          { label: "Punishment:", text: "an unpleasant consequence to stop an action, such as being substituted." },
        ],
      },
      {
        type: "paragraph",
        text: "Thorndike's laws support it: practice strengthens the link (exercise), satisfaction strengthens it (effect), and the performer must be physically and mentally able (readiness).",
      },
    ],
    example: "A netball coach praises a shooter each time her elbow stays high.",
    limitation: "The performer may repeat actions without understanding why they work.",
  },
  "observational-learning": {
    simply: "Watch someone, then copy them.",
    inDepth: [
      {
        type: "paragraph",
        text: "Learners are more likely to copy a model who is skilled, similar to them, high status or rewarded. Four processes are needed:",
      },
      {
        type: "steps",
        items: [
          { label: "Attention:", text: "focus on the key points of the demonstration." },
          { label: "Retention:", text: "remember it." },
          { label: "Motor reproduction:", text: "be physically able to do it." },
          { label: "Motivation:", text: "want to do it." },
        ],
      },
    ],
    example: "A young footballer watches a teammate's free kick, then tries the same run-up.",
    limitation: "A poor demonstration teaches poor technique.",
  },
  "social-development-theory": {
    simply: "You learn with help from someone who knows more.",
    inDepth: [
      {
        type: "paragraph",
        text: "Learning happens first through social interaction and is then internalised. A more knowledgeable other (coach or peer) supports the learner in the zone of proximal development (ZPD): the gap between what they can do alone and what they can do with help. Support is removed as they improve.",
      },
    ],
    example: "A coach physically supports a gymnast in a handspring, then gradually steps back.",
    limitation: "It depends on a good helper, and tasks outside the ZPD are too easy or too hard.",
  },
  "insight-learning": {
    simply: "The penny drops.",
    inDepth: [
      {
        type: "paragraph",
        text: "The performer looks at the whole problem, uses past experience and understanding, and suddenly sees the solution. It favours whole practice over breaking a skill into parts.",
      },
    ],
    example:
      "A basketballer in a small-sided game suddenly sees that moving away from the ball creates space for a pass.",
    limitation: "Hard for beginners, who have little past experience to draw on.",
  },

  // Memory Models
  "working-memory-model": {
    simply: "Your short-term memory is a manager with helpers.",
    inDepth: [
      {
        type: "bullets",
        items: [
          {
            label: "Central executive:",
            text: "the manager. It directs attention and links to long-term memory.",
          },
          { label: "Phonological loop:", text: "handles sounds and words, such as a coach's instruction." },
          { label: "Visuospatial sketchpad:", text: "handles what you see and where things are." },
          {
            label: "Episodic buffer:",
            text: "added later by Baddeley; combines information into one event and links to long-term memory.",
          },
        ],
      },
      { type: "paragraph", text: "Capacity is limited, so too much information overloads it." },
    ],
    example:
      "A midfielder hears “man on” (loop) while picturing where teammates are (sketchpad), and the central executive chooses the pass.",
    limitation: "The central executive is vague and hard to test.",
  },
  "schema-theory": {
    simply: "You store flexible rules for movements, not one copy of every movement.",
    inDepth: [
      { type: "paragraph", text: "A schema has two parts, each using two sources of information." },
      {
        type: "table",
        headers: ["Schema", "Job", "Information used"],
        rows: [
          [
            "Recall (before movement)",
            "Starts the movement",
            "Initial conditions (where am I?) and response specifications (what do I need to do?)",
          ],
          [
            "Recognition (during and after)",
            "Controls and judges it",
            "Sensory consequences (how did it feel?) and response outcomes (did it work?)",
          ],
        ],
      },
      { type: "paragraph", text: "Schemas are built through varied practice and feedback." },
    ],
    example: "A netballer who practises passing over many distances can judge a new one in a match.",
    limitation: "It does not fully explain how the very first movement is learned.",
  },

  // Personality
  "trait-theory": {
    simply: "You are born with your personality and it stays the same.",
    inDepth: [
      {
        type: "paragraph",
        text: "Traits are innate, stable and consistent across situations, so behaviour should be predictable. Eysenck described two scales: extrovert to introvert, and stable to neurotic (unstable). Girdano described Type A (impatient, competitive) and Type B (relaxed) personalities.",
      },
    ],
    example: "A naturally aggressive player is expected to be aggressive in every match and in training.",
    limitation: "It ignores learning and the situation, so it predicts behaviour poorly.",
  },
  "social-learning-theory": {
    simply: "You pick up personality by copying others.",
    inDepth: [
      {
        type: "paragraph",
        text: "Behaviour is learned from significant others by observing and imitating them, especially when it is reinforced. Personality can therefore change with the situation.",
      },
    ],
    example: "A junior player starts arguing with referees after seeing a senior captain do it.",
    limitation: "It ignores inherited traits.",
  },
  "interactionist-perspective": {
    simply: "Personality and situation together decide behaviour.",
    inDepth: [
      {
        type: "paragraph",
        text: "Lewin's formula is B = f(P × E): behaviour is a function of personality and environment. Traits are still there, but the situation affects whether they show. This lets coaches predict behaviour more accurately.",
      },
    ],
    example: "A usually calm player loses their temper in a tense cup final.",
    limitation: "Every person and situation differs, so predictions are still uncertain.",
  },
  hollander: {
    simply: "Personality has layers, like an onion.",
    inDepth: [
      {
        type: "bullets",
        items: [
          { label: "Psychological core:", text: "the real you (values and beliefs). The most stable layer." },
          { label: "Typical responses:", text: "how you usually react." },
          {
            label: "Role-related behaviour:",
            text: "how you act in a particular role. The most changeable layer.",
          },
        ],
      },
      {
        type: "paragraph",
        text: "The social environment surrounds all three and influences the outer layers most.",
      },
    ],
    example: "A quiet student (core and typical responses) becomes loud and commanding as team captain (role).",
    limitation: "The core is hard to observe or measure.",
  },

  // Arousal
  "drive-theory": {
    simply: "The more psyched up you are, the better you perform your usual response.",
    inDepth: [
      {
        type: "paragraph",
        text: "Performance = habit × drive (P = H × D). Performance rises in a straight line with arousal. High arousal brings out the dominant response: correct for an expert, often wrong for a beginner.",
      },
    ],
    example: "A skilled tennis player serves better under pressure, while a novice double faults.",
    limitation: "Even experts can get too aroused and perform worse.",
  },
  "inverted-u-theory": {
    simply: "A medium amount of arousal is best.",
    inDepth: [
      {
        type: "paragraph",
        text: "Performance improves with arousal up to an optimum, then gradually falls. The optimum is higher for gross, simple skills, experts and extroverts. It is lower for fine, complex skills, beginners and introverts.",
      },
    ],
    example: "A snooker player needs low arousal; a rugby tackler needs high arousal.",
    limitation: "The drop is not always smooth and gradual.",
  },
  "catastrophe-theory": {
    simply: "Push too far and performance falls off a cliff.",
    inDepth: [
      {
        type: "paragraph",
        text: "It separates cognitive anxiety (worry) from somatic anxiety (physical symptoms). When cognitive anxiety is high and somatic arousal rises past the optimum, performance drops suddenly. To recover, the performer must calm down well below that point and build up again.",
      },
    ],
    example: "A golfer leading on the final hole panics and completely falls apart.",
    limitation: "It is complex and hard to test.",
  },
  "zone-of-optimal-functioning": {
    simply: "Everyone has their own best zone.",
    inDepth: [
      {
        type: "paragraph",
        text: "The optimum is a zone, not a single point, and it differs between people: some peak at low arousal, others at high. In the zone, performance feels smooth, focused and automatic.",
      },
    ],
    example: "One sprinter performs best hyped up with loud music, another when calm and quiet.",
    limitation: "Finding your zone relies on self-report and takes experience.",
  },

  // Achievement Motivation Theory
  "achievement-motivation-theory": {
    simply: "Do you go for the challenge or avoid it?",
    inDepth: [
      { type: "paragraph", text: "Motivation comes from personality and situation." },
      {
        type: "bullets",
        items: [
          {
            label: "Need to achieve (NACH):",
            text: "seeks challenges, takes risks, persists and welcomes feedback.",
          },
          {
            label: "Need to avoid failure (NAF):",
            text: "picks very easy or very hard tasks, gives up sooner and avoids feedback.",
          },
        ],
      },
      {
        type: "paragraph",
        text: "The situation matters too: the probability of success and the incentive value. The harder the task, the greater the pride in succeeding.",
      },
    ],
    example:
      "A NACH tennis player chooses to play someone slightly better; a NAF player picks a much weaker opponent.",
    limitation: "It does not predict behaviour reliably.",
  },

  // Attribution Theory
  weiner: {
    simply: "The reasons you give for winning or losing.",
    inDepth: [
      {
        type: "paragraph",
        text: "Reasons are sorted by locus of causality (internal or external) and stability (stable or unstable).",
      },
      {
        type: "table",
        headers: ["", "Internal", "External"],
        rows: [
          ["Stable", "Ability", "Task difficulty"],
          ["Unstable", "Effort", "Luck"],
        ],
        rowHeadings: true,
      },
      {
        type: "paragraph",
        text: "A third dimension, controllability, asks whether the performer could change it. Self-serving bias means crediting wins to internal causes and losses to external ones. Blaming failure on stable, internal causes can lead to learned helplessness, which attribution retraining aims to fix.",
      },
    ],
    example: "After a defeat, a coach says “we need more effort” rather than “we're not good enough”.",
    limitation: "Real reasons do not always fit neatly into one box.",
  },

  // Leadership
  lewin: {
    simply: "Boss, team player or hands-off.",
    inDepth: [
      {
        type: "table",
        headers: ["Style", "What the leader does", "Works best when", "Weakness"],
        rows: [
          ["Autocratic", "Makes all decisions", "Danger, large groups, beginners, little time", "Members feel ignored"],
          ["Democratic", "Shares decisions", "Experienced, small groups with time", "Slow"],
          [
            "Laissez-faire",
            "Leaves the group to it",
            "Highly skilled, self-motivated experts",
            "Members may drift off task",
          ],
        ],
        rowHeadings: true,
      },
    ],
    example: "A climbing instructor is autocratic with a novice group for safety.",
  },
  fiedler: {
    simply: "The best leader depends on how favourable the situation is.",
    inDepth: [
      {
        type: "paragraph",
        text: "Leaders are either task-oriented (focused on results) or person-oriented (focused on relationships). Favourableness depends on leader-member relations, task structure and the leader's position of power.",
      },
      {
        type: "bullets",
        items: [
          { label: "Very favourable or very unfavourable:", text: "task-oriented leaders do best." },
          { label: "Moderately favourable:", text: "person-oriented leaders do best." },
        ],
      },
    ],
    example: "A coach taking over a hostile, disorganised team takes a task-oriented approach.",
    limitation: "It treats a leader's style as fixed.",
  },
  chelladurai: {
    simply:
      "Performance and satisfaction are high when the leader does what the situation needs and the group wants.",
    inDepth: [
      {
        type: "steps",
        items: [
          { label: "Antecedents:", text: "characteristics of the situation, the leader and the members." },
          {
            label: "Leader behaviour:",
            text: "required (by the situation), actual (what the leader does) and preferred (by the members).",
          },
          { label: "Consequences:", text: "performance and satisfaction." },
        ],
      },
      { type: "paragraph", text: "The closer the three behaviours match, the better the outcome." },
    ],
    example: "Before a final, a coach gives the structured plan the match requires and the players want.",
    limitation: "Matching all three is difficult in practice.",
  },

  // Self-Efficacy & Confidence
  vealey: {
    simply: "Your general confidence plus the situation shapes your confidence today.",
    inDepth: [
      {
        type: "steps",
        items: [
          {
            text: "Trait sport confidence (usual confidence) and competitive orientation (what you aim to achieve) meet the objective sport situation.",
          },
          { text: "This produces state sport confidence: confidence in that moment." },
          { text: "State confidence affects behaviour and performance." },
          {
            text: "Subjective outcomes (how you judge the result) feed back into trait confidence and orientation.",
          },
        ],
      },
    ],
    example:
      "A usually confident swimmer feels less sure in her first national final, but swimming a personal best boosts her future confidence.",
    limitation: "Confidence is measured by self-report, which may not be accurate.",
  },
  "self-efficacy-theory": {
    simply: "Belief that you can do a specific task comes from four places.",
    inDepth: [
      {
        type: "table",
        headers: ["Source", "Meaning", "Sport example"],
        rows: [
          ["Performance accomplishments (strongest)", "You have done it before", "“I scored my last penalty”"],
          ["Vicarious experiences", "You saw someone like you do it", "A teammate of similar ability clears the bar"],
          ["Verbal persuasion", "Others encourage you", "A coach says “you've got this”"],
          ["Emotional arousal", "How you read your body and nerves", "Seeing a racing heart as being ready"],
        ],
        rowHeadings: true,
      },
    ],
    limitation: "Self-efficacy is specific to a task, so it may not transfer to another.",
  },

  // Group Dynamics
  steiner: {
    simply: "A team rarely plays as well as it could.",
    inDepth: [
      {
        type: "paragraph",
        text: "Actual productivity = potential productivity − losses due to faulty processes.",
      },
      {
        type: "bullets",
        items: [
          { label: "Coordination losses:", text: "poor timing, tactics or communication." },
          {
            label: "Motivation losses:",
            text: "some members try less. Social loafing is coasting when individual effort goes unnoticed.",
          },
        ],
      },
      { type: "paragraph", text: "The Ringelmann effect is individual effort falling as group size grows." },
    ],
    example: "A tug-of-war team pulls less than the sum of each person's best pull.",
    limitation: "Potential productivity is very hard to measure.",
  },
};

export function getModelContent(slug: string): ModelContent | undefined {
  return MODEL_CONTENT[slug];
}
