// The content of the premium "History timeline": three eras, each a card on
// one line with its detail underneath. The wording is the site owner's own, so
// change it here rather than in the component.
//
// Plain data with no file-system access. The page (a server component) imports
// it and passes it down as props, so it is only ever sent to someone who has
// got past the premium check.

export type Fact = {
  text: string;
  /** Falls outside the era the card covers, so it is labelled as background. */
  background?: boolean;
};

export type EraSection = {
  heading: string;
  /** Full width of the open card at lg, rather than half. */
  wide?: boolean;
} & (
  | { kind: "points"; points: { lead?: string; text: string }[] }
  | { kind: "statement"; text: string }
  | { kind: "dates"; dates: { date: string; text: string }[] }
  | { kind: "compare"; columns: [string, string]; rows: [string, string][] }
  | { kind: "topics"; topics: { name: string; facts: Fact[] }[] }
);

export type EraId = "pre-industrial" | "industrial" | "modern";

export type Era = {
  id: EraId;
  dates: string;
  title: string;
  summary: string;
  tags: string[];
  sections: EraSection[];
  /** This era's notes page. */
  notesHref: string;
  /**
   * Parts of this era that the notes cover on a different era's page. Each
   * hash is the slugified heading of a section on that page.
   */
  notesElsewhere?: { intro: string; links: { label: string; href: string }[] };
};

const NOTES = "/notes/sport-society-history/sport-and-society";

export const ERAS: Era[] = [
  {
    id: "pre-industrial",
    dates: "Pre-1780",
    title: "Pre-Industrial Britain",
    summary: "Local, rough and divided by class",
    tags: ["Popular recreation", "Two-tier class system", "Mob football", "Real tennis"],
    notesHref: `${NOTES}/pre-industrial-britain`,
    sections: [
      {
        kind: "points",
        heading: "Society",
        points: [
          { lead: "Rural life", text: "activities took place on fields, commons and village streets" },
          { lead: "Limited transport and communication", text: "games stayed local and varied by area" },
          { lead: "Widespread illiteracy among the lower class", text: "few written rules" },
          { text: "Two-tier class system, reinforced by the feudal system" },
          { lead: "Harsh lifestyle", text: "long hours left little time or energy for sport" },
        ],
      },
      {
        kind: "statement",
        heading: "Popular recreation",
        text: "Local, few agreed rules, occasional (festivals and holidays), sometimes violent, with some heavy gambling.",
      },
      {
        kind: "compare",
        heading: "Compare",
        wide: true,
        columns: ["Mob football", "Real tennis"],
        rows: [
          ["Lower class", "Upper class"],
          ["Streets and fields", "Purpose-built courts"],
          ["Little structure, often violent", "Rules and restraint"],
          ["Banned in many areas", "Expensive equipment"],
        ],
      },
    ],
  },
  {
    id: "industrial",
    dates: "1780–1900",
    title: "Industrial and Post-Industrial Britain",
    summary: "Sport becomes organised and rule-based",
    tags: ["Rational recreation", "Railways", "Church", "NGBs", "Amateurism"],
    notesHref: `${NOTES}/industrial-post-industrial-britain`,
    notesElsewhere: {
      intro: "Lawn tennis, the Amateur Athletic Association and professional football are in the next era’s notes:",
      links: [
        { label: "Association football", href: `${NOTES}/post-wwii-to-present#association-football` },
        { label: "Lawn tennis", href: `${NOTES}/post-wwii-to-present#lawn-tennis` },
        { label: "Track and field athletics", href: `${NOTES}/post-wwii-to-present#track-and-field-athletics` },
      ],
    },
    sections: [
      {
        kind: "dates",
        heading: "Key dates",
        wide: true,
        dates: [
          { date: "1846", text: "Baths and Wash Houses Act" },
          { date: "1850", text: "Wenlock Olympian Games, founded by Dr William Penny Brookes" },
          { date: "1863", text: "Football Association formed" },
          { date: "1870s", text: "Lawn tennis invented by the middle class" },
          {
            date: "1880",
            text: "Amateur Athletic Association formed, excluding professional and working-class competitors",
          },
          { date: "1885", text: "Professionalism legalised in football" },
          { date: "1895", text: "Rugby split over broken-time payments, leading to rugby league" },
          { date: "1896", text: "Athens Olympics, linked to Brookes’s ideas through Pierre de Coubertin" },
        ],
      },
      {
        kind: "points",
        heading: "Industrial Revolution: early problems, later gains",
        points: [
          {
            lead: "Early",
            text: "poor health, low pay, long shifts, lost space, fewer holidays, bans on mob games and blood sports",
          },
          { lead: "Later", text: "better health and wages, works teams, better transport, Saturday half-day" },
        ],
      },
      {
        kind: "points",
        heading: "What drove change",
        points: [
          { lead: "Urbanisation", text: "large crowds and purpose-built venues" },
          { lead: "Railways and newspapers", text: "leagues, cups and published results" },
          {
            lead: "Church and middle class",
            text: "sport as social control; clubs such as Aston Villa and Everton had church origins",
          },
          { lead: "Public provision", text: "baths and parks" },
          { lead: "National governing bodies", text: "standard rules, fixtures, protection of amateurism" },
          {
            lead: "British Empire",
            text: "public schools, teachers, clergy, soldiers and officials spread British sports abroad",
          },
        ],
      },
      {
        kind: "compare",
        heading: "Compare",
        wide: true,
        columns: ["Popular recreation", "Rational recreation"],
        rows: [
          ["Few, simple rules", "Codified rules"],
          ["Loosely organised", "Regular, organised fixtures"],
          ["Often violent", "Controlled, respectful"],
          ["Streets and fields", "Purpose-built venues"],
        ],
      },
    ],
  },
  {
    id: "modern",
    dates: "1950–present",
    title: "Post World War II to Present",
    summary: "Professional, commercial and global",
    tags: ["Professionalism", "Golden triangle", "Media", "Bosman ruling", "Women’s sport"],
    notesHref: `${NOTES}/post-wwii-to-present`,
    sections: [
      {
        kind: "points",
        heading: "Amateur to professional",
        points: [
          { text: "Ability now matters more than social background" },
          { text: "Many modern “amateurs” receive public funding" },
          { text: "Fair play awards and handshakes survive from the amateur tradition" },
          {
            text: "Professionalism driven by wider access, money, media attention, more training time and investment",
          },
        ],
      },
      {
        kind: "points",
        heading: "Commercialisation",
        points: [
          { lead: "Golden triangle", text: "sport, business/sponsorship and media depend on each other" },
          { text: "Athletes gain income but face more pressure" },
          { text: "Some sports changed their format for television" },
          { text: "TV rights have grown hugely; social media connects fans and performers" },
        ],
      },
      {
        kind: "topics",
        heading: "Key sports",
        wide: true,
        topics: [
          {
            name: "Football",
            facts: [
              { text: "Bosman ruling (1995) let out-of-contract players move more freely and raised wages" },
              { text: "Women’s football grew through legal protection, new leagues and funding" },
            ],
          },
          {
            name: "Tennis",
            facts: [
              { text: "Opened up gradually through public courts" },
              { text: "Women have played since the 1880s", background: true },
            ],
          },
          {
            name: "Athletics",
            facts: [
              { text: "Women entered Olympic athletics in 1928", background: true },
              { text: "Women entered the Olympic marathon in 1984" },
            ],
          },
        ],
      },
    ],
  },
];
