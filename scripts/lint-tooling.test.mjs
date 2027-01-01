import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import {
  chmodSync,
  mkdtempSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, relative, resolve } from 'node:path';
import { afterAll, afterEach, test } from 'vitest';
import { ESLint } from 'eslint';
import { defineConfig } from 'eslint/config';
import tseslint from 'typescript-eslint';
import { clearCaches } from '@typescript-eslint/typescript-estree';

const root = mkdtempSync(resolve('node_modules', '.lint-tooling-'));
const files = [
  'src/main.ts', 'src/nested/deep.ts', 'src/.hidden.ts', 'src/main.test.ts',
  'src/generated/drop.ts', 'src/generated/keep.ts', 'src/vendor/drop.ts',
  'tooling/check.ts', 'tooling/.hidden.ts', 'tooling/nested/check.ts',
  'tooling/excluded.ts',
];
for (const file of files) {
  const filename = join(root, file);
  mkdirSync(dirname(filename), { recursive: true });
  writeFileSync(filename, 'const unused: number = 1;\n');
}
writeFileSync(join(root, 'tsconfig.json'), JSON.stringify({
  compilerOptions: { strict: true },
  include: ['src'],
}));

afterEach(() => clearCaches());
afterAll(() => rmSync(root, { recursive: true, force: true }));

function runPackageScript(script, args = []) {
  const fixture = mkdtempSync(join(root, 'package-script-'));
  const { scripts } = JSON.parse(readFileSync('package.json', 'utf8'));
  const bin = join(fixture, 'node_modules', '.bin');
  const typescript = join(fixture, 'node_modules', 'typescript-native', 'bin');
  const log = join(fixture, 'commands.jsonl');
  mkdirSync(bin, { recursive: true });
  mkdirSync(typescript, { recursive: true });
  writeFileSync(join(fixture, 'package.json'), JSON.stringify({
    private: true,
    type: 'module',
    scripts,
  }));
  const recorder = [
    '#!/usr/bin/env node',
    "import { appendFileSync } from 'node:fs';",
    "appendFileSync(process.env.TOOLING_COMMAND_LOG, JSON.stringify({",
    "  command: process.argv[1].split('/').at(-1),",
    '  args: process.argv.slice(2),',
    "}) + '\\n');",
  ].join('\n');
  writeFileSync(join(bin, 'vite'), recorder);
  chmodSync(join(bin, 'vite'), 0o755);
  writeFileSync(join(typescript, 'tsc'), recorder);

  execFileSync('npm', ['run', script, '--', ...args], {
    cwd: fixture,
    env: {
      ...process.env,
      TOOLING_COMMAND_LOG: log,
    },
    stdio: 'ignore',
  });

  return readFileSync(log, 'utf8').trim().split('\n').map(line => JSON.parse(line));
}

function runDockerWrapper(wrapper) {
  const fixture = mkdtempSync(join(root, 'docker-wrapper-'));
  const bin = join(fixture, 'bin');
  const log = join(fixture, 'commands.log');
  mkdirSync(bin);
  writeFileSync(join(bin, 'docker'), [
    '#!/bin/sh',
    'printf "docker:%s\\n" "$*" >> "$TOOLING_COMMAND_LOG"',
    'if [ "$1" = compose ] && [ "$2" = version ]; then exit 0; fi',
    'while [ "$#" -gt 0 ] && [ "$1" != app ]; do shift; done',
    'if [ "$#" -eq 0 ]; then exit 2; fi',
    'shift',
    'exec "$@"',
  ].join('\n'));
  writeFileSync(join(bin, 'npm'), [
    '#!/bin/sh',
    'printf "npm:%s\\n" "$*" >> "$TOOLING_COMMAND_LOG"',
  ].join('\n'));
  chmodSync(join(bin, 'docker'), 0o755);
  chmodSync(join(bin, 'npm'), 0o755);

  execFileSync('/bin/sh', [`scripts/${wrapper}`], {
    env: {
      PATH: `${bin}:/usr/bin:/bin`,
      TOOLING_COMMAND_LOG: log,
    },
    stdio: 'ignore',
  });

  return readFileSync(log, 'utf8').trim().split('\n');
}

