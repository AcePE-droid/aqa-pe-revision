// The content of the premium "History timeline": every point on the line, in
// order, grouped by the stretch of history it belongs to. The facts are the
// site owner's own content and the site's Sport & Society notes and nothing
// else, so check any addition against those before it goes in.
//
// Plain data with no file-system access. The page (a server component) imports
// it and passes it down as props, so it is only ever sent to someone who has
// got past the premium check.

export type TimelinePoint = {
  id: string;
  /**
   * A date, or for something that ran throughout an era, that era's dates.
   * Always shown as part of the point's name, so it needn't be unique.
   */
  when: string;
  title: string;
  /** What opening the point adds. */
  detail: { lead?: string; text: string }[];
  compare?: { columns: [string, string]; rows: [string, string][] };
  /** The section of the notes that covers it. */
  notes: { label: string; href: string };
};

export type StretchId = "pre-industrial" | "industrial" | "background" | "modern";

export type TimelineStretch = {
  id: StretchId;
  dates: string;
  title: string;
  summary?: string;
  points: TimelinePoint[];
};

const NOTES = "/notes/sport-society-history/sport-and-society";

// Each hash is the slugified heading of a section on the notes page, the same
// deep links the anatomy explorer uses. Renaming a heading in the notes means
// changing it here too.
const PRE = {
  society: { label: "Sport as a mirror of society", href: `${NOTES}/pre-industrial-britain#sport-as-a-mirror-of-society` },
  recreation: { label: "Popular recreation", href: `${NOTES}/pre-industrial-britain#popular-recreation` },
  examples: { label: "Two contrasting examples", href: `${NOTES}/pre-industrial-britain#two-contrasting-examples` },
};

const INDUSTRIAL_PAGE = `${NOTES}/industrial-post-industrial-britain`;
const INDUSTRIAL = {
  rational: {
    label: "The move towards rational recreation",
    href: `${INDUSTRIAL_PAGE}#the-move-towards-rational-recreation`,
  },
  revolution: {
    label: "Influences of the Industrial Revolution",
    href: `${INDUSTRIAL_PAGE}#social-and-cultural-influences-of-the-industrial-revolution`,
  },
  urbanisation: {
    label: "Urbanisation and communications",
    href: `${INDUSTRIAL_PAGE}#urbanisation-and-communications`,
  },
  church: {
    label: "The Church and the middle classes",
    href: `${INDUSTRIAL_PAGE}#the-church-and-the-middle-classes`,
  },
  empire: { label: "Sport and the British Empire", href: `${INDUSTRIAL_PAGE}#sport-and-the-british-empire` },
  provision: {
    label: "Public provision and national governing bodies",
    href: `${INDUSTRIAL_PAGE}#public-provision-and-national-governing-bodies`,
  },
  characteristics: {
    label: "Characteristics of rational recreation",
    href: `${INDUSTRIAL_PAGE}#characteristics-of-rational-recreation`,
  },
  amateurism: {
    label: "Amateurism and professionalism",
    href: `${INDUSTRIAL_PAGE}#amateurism-and-professionalism`,
  },
};

const MODERN_PAGE = `${NOTES}/post-wwii-to-present`;
const MODERN = {
  amateurism: {
    label: "Amateurism and professionalism since 1900",
    href: `${MODERN_PAGE}#amateurism-and-professionalism-since-1900`,
  },
  football: { label: "Association football", href: `${MODERN_PAGE}#association-football` },
  tennis: { label: "Lawn tennis", href: `${MODERN_PAGE}#lawn-tennis` },
  athletics: { label: "Track and field athletics", href: `${MODERN_PAGE}#track-and-field-athletics` },
  commercialism: {
    label: "Commercialism, media and sponsorship",
    href: `${MODERN_PAGE}#commercialism-media-and-sponsorship`,
  },
};

