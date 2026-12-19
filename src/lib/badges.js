// All badge names and thresholds live here. To rename a badge or change how
// many reads it needs, edit this one file; the website reads it from the API.

export const READER_TIERS = [
  {
    id: 'talib',
    min: 1,
    name: 'তালিবুল ইলম',
    gloss: 'Seeker of knowledge',
    tone: 'bronze',
    icon: 'compass',
  },
  {
    id: 'mutalia',
    min: 3,
    name: 'মুতালিআকারী',
    gloss: 'Devoted reader',
    tone: 'silver',
    icon: 'books',
  },
  {
    // "more than 5 reads" = 6 or more
    id: 'faris',
    min: 6,
    name: 'ফারিসুল ইলম',
    gloss: 'Heroic reader, knight of knowledge',
    tone: 'gold',
    icon: 'crown',
  },
  {
    id: 'bahr',
    min: 25,
    name: 'বাহরুল ইলম',
    gloss: 'Ocean of knowledge',
    tone: 'emerald',
    icon: 'waves',
  },
];

export const WRITER_TIERS = [
  {
    id: 'muhaqqiq',
    min: 1,
    name: 'মুহাক্কিক',
    gloss: 'Researcher, first reviewed article published',
    tone: 'gold',
    icon: 'scroll',
  },
  {
    id: 'sahib',
    min: 3,
    name: 'সাহিবুল কলম',
    gloss: 'Master of the pen, three articles published',
    tone: 'emerald',
    icon: 'feather',
  },
];

const describe = (tiers, count, kind) =>
  tiers.map(tier => ({
    ...tier,
    kind,
    earned: count >= tier.min,
    progress: Math.min(1, count / tier.min),
    remaining: Math.max(0, tier.min - count),
  }));

export const computeBadges = ({ reads = 0, research = 0 }) => {
  const all = [
    ...describe(READER_TIERS, reads, 'reader'),
    ...describe(WRITER_TIERS, research, 'writer'),
  ];
  return {
    all,
    earned: all.filter(b => b.earned),
    // the closest reading goal, shown as "3 more to go"
    nextReader: all.find(b => b.kind === 'reader' && !b.earned) || null,
  };
};

// Badges whose threshold was crossed when the count went from `before` to `after`
export const newlyEarned = (tiers, before, after) =>
  tiers.filter(t => t.min > before && t.min <= after);
