import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { check, parseCommands } from './guard.mjs';

const fakeGit = (branch) => ({
  isProject: (dir) => !dir.startsWith('/other'),
  isOutside: (dir) => dir.startsWith('/other'),
  branch: () => branch,
  isBranch: (_dir, ref) => ['main', 'feat/x'].includes(ref),
});
const bash = (command, branch = 'feat/x') =>
  check({ tool_name: 'Bash', tool_input: { command }, cwd: '/repo' }, fakeGit(branch));
const tool = (name, input) => check({ tool_name: name, tool_input: input, cwd: '/repo' }, fakeGit('feat/x'));

const cases = (title, reason, branch, commands) => {
  for (const command of commands) {
    test(`${title} on ${branch}: ${JSON.stringify(command)}`, () => {
      const result = bash(command, branch);
      if (reason) assert.match(result ?? 'allowed', reason);
      else assert.equal(result, null);
    });
  }
};

cases('blocks', /commit or push to main/, 'main', [
  'git commit -m "x"',
  'git add . && git commit -qam x',
  'FOO=1 git -c user.name=a commit -m x',
  'git -C /repo commit -m x',
  'if true; then git commit -m x; fi',
  'git cherry-pick abc',
  'git push',
  'git push -u origin HEAD',
  'git push origin feat/x main',
  'git switch feat/x && git switch main && git commit -m x',
]);

cases('blocks', /commit or push to main/, 'feat/x', [
  'git push origin main',
  'git push origin HEAD:main',
  'git push --force origin +feat/x:refs/heads/main',
  'git push origin --delete main',
  'git push --all',
  'git checkout main && git commit -m x',
  'git status\ngit push origin main',
]);

cases('allows', null, 'main', [
  'git status',
  'git switch main && git pull && git switch -c feat/y',
  'git switch -c feat/y && git commit -m x && git push -u origin HEAD',
  'git checkout feat/x && git commit -m x',
  'git push origin feat/x',
  'git -C /other/repo commit -m x',
  'echo "git commit"',
]);

cases('allows', null, 'feat/x', [
  'git commit -m "do not git push origin main; ever"',
  "git commit -F - <<'EOF'\ngit push origin main\nEOF",
  "# don't git push origin main\ngit push",
  'git push -u origin feat/x',
  'git push origin main:feat/x',
  'git checkout main -- README.md && git commit -m x',
  'gh pr create --base main --title x',
]);

cases('blocks', /\.env files/, 'feat/x', [
  'cat .env',
  'cat "$APP_DIR/.env"',
  'cat apps/api/.env | head',
  'grep JWT apps/renderer/.env.local',
  'grep -e JWT .env',
  "sed -n '1,5p' .env",
  'source .env',
  'cp .env /tmp/x',
  'echo $(cat .env)',
  'while read line; do echo $line; done < .env',
]);

cases('allows', null, 'feat/x', [
  'cat .env.example',
  'cat /other/repo/.env',
  'cp .env.example .env',
  'grep -n .env .gitignore',
  'ls -la .env',
  'docker compose --env-file .env config --quiet',
]);

cases('blocks', /generated code/, 'feat/x', [
  'echo x > apps/api/src/generated/dto/a.ts',
  "sed -i '' s/a/b/ packages/api-client/src/generated/index.ts",
  'echo x | tee packages/api-client/swagger-api.json',
]);

cases('allows', null, 'feat/x', [
  'cat apps/api/src/generated/dto/a.ts 2>/dev/null',
  'pnpm api:generate > /dev/null 2>&1',
  'git add packages/api-client/src/generated',
]);

test('checks the file tools', () => {
  assert.match(tool('Read', { file_path: '/repo/apps/api/.env' }), /\.env files/);
  assert.match(tool('Grep', { pattern: 'x', path: '.env' }), /\.env files/);
  assert.equal(tool('Read', { file_path: '/repo/.env.example' }), null);
  assert.match(tool('Edit', { file_path: '/repo/apps/api/src/generated/dto/a.ts' }), /generated code/);
  assert.match(tool('Write', { file_path: '/repo/packages/api-client/swagger-auth.json' }), /generated code/);
  assert.equal(tool('Edit', { file_path: '/repo/packages/api-client/generate-client.mjs' }), null);
  assert.equal(tool('Read', { file_path: '/repo/apps/api/src/generated/dto/a.ts' }), null);
  assert.equal(tool('Edit', { file_path: '/repo/apps/api/src/main.ts' }), null);
});

test('keeps quoted text in one word and separates redirections', () => {
  assert.deepEqual(parseCommands(`a 'b c' "d \\" e" 2>/dev/null >out <in && f`), [
    { words: ['a', 'b c', 'd " e'], reads: ['in'], writes: ['/dev/null', 'out'] },
    { words: ['f'], reads: [], writes: [] },
  ]);
});

test('works as a hook process in a real repository', () => {
  const repo = mkdtempSync(path.join(tmpdir(), 'guard-'));
  const hook = fileURLToPath(new URL('./guard.mjs', import.meta.url));
  const run = (command) =>
    spawnSync(process.execPath, [hook], {
      input: JSON.stringify({ tool_name: 'Bash', tool_input: { command }, cwd: repo }),
      env: { ...process.env, CLAUDE_PROJECT_DIR: repo },
      encoding: 'utf8',
    });
  try {
    execFileSync('git', ['init', '-q', '-b', 'main', repo]);
    const blocked = run('git commit -m x');
    assert.equal(blocked.status, 2);
    assert.match(blocked.stderr, /Never commit or push to main/);
    execFileSync('git', ['-C', repo, 'switch', '-q', '-c', 'feat/x']);
    assert.equal(run('git commit -m x').status, 0);
  } finally {
    rmSync(repo, { recursive: true });
  }
});
