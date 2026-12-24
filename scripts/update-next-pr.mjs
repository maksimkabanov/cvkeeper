// Merges main into the next pull request that waits for its auto-merge. The rules of main let in only a branch that is
// up to date with it, and GitHub updates none by itself. Run by .github/workflows/update-next-pr.yml.
import { pathToFileURL } from 'node:url';

const QUERY = `query ($owner: String!, $name: String!) {
  repository(owner: $owner, name: $name) {
    pullRequests(states: OPEN, baseRefName: "main", first: 50) {
      nodes {
        number
        isDraft
        isCrossRepository
        mergeable
        headRefOid
        autoMergeRequest { enabledAt }
        headRef { compare(headRef: "main") { aheadBy } }
        commits(last: 1) { nodes { commit { statusCheckRollup { state } } } }
      }
    }
  }
}`;

const FAILED = ['FAILURE', 'ERROR'];

/**
 * The pull requests to try to update, in turn, until one is. None while an up-to-date one is on its way to main: that
 * merge would leave the others behind again, and their checks would have run for nothing.
 */
export function nextToUpdate(pullRequests) {
  const waiting = pullRequests
    .filter(
      (pr) =>
        pr.autoMergeRequest &&
        !pr.isDraft &&
        !pr.isCrossRepository &&
        pr.headRef &&
        pr.mergeable !== 'CONFLICTING' &&
        !FAILED.includes(pr.commits.nodes[0]?.commit.statusCheckRollup?.state),
    )
    .sort((a, b) => a.autoMergeRequest.enabledAt.localeCompare(b.autoMergeRequest.enabledAt));
  const isBehind = (pr) => pr.headRef.compare.aheadBy > 0;
  return waiting.every(isBehind) ? waiting : [];
}

async function request(path, token, method, body) {
  const response = await fetch(`https://api.github.com${path}`, {
    method,
    headers: { authorization: `Bearer ${token}`, accept: 'application/vnd.github+json' },
    body: JSON.stringify(body),
  });
  return { status: response.status, body: await response.json() };
}

async function main() {
  const { GITHUB_REPOSITORY, GITHUB_TOKEN, UPDATE_TOKEN } = process.env;
  if (!UPDATE_TOKEN) {
    console.log('::warning::The secret PR_UPDATE_TOKEN is not set: pull requests are not updated (docs/development.md).');
    return;
  }
  const [owner, name] = GITHUB_REPOSITORY.split('/');
  const found = await request('/graphql', GITHUB_TOKEN, 'POST', { query: QUERY, variables: { owner, name } });
  if (found.status !== 200 || found.body.errors) {
    throw new Error(`Cannot read the pull requests: ${found.status} ${JSON.stringify(found.body)}`);
  }

  for (const pr of nextToUpdate(found.body.data.repository.pullRequests.nodes)) {
    const path = `/repos/${GITHUB_REPOSITORY}/pulls/${pr.number}/update-branch`;
    const { status, body } = await request(path, UPDATE_TOKEN, 'PUT', { expected_head_sha: pr.headRefOid });
    if (status === 202) {
      console.log(`Updating #${pr.number}`);
      return;
    }
    // A conflict GitHub had not found yet, or a push at this moment: the next one may go
    if (status !== 422) throw new Error(`Cannot update #${pr.number}: ${status} ${body.message}`);
    console.log(`Skipping #${pr.number}: ${body.message}`);
  }
  console.log('Nothing to update');
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) await main();
