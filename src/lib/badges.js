// All badge names and thresholds live here. To rename a badge or change how
// many reads it needs, edit this one file; the website reads it from the API.

export const READER_TIERS = [
  {
    id: 'onweshi',
    min: 1,
    name: 'অন্বেষী',
    gloss: 'Seeker, read the first article',
    tone: 'bronze',
    icon: 'compass',
  },
  {
    id: 'mononshil',
    min: 5,
    name: 'মননশীল',
    gloss: 'Thoughtful reader, five articles',
    tone: 'silver',
    icon: 'books',
  },
  {
    id: 'gyantapos',
    min: 15,
    name: 'জ্ঞানতাপস',
    gloss: 'Devoted to knowledge, fifteen articles',
    tone: 'gold',
    icon: 'crown',
  },
  {
    id: 'gyansindhu',
    min: 50,
    name: 'জ্ঞানসিন্ধু',
    gloss: 'Ocean of knowledge, fifty articles',
    tone: 'emerald',
    icon: 'waves',
  },
];

export const WRITER_TIERS = [
  {
    id: 'nobokolom',
    min: 1,
    name: 'নবকলম',
    gloss: 'New pen, first article published',
    tone: 'bronze',
    icon: 'feather',
  },
  {
    id: 'shobdoshilpi',
    min: 5,
    name: 'শব্দশিল্পী',
    gloss: 'Word artist, five articles published',
    tone: 'gold',
    icon: 'scroll',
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