test('host npm runs four unambiguous app outcomes', () => {
  const { scripts } = JSON.parse(readFileSync('package.json', 'utf8'));
  assert.deepEqual(
    Object.keys(scripts).filter(script => /^(?:dev|build)(?::|$)/.test(script)).sort(),
    ['build', 'build:solution', 'dev', 'dev:solution'],
  );

  assert.deepEqual(runPackageScript('dev'), [{
    command: 'vite',
    args: ['--host', '0.0.0.0', '--port', '5173', '--strictPort'],
  }]);
  assert.deepEqual(runPackageScript('dev:solution'), [{
    command: 'vite',
    args: ['--host', '0.0.0.0', '--port', '5173', '--strictPort', '--mode', 'solution'],
  }]);

  const build = runPackageScript('build', ['--base=/textQuest/']);
  assert.deepEqual(build.map(command => command.command), ['tsc', 'vite']);
  assert.equal(
    build[1].args.filter(argument => argument.startsWith('--base=')).length,
    1,
  );
  assert.ok(build[1].args.includes('--base=/textQuest/'));

  const solutionBuild = runPackageScript('build:solution', ['--base=/textQuest/']);
  assert.deepEqual(solutionBuild.map(command => command.command), ['tsc', 'vite']);
  assert.equal(
    solutionBuild[1].args.filter(argument => argument.startsWith('--base=')).length,
    1,
  );
  assert.ok(solutionBuild[1].args.includes('--base=/textQuest/'));
  assert.ok(solutionBuild[1].args.includes('--mode'));
  assert.ok(solutionBuild[1].args.includes('solution'));
});

test('Docker live-run wrappers install once and start the requested mode', () => {
  const compose = readFileSync('compose.yaml', 'utf8');
  assert.match(compose, /node-modules:\/app\/node_modules/);
  assert.match(compose, /npm-cache:\/root\/\.npm/);
  assert.match(compose, /^  node-modules:/m);
  assert.match(compose, /^  npm-cache:/m);

  for (const [wrapper, script] of [
    ['dev-docker.sh', 'dev'],
    ['dev-solution-docker.sh', 'dev:solution'],
  ]) {
    const commands = runDockerWrapper(wrapper);
    assert.match(commands[0], /^docker:compose version$/);
    assert.match(
      commands[1],
      /^docker:compose run --rm --service-ports app /,
      wrapper,
    );
    assert.deepEqual(commands.slice(2), [
      'npm:ci',
      `npm:run ${script}`,
    ]);
  }
});

test('Docker live-run wrappers fail clearly when Docker is unavailable', () => {
  for (const wrapper of ['dev-docker.sh', 'dev-solution-docker.sh']) {
    assert.throws(
      () => execFileSync('/bin/sh', [`scripts/${wrapper}`], {
        env: { PATH: '' },
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'pipe'],
      }),
      error => {
        assert.match(error.stderr, /Docker is required/);
        return true;
      },
    );
  }
});

test('Vite enables solution mode only for the explicit solution mode', async () => {
  const { createViteConfig } = await import('../vite.config.js');
  const normal = createViteConfig({
    VITE_SOLUTION_MODE: '1',
  }, root, 'production');
  const solution = createViteConfig({}, root, 'solution');

  assert.equal(normal.base, './');
  assert.equal(
    normal.define['import.meta.env.VITE_SOLUTION_MODE'],
    '""',
  );
  assert.equal(
    solution.define['import.meta.env.VITE_SOLUTION_MODE'],
    '"1"',
  );
});

test('npm test stays a plain Vitest run so selectors and flags reach Vitest', () => {
  const { scripts } = JSON.parse(readFileSync('package.json', 'utf8'));
  assert.equal(scripts.test, 'vitest run');
});

test('Vitest uses four workers by default', async () => {
  const { default: config } = await import('../vitest.config.js');
  assert.equal(config.test.maxWorkers, 4);
});

test('explicit release metadata overrides Git for each build', async () => {
  const { createViteConfig } = await import('../vite.config.js');
  const config = createViteConfig({
    VITE_RELEASE_COMMIT: '1234567890abcdef1234567890abcdef12345678',
    VITE_RELEASE_DATE: '2026-12-30T08:09:10+10:00',
  }, '/path/that/is/not/a/git/check-out');
  assert.equal(
    config.define['import.meta.env.VITE_RELEASE_COMMIT'],
    '"1234567890abcdef1234567890abcdef12345678"',
  );
  assert.equal(
    config.define['import.meta.env.VITE_RELEASE_DATE'],
    '"2026-12-30T08:09:10+10:00"',
  );
});

test('release metadata is unknown when no source is available', async () => {
  const bin = join(root, 'unavailable-git-bin');
  mkdirSync(bin);
  const git = join(bin, 'git');
  writeFileSync(git, '#!/bin/sh\nexit 1\n');
  chmodSync(git, 0o755);
  const previousPath = process.env.PATH;
  process.env.PATH = bin;
  const { createViteConfig } = await import('../vite.config.js');
  try {
    const config = createViteConfig({}, root);
    assert.equal(
      config.define['import.meta.env.VITE_RELEASE_COMMIT'],
      '"unknown"',
    );
    assert.equal(
      config.define['import.meta.env.VITE_RELEASE_DATE'],
      '"unknown"',
    );
  } finally {
    if (previousPath === undefined) {
      Reflect.deleteProperty(process.env, 'PATH');
    } else {
      process.env.PATH = previousPath;
    }
  }
});

