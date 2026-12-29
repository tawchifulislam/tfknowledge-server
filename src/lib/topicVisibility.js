export const PUBLISHED_DAYS = 3;

// Everything that is not published, plus what was published in the last 3 days.
export const visibleTopics = (now = Date.now()) => {
  const cutoff = new Date(now - PUBLISHED_DAYS * 24 * 60 * 60 * 1000);
  return {
    $or: [
      { status: { $ne: 'written' } },
      { writtenAt: { $gt: cutoff } },
      // marked before the publish time was recorded
      { writtenAt: null, updatedAt: { $gt: cutoff } },
    ],
  };
};
