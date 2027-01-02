import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { afterEach, test } from 'vitest';

const repository = resolve(import.meta.dirname, '..');
const fixtures = [];

afterEach(() => {
  for (const fixture of fixtures.splice(0)) {
    rmSync(fixture, { recursive: true, force: true });
  }
});

function createFixture() {
  const fixture = mkdtempSync(resolve('node_modules', '.metadata-validator-'));
  fixtures.push(fixture);
  runGit(fixture, 'init', '--quiet');
  runGit(fixture, 'config', 'user.name', 'Metadata Test');
  runGit(fixture, 'config', 'user.email', 'metadata@example.test');
  runGit(
    fixture,
    'commit',
    '--quiet',
    '--allow-empty',
    '-m',
    'chore: create fixture',
    '-m',
    'Create the fixture baseline.',
  );
  return fixture;
}

function runGit(cwd, ...args) {
  const result = spawnSync('git', args, {
    cwd,
    encoding: 'utf8',
  });
  assert.equal(result.status, 0, result.stderr);
}

function validate(fixture, ...args) {
  return spawnSync(
    'npm',
    ['run', 'validate:metadata', '--', '--repo', fixture, ...args],
    {
      cwd: repository,
      encoding: 'utf8',
    },
  );
}

function addCommit(fixture, title, body) {
  const args = ['commit', '--quiet', '--allow-empty', '-m', title];
  if (body !== undefined) args.push('-m', body);
  runGit(fixture, ...args);
}

for (const marker of ['\\n', '\\r\\n']) {
  test(`rejects the literal ${marker} marker in a commit body`, () => {
    const fixture = createFixture();
    runGit(fixture, 'branch', 'base');
    addCommit(
      fixture,
      'feat: add validation',
      `Explain the change.${marker}Keep the second paragraph readable.\n\nRefs: #215`,
    );

    const result = validate(fixture, '--base', 'base', '--issue', '215');

    assert.notEqual(result.status, 0);
    assert.match(`${result.stdout}${result.stderr}`, /literal newline escape marker/i);
  });
}

for (const [name, title, body, expected] of [
  [
    'empty commit body',
    'feat: add validation',
    undefined,
    /readable commit body/i,
  ],
  [
    'body containing only an issue reference',
    'feat: add validation',
    'Refs: #215',
    /readable commit body/i,
  ],
  [
    'invalid Conventional Commit title',
    'Add validation',
    'Explain the change.\n\nRefs: #215',
    /invalid Conventional Commit title/i,
  ],
  [
    'missing issue reference',
    'feat: add validation',
    'Explain the change.',
    /does not reference issue #215/i,
  ],
]) {
  test(`rejects a commit with ${name}`, () => {
    const fixture = createFixture();
    runGit(fixture, 'branch', 'base');
    addCommit(fixture, title, body);

    const result = validate(fixture, '--base', 'base', '--issue', '215');

    assert.notEqual(result.status, 0);
    assert.match(`${result.stdout}${result.stderr}`, expected);
  });
}

test('rejects a commit message that is not readable as UTF-8', () => {
  const fixture = createFixture();
  runGit(fixture, 'branch', 'base');
  const tree = spawnSync('git', ['rev-parse', 'HEAD^{tree}'], {
    cwd: fixture,
    encoding: 'utf8',
  }).stdout.trim();
  const parent = spawnSync('git', ['rev-parse', 'HEAD'], {
    cwd: fixture,
    encoding: 'utf8',
  }).stdout.trim();
  const commit = Buffer.concat([
    Buffer.from([
      `tree ${tree}`,
      `parent ${parent}`,
      'author Metadata Test <metadata@example.test> 1767225600 +0000',
      'committer Metadata Test <metadata@example.test> 1767225600 +0000',
      '',
      'feat: add validation',
      '',
      'Explain the change: ',
    ].join('\n')),
    Buffer.from([0xff]),
    Buffer.from('\n\nRefs: #215\n'),
  ]);
  const object = spawnSync(
    'git',
    ['hash-object', '-t', 'commit', '-w', '--stdin'],
    { cwd: fixture, input: commit, encoding: 'utf8' },
  );
  assert.equal(object.status, 0, object.stderr);
  runGit(fixture, 'update-ref', 'HEAD', object.stdout.trim());

  const result = validate(fixture, '--base', 'base', '--issue', '215');

  assert.notEqual(result.status, 0);
  assert.match(
    `${result.stdout}${result.stderr}`,
    /Cannot read commit .* as UTF-8/,
  );
});

