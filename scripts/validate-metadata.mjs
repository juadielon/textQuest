import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const utf8 = new TextDecoder('utf-8', { fatal: true });
const conventionalTitle = /^[a-z][a-z0-9-]*(?:\([^()\r\n]+\))?!?: \S.*$/;

function readUtf8(value, description) {
  try {
    return utf8.decode(value);
  } catch {
    throw new Error(`Cannot read ${description} as UTF-8.`);
  }
}

function readOption(args, index, option) {
  const value = args[index + 1];
  if (!value || value.startsWith('--')) {
    throw new Error(`Missing value for ${option}.`);
  }
  return [value, index + 2];
}

function parseArguments(args) {
  const options = {
    repo: process.cwd(),
    evidence: undefined,
    prBody: undefined,
  };
  for (let index = 0; index < args.length;) {
    const option = args[index];
    if (option === '--repo' || option === '--base' || option === '--issue'
      || option === '--pr-body' || option === '--command-evidence') {
      const [value, next] = readOption(args, index, option);
      if (option === '--repo') options.repo = value;
      if (option === '--base') options.base = value;
      if (option === '--issue') options.issue = value;
      if (option === '--pr-body') options.prBody = value;
      if (option === '--command-evidence') options.evidence = value;
      index = next;
      continue;
    }
    throw new Error(`Unknown option: ${option}`);
  }
  if (!options.base) throw new Error('Missing required --base <revision> option.');
  if (!/^[1-9]\d*$/.test(options.issue ?? '')) {
    throw new Error('Missing required --issue <positive number> option.');
  }
  if (Boolean(options.prBody) !== Boolean(options.evidence)) {
    throw new Error('--pr-body and --command-evidence must be provided together.');
  }
  options.repo = resolve(options.repo);
  return options;
}

function runGit(repo, args) {
  const result = spawnSync('git', args, {
    cwd: repo,
    encoding: null,
    env: {
      ...process.env,
      GIT_TERMINAL_PROMPT: '0',
      GIT_PAGER: 'cat',
    },
  });
  if (result.error) throw new Error(`Cannot run Git: ${result.error.message}`);
  if (result.status !== 0) {
    throw new Error(`Cannot read Git metadata for ${args[0]}.`);
  }
  return result.stdout;
}

function readFile(repo, filename, description) {
  try {
    return readUtf8(readFileSync(resolve(repo, filename)), description);
  } catch (error) {
    if (error?.code) {
      throw new Error(`Cannot read ${description}.`);
    }
    throw error;
  }
}

function validateCommit(rawCommit, issue, revision) {
  const errors = [];
  const raw = readUtf8(rawCommit, `commit ${revision}`);
  const separator = raw.indexOf('\n\n');
  if (separator === -1) {
    throw new Error(`Commit ${revision} has no readable message.`);
  }
  const lines = raw.slice(separator + 2).replace(/\r\n?/g, '\n').split('\n');
  const title = lines.shift() ?? '';
  const body = lines.join('\n').trim();
  const label = revision.slice(0, 12);

  if (!conventionalTitle.test(title)) {
    errors.push(`Commit ${label} has an invalid Conventional Commit title.`);
  }
  if (/\\r\\n|\\n/.test(body)) {
    errors.push(`Commit ${label} contains a literal newline escape marker.`);
  }
  const explanation = body
    .replace(/^(?:Refs:\s+|Closes\s+)#\d+.*$/gm, '')
    .trim();
  if (!explanation) {
    errors.push(`Commit ${label} has no readable commit body.`);
  }
  const issueReference = new RegExp(
    `^(?:Refs:\\s+|Closes\\s+)#${issue}(?:$|[\\s,])`,
    'm',
  );
  if (!issueReference.test(body)) {
    errors.push(`Commit ${label} does not reference issue #${issue}.`);
  }
  return errors;
}

// Pull request checks are only proven when the body names an exact recorded command.
function validatePullRequest(body, evidenceText) {
  const errors = [];
  if (!new RegExp(`^(?:Refs:\\s+|Closes\\s+)#${body.issue}(?:$|[\\s,])`, 'm')
    .test(body.text)) {
    errors.push(`The pull request body does not reference issue #${body.issue}.`);
  }
  const evidence = new Set();
  for (const line of evidenceText.split(/\r?\n/)) {
    const match = line.match(/^PASS (docker compose run --rm app npm .+)$/);
    if (match) evidence.add(match[1]);
  }

  let inChecks = false;
  for (const line of body.text.split(/\r?\n/)) {
    if (/^## Checks\s*$/.test(line)) {
      inChecks = true;
      continue;
    }
    if (inChecks && /^##\s+/.test(line)) {
      inChecks = false;
    }
    if (!inChecks || !/^\s*-\s+\[[xX]\]\s+/.test(line)) continue;
    const commands = [...line.matchAll(/`([^`]+)`/g)]
      .map(match => match[1])
      .filter(command => command.startsWith('docker compose run --rm app npm '));
    if (commands.length === 0) {
      errors.push('A checked PR claim has no explicit Docker check command.');
      continue;
    }
    for (const command of commands) {
      if (!evidence.has(command)) {
        errors.push(`A checked PR claim has no passing command evidence: ${command}`);
      }
    }
  }
  return errors;
}

function validate(options) {
  const revisionList = readUtf8(
    runGit(options.repo, [
      'rev-list',
      '--reverse',
      '--no-merges',
      `${options.base}..HEAD`,
    ]),
    'commit revision list',
  ).trim();
  if (!revisionList) {
    throw new Error(`No non-merge commits found after ${options.base}.`);
  }

  const errors = [];
  for (const revision of revisionList.split('\n')) {
    errors.push(...validateCommit(
      runGit(options.repo, ['cat-file', 'commit', revision]),
      options.issue,
      revision,
    ));
  }

  if (options.prBody) {
    const body = {
      issue: options.issue,
      text: readFile(options.repo, options.prBody, 'pull request body'),
    };
    const evidence = readFile(
      options.repo,
      options.evidence,
      'command evidence',
    );
    errors.push(...validatePullRequest(body, evidence));
  }
  return errors;
}

try {
  const errors = validate(parseArguments(process.argv.slice(2)));
  if (errors.length > 0) {
    console.error(`Metadata validation failed:\n${errors.map(error => `- ${error}`).join('\n')}`);
    process.exitCode = 1;
  } else {
    console.log('Metadata validation passed.');
  }
} catch (error) {
  console.error(`Metadata validation failed: ${error.message}`);
  process.exitCode = 1;
}
