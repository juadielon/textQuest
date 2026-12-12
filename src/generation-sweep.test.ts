import { describe, expect, it } from 'vitest';
import {
  adventureGenres,
  adventureLengths,
  createAdventureSettings,
  encodeShareWord,
  parseShareWord,
  type AdventureSettings,
} from './adventure-settings';
import type { AdventureWorld } from './adventure-world';
import { generateAdventureWorld } from './generate-world';
import { checkWinnability } from './winnability';

function withoutOptionalSteps(world: AdventureWorld): AdventureWorld {
  const requiredStepIds = world.solution.goal.conditions.stepsDone ?? [];
  return {
    ...world,
    solution: {
      ...world.solution,
      steps: world.solution.steps.filter(({ id }) => requiredStepIds.includes(id)),
    },
  };
}

function recordSeedExceptions(seed: number, problems: string[], check: () => void): void {
  try {
    check();
  } catch (error) {
    problems.push(`seed ${seed}: ${error instanceof Error ? error.stack ?? error.message : String(error)}`);
  }
}

function regressionSettings(length: AdventureSettings['length']): readonly AdventureSettings[] {
  // Fixed Adventures cover every released catalogue entry directly. This small
  // sample protects only the remaining legacy seed/share/save path.
  const selected = new Map<string, AdventureSettings>();
  for (let seed = 0; selected.size < adventureGenres.length; seed += 1) {
    const settings = createAdventureSettings(seed, length);
    if (!selected.has(settings.genre)) selected.set(settings.genre, settings);
  }
  return [...selected.values()];
}

describe('legacy seeded stream regressions', () => {
  for (const length of adventureLengths) {
    it(`${length}: one seed per legacy genre stays repeatable, shareable and winnable`, () => {
      const problems: string[] = [];
      const settingsForRegression = regressionSettings(length);
      expect(new Set(settingsForRegression.map(({ genre }) => genre)))
        .toEqual(new Set(adventureGenres));

      for (const settings of settingsForRegression) {
        recordSeedExceptions(settings.seed, problems, () => {
          const world = generateAdventureWorld(settings);
          const json = JSON.stringify(world);

          if (JSON.stringify(generateAdventureWorld(settings)) !== json) {
            problems.push(`seed ${settings.seed}: regenerated world differs`);
          }
          if (JSON.stringify(generateAdventureWorld(parseShareWord(encodeShareWord(settings)))) !== json) {
            problems.push(`seed ${settings.seed}: share word gives a different world`);
          }
          // Optional routes make long checks combinatorial. Short and medium
          // check both modes; long checks the required route.
          const checks = length === 'long'
            ? [['required steps', withoutOptionalSteps(world)]] as const
            : [['with optional steps', world], ['without optional steps', withoutOptionalSteps(world)]] as const;
          for (const [label, checked] of checks) {
            const result = checkWinnability(checked);
            if ('tooLarge' in result) {
              problems.push(`seed ${settings.seed} ${label}: too large to check`);
            } else if (!result.winnable || result.unreachableStepIds.length > 0) {
              problems.push(
                `seed ${settings.seed} ${label}: not winnable `
                + `(${result.unreachableStepIds.join(', ')})`,
              );
            }
          }
        });
      }

      expect(problems).toEqual([]);
    }, 600_000);
  }

  it('records the seed and original exception while continuing the sweep', () => {
    const problems: string[] = [];
    const error = new Error('test failure');
    const otherError: unknown = 'plain failure';
    let checkedNext = false;

    recordSeedExceptions(42, problems, () => { throw error; });
    recordSeedExceptions(43, problems, () => { throw otherError; });
    recordSeedExceptions(44, problems, () => { checkedNext = true; });

    expect(problems).toEqual([
      `seed 42: ${error.stack ?? error.message}`,
      'seed 43: plain failure',
    ]);
    expect(checkedNext).toBe(true);
  });

  it('checks that removing optional steps really removes them', () => {
    const world = generateAdventureWorld(createAdventureSettings(0, 'short'));
    const trimmed = withoutOptionalSteps(world);
    expect(trimmed.solution.steps.length).toBeLessThan(world.solution.steps.length);
    expect(trimmed.solution.steps.map(({ id }) => id)).toEqual(world.solution.goal.conditions.stepsDone);
  });
});
