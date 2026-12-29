// @vitest-environment happy-dom
import { afterEach, expect, it, vi } from 'vitest';
import { privateCrimeMystery } from './private-crime-mystery';
import { renderPlayScreen } from './play-screen';

vi.mock('./saves', async (importOriginal) => {
  const original = await importOriginal<typeof import('./saves')>();
  return {
    ...original,
    MAX_SAVE_COMMANDS: 1,
  };
});

afterEach(() => {
  vi.restoreAllMocks();
  document.body.replaceChildren();
});

it('blocks play after the private story reaches the save command limit', () => {
  const onCommand = vi.fn();
  const target = document.createElement('main');
  document.body.append(target);
  renderPlayScreen(target, privateCrimeMystery, {
    commands: ['look'],
    onCommand,
  });

  for (const command of ['look', 'undo']) {
    const input = target.querySelector<HTMLInputElement>('#play-command')!;
    input.value = command;
    target.querySelector<HTMLFormElement>('.play-command')!.requestSubmit();

    expect(target.querySelector('#play-response')?.textContent)
      .toContain('save command limit');
    expect(target.querySelector('#play-response')?.classList.contains('visually-hidden'))
      .toBe(false);
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(document.activeElement).toBe(input);
  }

  expect(onCommand).not.toHaveBeenCalled();
});
