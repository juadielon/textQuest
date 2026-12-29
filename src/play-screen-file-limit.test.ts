// @vitest-environment happy-dom
import { afterEach, expect, it, vi } from 'vitest';
import { privateCrimeMystery } from './private-crime-mystery';
import { renderPlayScreen } from './play-screen';
import {
  createSave,
  exportSaveFile,
  MAX_COMMAND_LENGTH,
  MAX_SAVE_FILE_LENGTH,
  MAX_SAVE_NAME_LENGTH,
} from './saves';

vi.mock('./saves', async (importOriginal) => {
  const original = await importOriginal<typeof import('./saves')>();
  return {
    ...original,
    exportSaveFile: (save: Parameters<typeof original.exportSaveFile>[0]) => {
      const text = original.exportSaveFile(save);
      if (text.length > 5_000) {
        throw new original.SaveError(
          'too-large',
          'This save is too large to keep or export.',
        );
      }
      return text;
    },
    MAX_COMMAND_LENGTH: 20,
    MAX_SAVE_COMMANDS: 1_000,
    MAX_SAVE_FILE_LENGTH: 5_000,
    MAX_SAVE_NAME_LENGTH: 5,
  };
});

afterEach(() => {
  vi.restoreAllMocks();
  document.body.replaceChildren();
});

it('blocks the next command at the private story save file limit', () => {
  const name = '\ud800'.repeat(MAX_SAVE_NAME_LENGTH);
  const fullCommand = '\ud800'.repeat(MAX_COMMAND_LENGTH);
  const commands = Array<string>(2).fill(fullCommand);
  const size = (values: readonly string[]) => JSON.stringify(
    createSave(name, privateCrimeMystery.id, values, new Date()),
    null,
    2,
  ).length;
  const baseSize = size([...commands, '', 'look']);
  const nextSize = size([...commands, fullCommand, '', 'look']);
  expect(baseSize).toBeLessThan(MAX_SAVE_FILE_LENGTH);
  const entrySize = nextSize - baseSize;
  const fullEntries = Math.floor(
    (MAX_SAVE_FILE_LENGTH - baseSize) / entrySize,
  );
  for (let index = 0; index < fullEntries; index += 1) {
    commands.push(fullCommand);
  }
  let fillerSize = MAX_SAVE_FILE_LENGTH - size([...commands, '', 'look']);
  const exactContent = (length: number): string | undefined => {
    for (
      let surrogateCount = 0;
      surrogateCount <= MAX_COMMAND_LENGTH;
      surrogateCount += 1
    ) {
      for (
        let slashCount = 0;
        slashCount + surrogateCount <= MAX_COMMAND_LENGTH;
        slashCount += 1
      ) {
        const plainCount = length - surrogateCount * 6 - slashCount * 2;
        if (
          plainCount >= 0
          && plainCount + slashCount + surrogateCount <= MAX_COMMAND_LENGTH
        ) {
          return 'a'.repeat(plainCount)
            + '\\'.repeat(slashCount)
            + '\ud800'.repeat(surrogateCount);
        }
      }
    }
    return undefined;
  };
  let filler = exactContent(fillerSize);
  if (filler === undefined) throw new Error('Could not construct an exact-size save fixture.');
  if (filler === '') {
    commands[0] = `a${commands[0].slice(1)}`;
    fillerSize += 5;
    filler = exactContent(fillerSize)!;
  }
  commands.push(filler);
  expect(size([...commands, 'look'])).toBe(MAX_SAVE_FILE_LENGTH);

  const onCommand = vi.fn();
  const target = document.createElement('main');
  document.body.append(target);
  renderPlayScreen(target, privateCrimeMystery, { commands, onCommand });

  const type = (command: string): void => {
    const input = target.querySelector<HTMLInputElement>('#play-command')!;
    input.value = command;
    target.querySelector<HTMLFormElement>('.play-command')!.requestSubmit();
  };
  type('look');
  expect(onCommand).toHaveBeenCalledOnce();
  const recorded = onCommand.mock.calls[0][0];
  expect(exportSaveFile(createSave(
    name,
    privateCrimeMystery.id,
    recorded,
    new Date(),
  ))).toHaveLength(MAX_SAVE_FILE_LENGTH);
  type('look');

  expect(onCommand).toHaveBeenCalledOnce();
  expect(target.querySelector('#play-response')?.textContent)
    .toContain('save file limit');
});