test('release metadata falls back to the current Git commit', async () => {
  const repository = join(root, 'release-repository');
  mkdirSync(repository);
  execFileSync('git', ['init', '--quiet'], { cwd: repository });
  execFileSync('git', ['config', 'user.name', 'Release Test'], { cwd: repository });
  execFileSync('git', ['config', 'user.email', 'release@example.test'], { cwd: repository });
  writeFileSync(join(repository, 'release.txt'), 'release\n');
  execFileSync('git', ['add', 'release.txt'], { cwd: repository });
  execFileSync('git', ['commit', '--quiet', '-m', 'Initial release'], {
    cwd: repository,
    env: {
      ...process.env,
      GIT_AUTHOR_DATE: '2026-12-29T07:08:09+10:00',
      GIT_COMMITTER_DATE: '2026-12-29T07:08:09+10:00',
    },
  });
  const commit = execFileSync('git', ['rev-parse', 'HEAD'], {
    cwd: repository,
    encoding: 'utf8',
  }).trim();
  const { createViteConfig } = await import('../vite.config.js');
  const config = createViteConfig({}, repository);
  assert.equal(
    config.define['import.meta.env.VITE_RELEASE_COMMIT'],
    JSON.stringify(commit),
  );
  assert.equal(
    config.define['import.meta.env.VITE_RELEASE_DATE'],
    '"2026-12-29T07:08:09+10:00"',
  );
});

test('production Docker configuration excludes repository metadata', () => {
  const dockerfile = readFileSync('Dockerfile', 'utf8');
  const dockerignore = readFileSync('.dockerignore', 'utf8');
  const compose = readFileSync('compose.yaml', 'utf8');
  assert.doesNotMatch(dockerfile, /^\s*COPY\s+.*\.git\b/m);
  assert.match(dockerignore, /^\.git$/m);
  assert.match(dockerfile, /ARG VITE_RELEASE_COMMIT/);
  assert.match(dockerfile, /ARG VITE_RELEASE_DATE/);
  assert.match(compose, /VITE_RELEASE_COMMIT: \$\{VITE_RELEASE_COMMIT:-unknown\}/);
  assert.match(compose, /VITE_RELEASE_DATE: \$\{VITE_RELEASE_DATE:-unknown\}/);
});

test('production Docker wrapper accepts explicit CI release metadata', () => {
  const bin = join(root, 'explicit-bin');
  mkdirSync(bin);
  const docker = join(bin, 'docker');
  writeFileSync(docker, [
    '#!/bin/sh',
    'printf "%s\\n%s\\n%s\\n" "$VITE_RELEASE_COMMIT" "$VITE_RELEASE_DATE" "$*"',
  ].join('\n'));
  chmodSync(docker, 0o755);

  const output = execFileSync('/bin/sh', ['scripts/build-production.sh'], {
    encoding: 'utf8',
    env: {
      PATH: bin,
      VITE_RELEASE_COMMIT: 'fedcba9876543210fedcba9876543210fedcba98',
      VITE_RELEASE_DATE: '2027-01-01T16:33:59+10:00',
    },
  });

  assert.equal(
    output,
    'fedcba9876543210fedcba9876543210fedcba98\n'
    + '2027-01-01T16:33:59+10:00\n'
    + 'compose build production\n',
  );
});

test('production Docker wrapper reads release metadata from host Git', () => {
  const bin = join(root, 'git-bin');
  mkdirSync(bin);
  const git = join(bin, 'git');
  writeFileSync(git, [
    '#!/bin/sh',
    'case "$*" in',
    '"log -1 --format=%H") printf "%s\\n" abcdef0123456789abcdef0123456789abcdef01 ;;',
    '"log -1 --format=%cI") printf "%s\\n" 2026-12-31T23:59:58+10:00 ;;',
    '*) exit 1 ;;',
    'esac',
  ].join('\n'));
  const docker = join(bin, 'docker');
  writeFileSync(docker, [
    '#!/bin/sh',
    'printf "%s\\n%s\\n" "$VITE_RELEASE_COMMIT" "$VITE_RELEASE_DATE"',
  ].join('\n'));
  chmodSync(git, 0o755);
  chmodSync(docker, 0o755);

  const output = execFileSync('/bin/sh', ['scripts/build-production.sh'], {
    encoding: 'utf8',
    env: { PATH: bin },
  });

  assert.equal(
    output,
    'abcdef0123456789abcdef0123456789abcdef01\n'
    + '2026-12-31T23:59:58+10:00\n',
  );
});