export const TIMELINE: TimelineStretch[] = [
  {
    id: "pre-industrial",
    dates: "Pre-1780",
    title: "Pre-Industrial Britain",
    summary: "Local, rough and divided by class",
    points: [
      {
        id: "society",
        when: "Pre-1780",
        title: "Life in rural Britain",
        detail: [
          { lead: "Rural life", text: "activities took place on fields, commons and village streets" },
          { lead: "Limited transport and communication", text: "games stayed local and varied by area" },
          { lead: "Widespread illiteracy among the lower class", text: "few written rules" },
          { lead: "Two-tier class system", text: "reinforced by the feudal system, where land was exchanged for labour or service" },
          { lead: "Harsh lifestyle", text: "long hours left little time or energy for sport" },
        ],
        notes: PRE.society,
      },
      {
        id: "popular-recreation",
        when: "Pre-1780",
        title: "Popular recreation",
        detail: [
          { lead: "Local", text: "nobody could travel far" },
          { lead: "Few agreed rules", text: "few people could write them down" },
          { lead: "Occasional", text: "free time came with festivals and holidays" },
          { text: "Sometimes violent, with some heavy gambling" },
        ],
        notes: PRE.recreation,
      },
      {
        id: "mob-football",
        when: "Pre-1780",
        title: "Mob football",
        detail: [
          { text: "Played by the lower class in streets and fields" },
          { text: "Little structure and often violent, frequently causing damage or injury" },
          { text: "Eventually banned in many areas" },
        ],
        notes: PRE.examples,
      },
      {
        id: "real-tennis",
        when: "Pre-1780",
        title: "Real tennis",
        detail: [
          { text: "An exclusive, skilful racket-and-ball sport for the upper class" },
          { text: "Time, money and space decided what each class could play" },
        ],
        compare: {
          columns: ["Mob football", "Real tennis"],
          rows: [
            ["Lower class", "Upper class"],
            ["Streets and fields", "Purpose-built courts"],
            ["Little structure, often violent", "Rules and restraint"],
            ["Banned in many areas", "Expensive equipment"],
          ],
        },
        notes: PRE.examples,
      },
    ],
  },
  {
    id: "industrial",
    dates: "1780–1900",
    title: "Industrial and Post-Industrial Britain",
    summary: "Sport becomes organised and rule-based",
    points: [
      {
        id: "industrial-revolution",
        when: "1780–1900",
        title: "Industrial Revolution",
        detail: [
          {
            lead: "Early problems",
            text: "poor health, low pay, long shifts, lost space, fewer holidays, bans on mob games and blood sports",
          },
          {
            lead: "Later gains",
            text: "better health and wages, works teams, better transport, Saturday half-day",
          },
          { text: "Health, income and time appear on both sides, because the same factors reversed" },
        ],
        notes: INDUSTRIAL.revolution,
      },
      {
        id: "towns-railways-newspapers",
        when: "1780–1900",
        title: "Towns, railways and newspapers",
        detail: [
          { lead: "Urbanisation", text: "large crowds in one place, and demand for purpose-built venues" },
          { lead: "Railways", text: "regular fixtures between towns, leagues and cups, and cheaper travel" },
          { lead: "Newspapers", text: "fixtures and results published more widely as literacy improved" },
        ],
        notes: INDUSTRIAL.urbanisation,
      },
      {
        id: "church-middle-class",
        when: "1780–1900",
        title: "Church and middle class",
        detail: [
          { lead: "Church", text: "sport as social control, steering people away from drinking and gambling" },
          { text: "Church halls and playing fields were opened to clubs; Aston Villa and Everton had church origins" },
          {
            lead: "Middle class",
            text: "wrote down the rules, organised leagues and cups, and helped fund parks and public baths",
          },
        ],
        notes: INDUSTRIAL.church,
      },
      {
        id: "british-empire",
        when: "1780–1900",
        title: "British Empire",
        detail: [
          { text: "Public schools used sport to teach discipline and moral values" },
          { text: "Teachers, clergy, soldiers and officials then spread British sports abroad" },
          { text: "Rules written by British governing bodies were adopted internationally" },
        ],
        notes: INDUSTRIAL.empire,
      },
      {
        id: "baths-act",
        when: "1846",
        title: "Baths and Wash Houses Act",
        detail: [
          { text: "Encouraged public provision: facilities funded by local authorities, such as baths and parks" },
          { text: "Improved public health and gave the working classes more chances for recreation" },
        ],
        notes: INDUSTRIAL.provision,
      },
      {
        id: "wenlock",
        when: "1850",
        title: "Wenlock Olympian Games",
        detail: [
          { text: "Founded by Dr William Penny Brookes, and seen as a forerunner of the modern Olympics" },
          { text: "Combined physical and intellectual competition, and welcomed a wide range of social classes" },
          { text: "Brookes also campaigned for physical education in the school curriculum" },
        ],
        notes: INDUSTRIAL.rational,
      },
      {
        id: "football-association",
        when: "1863",
        title: "Football Association formed",
        detail: [
          { text: "An early national governing body, giving clubs one agreed set of rules" },
          { text: "Governing bodies also organised leagues, fixtures and international competition" },
          { text: "They protected amateurism by restricting professionals" },
        ],
        notes: INDUSTRIAL.provision,
      },
      {
        id: "lawn-tennis",
        when: "1870s",
        title: "Lawn tennis invented",
        detail: [
          { text: "Invented by the middle class, and patented by Major Walter Clopton Wingfield in 1874" },
          { text: "A more accessible, suburban alternative to real tennis, played in private gardens" },
          { text: "Had standard written rules from the start" },
          { text: "Opened up gradually through public courts" },
        ],
        notes: MODERN.tennis,
      },
      {
        id: "aaa",
        when: "1880",
        title: "Amateur Athletic Association formed",
        detail: [
          { text: "Its exclusion clause kept out professional and working-class competitors" },
          { text: "It separated wealthier amateurs from those who competed for money" },
        ],
        notes: MODERN.athletics,
      },
      {
        id: "women-tennis",
        when: "1880s",
        title: "Women play lawn tennis",
        detail: [
          { text: "A relatively early opportunity for women to take part in sport" },
          { text: "Helped challenge some stereotypes about women in sport" },
          { text: "Women had to play in restrictive clothing at first" },
        ],
        notes: MODERN.tennis,
      },
      {
        id: "football-professionalism",
        when: "1885",
        title: "Professional football legalised",
        detail: [
          { text: "Allowed in England once it was clear many players were already being paid unofficially" },
          { text: "Football became more commercial and more organised, with referees in control" },
        ],
        notes: MODERN.football,
      },
      {
        id: "coubertin-visit",
        when: "1890",
        title: "De Coubertin visits Wenlock",
        detail: [
          { text: "Baron Pierre de Coubertin visited the Wenlock Olympian Society and took up Brookes’s ideas" },
          { text: "He went on to found the International Olympic Committee" },
        ],
        notes: INDUSTRIAL.rational,
      },
      {
        id: "rugby-split",
        when: "1895",
        title: "Rugby splits",
        detail: [
          { text: "A split over broken-time payments, leading to rugby league" },
          { text: "Broken-time payments covered the wages working-class players lost while playing" },
        ],
        notes: INDUSTRIAL.amateurism,
      },
      {
        id: "athens-olympics",
        when: "1896",
        title: "Athens Olympics",
        detail: [
          { text: "The modern Olympic Games were revived in Athens" },
          { text: "Linked to Brookes’s ideas at Wenlock through Pierre de Coubertin" },
        ],
        notes: INDUSTRIAL.rational,
      },
      {
        id: "rational-recreation",
        when: "1780–1900",
        title: "Rational recreation",
        detail: [{ text: "By the end of the era, sport was organised, rule-based and less violent" }],
        compare: {
          columns: ["Popular recreation", "Rational recreation"],
          rows: [
            ["Few, simple rules", "Codified rules"],
            ["Loosely organised", "Regular, organised fixtures"],
            ["Often violent", "Controlled, respectful"],
            ["Streets and fields", "Purpose-built venues"],
          ],
        },
        notes: INDUSTRIAL.characteristics,
      },
    ],
  },
  {
    id: "background",
    dates: "1900–1950",
    title: "Background",
    points: [
      {
        id: "maximum-wage",
        when: "1901",
        title: "Football’s maximum wage",
        detail: [
          { text: "A cap was placed on what professional footballers could earn" },
          { text: "Amateurs still held higher social status than professionals at this time" },
        ],
        notes: MODERN.football,
      },
      {
        id: "women-olympic-athletics",
        when: "1928",
        title: "Women enter Olympic athletics",
        detail: [
          { text: "Women had not been allowed to compete in Olympic athletics before this" },
          { text: "They were still kept out of longer events, such as the marathon" },
        ],
        notes: MODERN.athletics,
      },
      {
        id: "football-television",
        when: "1937",
        title: "Football on television",
        detail: [
          { text: "English football has been on television since 1937" },
          { text: "By the 2010s, live TV rights had grown to be worth billions of pounds" },
        ],
        notes: MODERN.commercialism,
      },
    ],
  },
  {
    id: "modern",
    dates: "1950–present",
    title: "Post World War II to Present",
    summary: "Professional, commercial and global",
    points: [
      {
        id: "amateur-to-professional",
        when: "1950–present",
        title: "Amateur to professional",
        detail: [
          { text: "Ability now matters more than social background" },
          { text: "Many modern “amateurs” receive public funding" },
          { text: "Fair play awards and handshakes survive from the amateur tradition" },
          { text: "Professionalism driven by wider access, money, media attention, more training time and investment" },
        ],
        notes: MODERN.amateurism,
      },
      {
        id: "maximum-wage-abolished",
        when: "1961",
        title: "Maximum wage abolished",
        detail: [
          { text: "The cap on footballers’ pay, in place since 1901, was removed" },
          { text: "Top players’ wages went on to rise enormously" },
        ],
        notes: MODERN.football,
      },
      {
        id: "tennis-open-era",
        when: "1968",
        title: "Tennis goes open",
        detail: [
          { text: "Professionals and amateurs could compete together for the first time" },
          { text: "Players could earn official prize money at major tournaments, which had been largely amateur" },
        ],
        notes: MODERN.tennis,
      },
      {
        id: "women-olympic-marathon",
        when: "1984",
        title: "Women’s Olympic marathon",
        detail: [
          { text: "Women entered the Olympic marathon, having been shut out of longer events until then" },
          { text: "This came 56 years after women entered Olympic athletics" },
        ],
        notes: MODERN.athletics,
      },
      {
        id: "bosman",
        when: "1995",
        title: "Bosman ruling",
        detail: [
          { text: "A European Court of Justice decision on football transfers" },
          { text: "Let out-of-contract players move more freely between clubs" },
          { text: "Gave players more bargaining power and raised wages" },
        ],
        notes: MODERN.football,
      },
      {
        id: "equal-prize-money",
        when: "2007",
        title: "Equal prize money in tennis",
        detail: [
          { text: "Achieved at Wimbledon and the French Open" },
          { text: "Followed a long campaign by the Women’s Tennis Association, led by Billie Jean King" },
        ],
        notes: MODERN.tennis,
      },
      {
        id: "golden-triangle",
        when: "1950–present",
        title: "Golden triangle",
        detail: [
          { text: "Sport, business/sponsorship and media depend on each other" },
          { lead: "Sport", text: "needs coverage and sponsorship to grow" },
          { lead: "Sponsors", text: "need sport’s audience to advertise to" },
          { lead: "Media", text: "needs popular sport to attract viewers" },
          { text: "Athletes gain income but face more pressure" },
        ],
        notes: MODERN.commercialism,
      },
      {
        id: "television-social-media",
        when: "1950–present",
        title: "TV and social media",
        detail: [
          { text: "Some sports changed their format for television, such as Twenty20 cricket" },
          { text: "TV rights have grown hugely, giving broadcasters a say in when events are staged" },
          { text: "Social media connects fans and performers directly" },
        ],
        notes: MODERN.commercialism,
      },
      {
        id: "womens-football",
        when: "1950–present",
        title: "Growth of women’s football",
        detail: [
          { text: "Grew through legal protection, new leagues and funding" },
          { text: "The Women’s Super League and the FIFA Women’s World Cup brought media coverage" },
          { text: "More role models now play, coach and officiate" },
        ],
        notes: MODERN.football,
      },
    ],
  },
];