test('accepts readable Conventional Commit metadata', () => {
  const fixture = createFixture();
  runGit(fixture, 'branch', 'base');
  addCommit(
    fixture,
    'feat(metadata): validate prepared changes',
    'Explain why the validator is needed.\n\nRefs: #215',
  );

  const result = validate(fixture, '--base', 'base', '--issue', '215');

  assert.equal(result.status, 0, `${result.stdout}${result.stderr}`);
  assert.match(result.stdout, /Metadata validation passed/);
});

test('accepts checked PR claims only when passing command evidence is supplied', () => {
  const fixture = createFixture();
  runGit(fixture, 'branch', 'base');
  addCommit(
    fixture,
    'feat: add validation',
    'Explain the change.\n\nRefs: #215',
  );
  const prBody = join(fixture, 'pull-request.md');
  const evidence = join(fixture, 'metadata-checks.txt');
  writeFileSync(prBody, [
    '## Related issues',
    '',
    'Closes #215',
    '',
    '## Checks',
    '',
    '- [x] Tests pass (`docker compose run --rm app npm test`)',
    '- [ ] Build passes (`docker compose run --rm app npm run build`)',
  ].join('\n'));
  writeFileSync(evidence, 'PASS docker compose run --rm app npm test\n');

  const result = validate(
    fixture,
    '--base',
    'base',
    '--issue',
    '215',
    '--pr-body',
    prBody,
    '--command-evidence',
    evidence,
  );

  assert.equal(result.status, 0, `${result.stdout}${result.stderr}`);
});

test('rejects a checked PR claim without matching passing evidence', () => {
  const fixture = createFixture();
  runGit(fixture, 'branch', 'base');
  addCommit(
    fixture,
    'feat: add validation',
    'Explain the change.\n\nRefs: #215',
  );
  const prBody = join(fixture, 'pull-request.md');
  const evidence = join(fixture, 'metadata-checks.txt');
  writeFileSync(prBody, [
    '## Related issues',
    '',
    'Closes #215',
    '',
    '## Checks',
    '',
    '- [x] ESLint passes (`docker compose run --rm app npm run lint`)',
    '- [x] Build passes (`docker compose run --rm app npm run build`)',
  ].join('\n'));
  writeFileSync(
    evidence,
    'PASS docker compose run --rm app npm run lint\n',
  );

  const result = validate(
    fixture,
    '--base',
    'base',
    '--issue',
    '215',
    '--pr-body',
    prBody,
    '--command-evidence',
    evidence,
  );

  assert.notEqual(result.status, 0);
  assert.match(`${result.stdout}${result.stderr}`, /no passing command evidence/i);
});

test('rejects a PR body without the expected issue relationship', () => {
  const fixture = createFixture();
  runGit(fixture, 'branch', 'base');
  addCommit(
    fixture,
    'feat: add validation',
    'Explain the change.\n\nRefs: #215',
  );
  const prBody = join(fixture, 'pull-request.md');
  const evidence = join(fixture, 'metadata-checks.txt');
  writeFileSync(prBody, [
    '## Related issues',
    '',
    'Metadata validation work.',
    '',
    '## Checks',
    '',
    '- [x] Tests pass (`docker compose run --rm app npm test`)',
  ].join('\n'));
  writeFileSync(evidence, 'PASS docker compose run --rm app npm test\n');

  const result = validate(
    fixture,
    '--base',
    'base',
    '--issue',
    '215',
    '--pr-body',
    prBody,
    '--command-evidence',
    evidence,
  );

  assert.notEqual(result.status, 0);
  assert.match(
    `${result.stdout}${result.stderr}`,
    /pull request body does not reference issue #215/i,
  );
});

test('rejects an embedded PR relationship label', () => {
  const fixture = createFixture();
  runGit(fixture, 'branch', 'base');
  addCommit(
    fixture,
    'feat: add validation',
    'Explain the change.\n\nRefs: #215',
  );
  const prBody = join(fixture, 'pull-request.md');
  const evidence = join(fixture, 'metadata-checks.txt');
  writeFileSync(prBody, [
    '## Related issues',
    '',
    'NotRefs: #215',
    'oldCloses: #215',
    '',
    '## Checks',
    '',
    '- [x] Tests pass (`docker compose run --rm app npm test`)',
  ].join('\n'));
  writeFileSync(evidence, 'PASS docker compose run --rm app npm test\n');

  const result = validate(
    fixture,
    '--base',
    'base',
    '--issue',
    '215',
    '--pr-body',
    prBody,
    '--command-evidence',
    evidence,
  );

  assert.notEqual(result.status, 0);
  assert.match(
    `${result.stdout}${result.stderr}`,
    /pull request body does not reference issue #215/i,
  );
});
