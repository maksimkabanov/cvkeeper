// PreToolUse hook: stops an agent from breaking three rules of CLAUDE.md by accident.
//   1. Nothing is committed or pushed to main.
//   2. The project's .env files are not read.
//   3. Generated code is not edited by hand.
// It reads the common forms of shell commands, not every possible one (scripts, aliases, `bash -c "..."`), so it is a
// safety net and not a security boundary.
// Exit code 2 blocks the tool call and shows stderr to the agent.
import { execFileSync } from 'node:child_process';
import { existsSync, realpathSync } from 'node:fs';
import { homedir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const PROTECTED_BRANCH = 'main';

const MAIN_REASON =
  'Never commit or push to main (CLAUDE.md, "Git workflow"). Create a branch with `git switch -c <type>/<short-name>` ' +
  'and open a pull request.';
const ENV_REASON =
  'Do not read .env files: they hold local secrets (CLAUDE.md, "How to work"). Variable names are in .env.example.';
const GENERATED_REASON =
  'Do not edit generated code (CLAUDE.md, "How to work"). Change its source and regenerate it: `pnpm api:generate` or ' +
  '`pnpm --filter <app> db:generate`.';

const FILE_READERS = new Set(
  '. source cat bat head tail less more nl cut sort strings xxd base64 diff cp grep egrep fgrep rg sed awk'.split(' '),
);
// Their first argument is a pattern or a script, not a file.
const PATTERN_FIRST = new Set(['grep', 'egrep', 'fgrep', 'rg', 'sed', 'awk']);
const COMMIT_COMMANDS = new Set(['commit', 'cherry-pick', 'revert']);
const GIT_OPTIONS_WITH_VALUE = new Set(['-C', '-c', '--git-dir', '--work-tree', '--namespace']);
const PUSH_OPTIONS_WITH_VALUE = new Set(['-o', '--push-option', '--repo', '--receive-pack', '--exec']);
const SHELL_KEYWORDS = new Set(['if', 'then', 'else', 'elif', 'do', 'while', 'until', '!', '{', 'time', 'command']);

export function isEnvFile(file) {
  const name = path.basename(file);
  return /^\.env(\..+)?$/.test(name) && name !== '.env.example';
}

export function isGeneratedFile(file) {
  const normalized = file.split(path.sep).join('/');
  return (
    /(^|\/)src\/generated\//.test(normalized) ||
    // swagger-config.json is written by hand: it configures the generator.
    /(^|\/)packages\/api-client\/swagger(?!-config\.json$)[^/]*\.json$/.test(normalized)
  );
}

/**
 * Splits a shell command into simple commands. Quoted text stays inside one word, heredoc bodies and comments are
 * dropped. Returns `[{ words, reads, writes }]`, where `reads` and `writes` are redirection targets.
 */
export function parseCommands(source) {
  const commands = [];
  let command = { words: [], reads: [], writes: [] };
  let word = null;
  let target = 'words';
  let heredocs = [];

  const endWord = () => {
    if (word === null) return;
    if (target === 'heredoc') heredocs.push(word);
    else if (target !== 'ignored') command[target].push(word);
    word = null;
    target = 'words';
  };
  const endCommand = () => {
    endWord();
    target = 'words';
    if (command.words.length || command.reads.length || command.writes.length) commands.push(command);
    command = { words: [], reads: [], writes: [] };
  };

  for (let i = 0; i < source.length; i++) {
    const char = source[i];
    if (char === '\\') {
      i++;
      if (i < source.length && source[i] !== '\n') word = (word ?? '') + source[i];
    } else if (char === "'") {
      const end = source.indexOf("'", i + 1);
      const stop = end === -1 ? source.length : end;
      word = (word ?? '') + source.slice(i + 1, stop);
      i = stop;
    } else if (char === '"') {
      word ??= '';
      for (i++; i < source.length && source[i] !== '"'; i++) {
        if (source[i] === '\\' && /["\\$`]/.test(source[i + 1] ?? '')) i++;
        word += source[i];
      }
    } else if (char === '\n') {
      endCommand();
      for (const delimiter of heredocs) {
        let line;
        do {
          const end = source.indexOf('\n', i + 1);
          const stop = end === -1 ? source.length : end;
          line = source.slice(i + 1, stop);
          i = stop;
        } while (line.replace(/^\t+/, '') !== delimiter && i < source.length);
      }
      heredocs = [];
    } else if (char === ' ' || char === '\t') {
      endWord();
    } else if (char === '#' && word === null) {
      const end = source.indexOf('\n', i);
      i = (end === -1 ? source.length : end) - 1;
    } else if (char === '<' || char === '>') {
      // `2>file`: the digit is a file descriptor, not an argument.
      if (word !== null && /^\d+$/.test(word)) word = null;
      endWord();
      const operator = /^(<<<|<<-?|<&|<|>>|>\||>&|>)/.exec(source.slice(i))[0];
      i += operator.length - 1;
      if (operator === '<') target = 'reads';
      else if (operator === '<<' || operator === '<<-') target = 'heredoc';
      else if (operator === '<<<' || operator.endsWith('&')) target = 'ignored';
      else target = 'writes';
    } else if (char === '&' && source[i + 1] === '>') {
      endWord(); // `&>file`
    } else if (';|&()`'.includes(char)) {
      endCommand();
    } else {
      word = (word ?? '') + char;
    }
  }
  endCommand();
  return commands;
}

function positionals(args, optionsWithValue = new Set()) {
  const result = [];
  for (let i = 0; i < args.length; i++) {
    if (optionsWithValue.has(args[i])) i++;
    else if (!args[i].startsWith('-')) result.push(args[i]);
  }
  return result;
}

function pushesToMain(args, branch) {
  if (args.some((arg) => arg === '--all' || arg === '--branches' || arg === '--mirror')) return true;
  const refspecs = positionals(args, PUSH_OPTIONS_WITH_VALUE).slice(1);
  if (refspecs.length === 0) return branch === PROTECTED_BRANCH;
  return refspecs.some((refspec) => {
    const destination = refspec.replace(/^\+/, '').split(':').pop().replace(/^refs\/heads\//, '');
    return (destination === 'HEAD' || destination === '@' ? branch : destination) === PROTECTED_BRANCH;
  });
}

/** The branch after `git switch` or `git checkout`, or undefined when the command does not change it. */
function branchAfter(subcommand, args, isBranch) {
  const create = args.findIndex((arg) => ['-c', '-C', '-b', '-B', '--create', '--force-create'].includes(arg));
  if (create !== -1) return args[create + 1];
  if (args.includes('--')) return undefined;
  const [name] = positionals(args);
  if (name === undefined) return undefined;
  return subcommand === 'switch' || isBranch(name) ? name : undefined;
}

const expandHome = (file) => file.replace(/^~(?=\/|$)/, homedir());

/** A path that cannot be resolved (`$DIR/.env`) counts as the project's. */
function isProjectEnvFile(file, dir, git) {
  return isEnvFile(file) && !git.isOutside(path.dirname(path.resolve(dir, expandHome(file))));
}

function checkBash(source, cwd, git) {
  let dir = cwd;
  // Branches switched to earlier in the same command line, by folder.
  const switched = new Map();

  for (const { words, reads, writes } of parseCommands(source)) {
    if (reads.some((file) => isProjectEnvFile(file, dir, git))) return ENV_REASON;
    if (writes.some((file) => isGeneratedFile(path.resolve(dir, file)))) return GENERATED_REASON;

    let start = 0;
    while (SHELL_KEYWORDS.has(words[start]) || /^\w+=/.test(words[start] ?? '')) start++;
    const name = path.basename(words[start] ?? '');
    const args = words.slice(start + 1);

    if (name === 'cd') {
      const next = path.resolve(dir, expandHome(args[0] ?? '~'));
      if (existsSync(next)) dir = next;
      continue;
    }

    if (FILE_READERS.has(name)) {
      let files = positionals(args);
      const patternInOption = args.some((arg) => arg === '-e' || arg === '-f');
      if (PATTERN_FIRST.has(name) && !patternInOption) files = files.slice(1);
      // `cp .env.example .env` writes the file, it does not read it.
      if (name === 'cp') files = files.slice(0, -1);
      if (files.some((file) => isProjectEnvFile(file, dir, git))) return ENV_REASON;
    }

    const editsInPlace = name === 'tee' || (name === 'sed' && args.some((arg) => /^(-[a-zA-Z]*i|--in-place)/.test(arg)));
    if (editsInPlace && args.some((arg) => isGeneratedFile(path.resolve(dir, arg)))) return GENERATED_REASON;

    if (name !== 'git') continue;
    let gitDir = dir;
    let at = 0;
    while (args[at]?.startsWith('-')) {
      if (args[at] === '-C') gitDir = path.resolve(gitDir, args[at + 1] ?? '');
      at += GIT_OPTIONS_WITH_VALUE.has(args[at]) ? 2 : 1;
    }
    const subcommand = args[at];
    const rest = args.slice(at + 1);
    if (!git.isProject(gitDir)) continue;

    const branch = switched.get(gitDir) ?? git.branch(gitDir);
    if (subcommand === 'switch' || subcommand === 'checkout') {
      const next = branchAfter(subcommand, rest, (ref) => git.isBranch(gitDir, ref));
      if (next) switched.set(gitDir, next);
    }
    if (COMMIT_COMMANDS.has(subcommand) && branch === PROTECTED_BRANCH) return MAIN_REASON;
    if (subcommand === 'push' && pushesToMain(rest, branch)) return MAIN_REASON;
  }
  return null;
}

/** Returns why the tool call is not allowed, or null when it is. */
export function check({ tool_name: tool, tool_input: input = {}, cwd }, git) {
  if (tool === 'Bash') return checkBash(input.command ?? '', cwd, git);

  const file = input.file_path ?? input.notebook_path ?? input.path;
  if (!file) return null;
  if ((tool === 'Read' || tool === 'Grep') && isProjectEnvFile(file, cwd, git)) return ENV_REASON;
  if (['Edit', 'Write', 'NotebookEdit'].includes(tool) && isGeneratedFile(path.resolve(cwd, file))) {
    return GENERATED_REASON;
  }
  return null;
}

export function createGit(projectDir) {
  const run = (dir, ...args) => {
    try {
      return execFileSync('git', args, { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
    } catch {
      return null;
    }
  };
  // Worktrees of one repository share this folder, so the rules hold in all of them and in no other repository.
  const commonDir = (dir) => run(dir, 'rev-parse', '--path-format=absolute', '--git-common-dir');
  const project = commonDir(projectDir);
  const isProject = (dir) => project !== null && commonDir(dir) === project;
  return {
    isProject,
    isOutside: (dir) => existsSync(dir) && !isProject(dir),
    branch: (dir) => run(dir, 'branch', '--show-current'),
    isBranch: (dir, ref) => run(dir, 'show-ref', '--verify', `refs/heads/${ref}`) !== null,
  };
}

async function main() {
  let text = '';
  for await (const chunk of process.stdin) text += chunk;
  const input = JSON.parse(text);
  const cwd = input.cwd ?? process.cwd();
  const reason = check({ ...input, cwd }, createGit(process.env.CLAUDE_PROJECT_DIR ?? cwd));
  if (reason) {
    console.error(reason);
    process.exitCode = 2;
  }
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