test('production Docker wrapper uses unknown metadata without host Git', () => {
  const bin = join(root, 'missing-git-bin');
  mkdirSync(bin);
  const git = join(bin, 'git');
  writeFileSync(git, '#!/bin/sh\nexit 1\n');
  const docker = join(bin, 'docker');
  writeFileSync(docker, [
    '#!/bin/sh',
    'printf "%s\\n%s\\n" "$VITE_RELEASE_COMMIT" "$VITE_RELEASE_DATE"',
  ].join('\n'));
  chmodSync(git, 0o755);
  chmodSync(docker, 0o755);

  const output = execFileSync('/bin/sh', ['scripts/build-production.sh'], {
    encoding: 'utf8',
    env: { PATH: bin },
  });

  assert.equal(output, 'unknown\nunknown\n');
});

test('every locked minimatch and actual lint consumer uses the checked patch', () => {
  const lock = JSON.parse(readFileSync('package-lock.json', 'utf8'));
  const copies = Object.entries(lock.packages).filter(([name]) =>
    /(^|\/)node_modules\/minimatch$/.test(name));
  assert.ok(copies.length > 0);
  for (const [name, entry] of copies) {
    assert.equal(entry.version, '11.0.25', name);
  }
  const require = createRequire(import.meta.url);
  for (const consumer of ['eslint', '@eslint/config-array', '@typescript-eslint/typescript-estree']) {
    const consumerRequire = createRequire(require.resolve(consumer));
    const installed = JSON.parse(readFileSync(consumerRequire.resolve('minimatch/package.json'), 'utf8'));
    assert.equal(installed.version, '11.0.25', consumer);
  }
});

test('ESLint walks nested and dot paths, applies ignores and restores a negated ignore', async () => {
  const eslint = new ESLint({
    cwd: root,
    overrideConfigFile: true,
    overrideConfig: defineConfig([
      { ignores: ['src/vendor/', 'src/generated/*', '!src/generated/keep.ts'] },
      { files: ['src/**/*.ts'], extends: tseslint.configs.recommended },
    ]),
  });
  const results = await eslint.lintFiles(['src/**/*.ts']);
  assert.deepEqual(results.map(result => relative(root, result.filePath)).sort(), [
    'src/.hidden.ts', 'src/generated/keep.ts', 'src/main.test.ts',
    'src/main.ts', 'src/nested/deep.ts',
  ]);
  for (const result of results) {
    assert.deepEqual(result.messages.map(message => message.ruleId), ['@typescript-eslint/no-unused-vars']);
  }
  for (const [file, ignored] of [
    ['src/main.ts', false], ['src/generated/drop.ts', true],
    ['src/generated/keep.ts', false], ['src/vendor/drop.ts', true],
  ]) {
    assert.equal(await eslint.isPathIgnored(join(root, file)), ignored, file);
  }
});

test('ESLint honours a negated files pattern with braces and extglobs', async () => {
  const eslint = new ESLint({
    cwd: root,
    overrideConfigFile: true,
    overrideConfig: [{
      files: [['src/**/!(*.test).{ts,tsx}', '!src/generated/**', '!src/vendor/**']],
      languageOptions: { parser: tseslint.parser },
      rules: { 'no-unused-vars': 'error' },
    }],
  });
  const results = await eslint.lintFiles(['src/**/*.ts']);
  assert.deepEqual(results.map(result => relative(root, result.filePath)).sort(), [
    'src/.hidden.ts', 'src/main.ts', 'src/nested/deep.ts',
  ]);
  assert.ok(results.every(result => result.messages.some(message => message.ruleId === 'no-unused-vars')));
});

for (const [file, patterns, expected] of [
  ['tooling/check.ts', ['tooling/*.ts'], true],
  ['tooling/.hidden.ts', ['tooling/*.ts'], true],
  ['tooling/nested/check.ts', ['tooling/*.ts'], /does not match/],
  ['tooling/nested/check.ts', ['tooling/*/*.ts'], true],
  ['tooling/excluded.ts', ['!tooling/excluded.ts'], /does not match/],
  ['src/main.ts', [], true],
  ['src/main.ts', ['src/*.ts'], /also was found in the project service/],
  ['tooling/check.ts', ['tooling/**/*.ts'], /disallowed '\*\*'/],
]) {
  test(`parser service checks ${file} against ${JSON.stringify(patterns)}`, () => {
    const parse = () => tseslint.parser.parseForESLint('const value: number = 1;', {
      filePath: join(root, file),
      tsconfigRootDir: root,
      projectService: { allowDefaultProject: patterns, defaultProject: 'tsconfig.json' },
      disallowAutomaticSingleRunInference: true,
    });
    if (expected === true) {
      assert.ok(parse().services.program);
    } else {
      assert.throws(parse, expected);
    }
  });
}
