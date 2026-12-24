import assert from 'node:assert/strict';
import { test } from 'node:test';
import { nextToUpdate } from './update-next-pr.mjs';

const pr = (number, { behind = 1, checks = 'SUCCESS', since = number, ...rest } = {}) => ({
  number,
  isDraft: false,
  isCrossRepository: false,
  mergeable: 'MERGEABLE',
  autoMergeRequest: { enabledAt: `2026-12-24T10:00:0${since}Z` },
  headRef: { compare: { aheadBy: behind } },
  commits: { nodes: [{ commit: { statusCheckRollup: checks && { state: checks } } }] },
  ...rest,
});

const cases = [
  ['the longest waiting comes first', [pr(1, { since: 5 }), pr(2)], [2, 1]],
  ['one behind whose checks still run is updated', [pr(1, { checks: 'PENDING' })], [1]],
  ['one GitHub has not checked for conflicts yet is tried', [pr(1, { mergeable: 'UNKNOWN' })], [1]],
  ['the others wait for one that is up to date', [pr(1), pr(2, { behind: 0, checks: 'PENDING' })], []],
  ['the others wait for one whose checks have not started', [pr(1), pr(2, { behind: 0, checks: null })], []],
  ['a failed one that is up to date holds nobody', [pr(1), pr(2, { behind: 0, checks: 'FAILURE' })], [1]],
  ['one up to date without auto-merge holds nobody', [pr(1), pr(2, { behind: 0, autoMergeRequest: null })], [1]],
  [
    'those that cannot merge are left alone',
    [
      pr(1, { autoMergeRequest: null }),
      pr(2, { isDraft: true }),
      pr(3, { isCrossRepository: true }),
      pr(4, { mergeable: 'CONFLICTING' }),
      pr(5, { checks: 'FAILURE' }),
    ],
    [],
  ],
];

for (const [name, pullRequests, expected] of cases) {
  test(name, () => {
    assert.deepEqual(
      nextToUpdate(pullRequests).map(({ number }) => number),
      expected,
    );
  });
}
