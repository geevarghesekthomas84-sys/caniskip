// Joins the facts from the scan, the written reviews and the test results.

// A test that contradicts the written verdict always wins over the words.
const contradicts = (verdict, result) => (verdict === 'skip' && result === 'fails') || (verdict === 'allow' && result === 'works');

export function mergeReviews(packages, reviews, probes) {
  return packages.map(({ tested: _tested, disputed: _disputed, reviewed: _reviewed, ...facts }) => {
    const review = reviews[facts.name];
    const probe = probes[facts.name];
    const merged = {
      ...facts,
      verdict: review?.verdict ?? 'unsettled',
      kind: review?.kind ?? 'unread',
      does: review?.does ?? 'New in the index. Nobody has read this script yet.',
      without: review?.without ?? 'Not tested yet.',
      // current: we read exactly this code. changed: the code is different now. none: not read.
      review: !review ? 'none' : review.fingerprint === facts.fingerprint ? 'current' : 'changed',
      // The exact version we read. The lockfile check approves this one and no other.
      ...(review ? { reviewed: review.version } : {}),
    };
    if (probe) {
      const { result, version, date, node, platform, error } = probe;
      merged.tested = { result, version, date, node, platform, ...(error ? { error } : {}) };
      if (contradicts(merged.verdict, result)) {
        merged.disputed = merged.verdict;
        merged.verdict = 'unsettled';
        merged.without = `The latest test disagrees with our last verdict ("${merged.disputed}"). Someone has to look again.`;
      }
    }
    return merged;
  });
}

export const waiting = (packages) => packages.filter((p) => p.disputed || p.review !== 'current' || (p.verdict === 'allow' && p.reviewed !== p.version));
