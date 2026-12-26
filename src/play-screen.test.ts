// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { worldNamesFrom } from './content/world-names';
import type { PlayWorld } from './engine/play';
import { privateCrimeMystery } from './private-crime-mystery';
import { renderPlayScreen } from './play-screen';
import {
  createSave,
  exportSaveFile,
  MAX_COMMAND_LENGTH,
  MAX_SAVE_COMMANDS,
  MAX_SAVE_FILE_LENGTH,
  MAX_SAVE_NAME_LENGTH,
} from './saves';
import { findWinningCommands } from './solution';

function world(): PlayWorld {
  return {
    ...privateCrimeMystery.world,
    names: worldNamesFrom(
      privateCrimeMystery.pack,
      privateCrimeMystery.world,
    ),
    storyFacts: privateCrimeMystery.proof.facts,
    choiceNames: privateCrimeMystery.decisionChoices.map(
      ({ stepId, label, response }) => ({
        id: stepId,
        name: label,
        response,
      }),
    ),
  };
}

function render(options: Parameters<typeof renderPlayScreen>[2] = {}): HTMLElement {
  const target = document.createElement('main');
  document.body.append(target);
  renderPlayScreen(target, privateCrimeMystery, options);
  return target;
}

function type(target: HTMLElement, command: string): void {
  const input = target.querySelector<HTMLInputElement>('#play-command')!;
  input.value = command;
  target.querySelector<HTMLFormElement>('.play-command')!.requestSubmit();
}

afterEach(() => {
  vi.restoreAllMocks();
  document.body.replaceChildren();
});

describe('the private story play screen', () => {
  it('runs a typed command and records the rendered state', () => {
    const onCommand = vi.fn();
    const target = render({ onCommand });

    type(target, 'go Control room');

    expect(target.querySelector('.play-place-name')?.textContent)
      .toBe('Control room');
    expect(target.querySelector('.play-sidebar > p')?.textContent)
      .toBe('Turns taken: 1');
    expect(target.querySelector('.play-typed')?.textContent)
      .toBe('> go Control room');
    expect(target.querySelector('[aria-live="polite"]')?.textContent)
      .toContain('control room');
    expect(document.activeElement).toBe(
      target.querySelector('#play-command'),
    );
    expect(onCommand).toHaveBeenCalledWith(
      ['go Control room'],
    );
  });

  it('exposes the scene as the primary labelled region and keeps field notes secondary', () => {
    const target = render();
    const workspace = target.querySelector('.play-workspace')!;
    const fieldNotes = target.querySelector('.play-field-notes')!;

    expect(workspace.getAttribute('aria-labelledby'))
      .toBe(target.querySelector('.play-place > h2')?.id);
    expect(fieldNotes.getAttribute('aria-label')).toBe('Field notes');
    expect(target.querySelector('.play-command')?.getAttribute('aria-label'))
      .toBe('Give a command');
    expect(target.querySelector('.play-command-hint')?.textContent)
      .toContain('Type look');
    expect(target.querySelector('#play-response')?.getAttribute('role'))
      .toBe('status');
  });

  it('shows only established case facts, not unresolved questions or counts', () => {
    const pending = privateCrimeMystery.proof.facts[0];
    const unopened = render();

    expect(unopened.querySelector('.play-case-progress')?.textContent)
      .not.toContain('Open questions');
    expect(unopened.querySelector('.play-case-progress')?.textContent)
      .not.toContain(pending.question ?? '');
    expect(unopened.querySelector('.play-case-summary')).toBeNull();

    const established = render({
      commands: ['take Evidence notebook', 'go Control room', 'use Evidence notebook'],
    });
    const progress = established.querySelector('.play-case-progress')?.textContent ?? '';

    expect(progress).toContain(pending.claim);
    expect(progress).not.toContain(pending.question ?? '');
    expect(progress).not.toMatch(/\d+ of \d+ facts proved/);
  });

  it('composes a clear opening without repeating the location or objective', () => {
    const target = render();
    const scene = target.querySelector('.play-place')!;
    const sceneText = scene.textContent?.replace(/\s+/g, ' ') ?? '';

    expect(sceneText.match(/Receiving room/g)).toHaveLength(1);
    expect(sceneText.match(/prove the timeline, method, access and motive/g))
      .toHaveLength(1);
    expect(sceneText).toContain('Elias Rook is dead by the radio mast');
    expect(sceneText).toContain('nine-minute');
    expect(sceneText).toContain('audit');
    expect(sceneText).toContain('Rain');
    expect(sceneText).toContain('ON AIR');
    expect(sceneText).toContain('watched corridor');
    expect(sceneText).toContain('Duty log');
    expect(sceneText).toContain('Control room');
    expect(sceneText).toContain('Tape archive');
    expect(sceneText).toContain('Station office');
    expect(scene.querySelectorAll('.play-objective')).toHaveLength(0);
    expect(scene.querySelectorAll('.play-description')).toHaveLength(1);
  });

  it('offers accessible read controls only for carried items and discovered evidence', () => {
    const target = render();
    const [, initialEvidence] = target.querySelectorAll('.play-sidebar > ul');
    const thingsHere = target.querySelector('.play-items-here')?.textContent ?? '';

    expect(thingsHere).toContain('Duty log');
    expect(thingsHere).toContain('Evidence notebook');
    expect(thingsHere).not.toContain('20:17 — Service key 3');
    expect(initialEvidence.textContent).not.toContain('Duty log');
    expect(target.querySelector('[aria-label="Read Duty log"]')).toBeNull();
    target.querySelector<HTMLButtonElement>('[aria-label="Inspect Duty log"]')?.click();
    type(target, 'take Duty log');
    expect(target.querySelector('.play-entry:last-child p:last-child')?.textContent)
      .toContain('already recorded evidence');
    type(target, 'take Evidence notebook');
    expect(target.querySelector('.play-entry:last-child p:last-child')?.textContent)
      .toBe('You take the evidence notebook.');
    expect(target.querySelector('.play-entry:last-child p:last-child')?.textContent)
      .not.toMatch(/21:23|Duty log|service key 3/i);

    const notebook = target.querySelector<HTMLButtonElement>(
      'button[aria-label="Read Evidence notebook"]',
    );
    const dutyLog = target.querySelector<HTMLButtonElement>(
      'button[aria-label="Read Duty log"]',
    );
    expect(notebook?.type).toBe('button');
    expect(dutyLog?.type).toBe('button');
    const [inventory, evidence] = target.querySelectorAll('.play-sidebar > ul');
    expect(inventory.textContent).toContain('Evidence notebook');
    expect(inventory.textContent).not.toContain('Duty log');
    expect(inventory.textContent)
      .not.toContain('The first page is labelled “Evidence notebook”');
    expect(evidence.textContent).toContain('Duty log');
    expect(evidence.textContent)
      .toContain('The signed station staff schedule records who carried the service kit.');
    expect(evidence.textContent)
      .not.toContain('20:17 — Service key 3 issued to the station producer');

    dutyLog?.click();
    expect(target.querySelector('.play-entry:last-child p:last-child')?.textContent)
      .toContain('20:17 — Service key 3 issued to the station producer for a mast check.');
    expect(target.querySelector('.play-entry:last-child p:last-child')?.textContent)
      .not.toContain('The signed station staff schedule records who carried the service kit.');
    notebook?.click();
    expect(target.querySelector('.play-entry:last-child p:last-child')?.textContent)
      .toBe('The first page is labelled “Evidence notebook”. The remaining pages are blank.');
    expect(target.querySelector('.play-entry:last-child p:last-child')?.textContent)
      .not.toMatch(/21:23|Duty log|service key 3/i);
  });

  it('does not repeat the opening in the first response log', () => {
    const target = render();

    expect(target.querySelector('.play-log')?.textContent).toBe('');
    expect(target.querySelector('.play-description')?.textContent)
      .not.toContain('You are at Receiving room');
  });

  it('keeps a movement response shorter than the current scene narration', () => {
    const target = render();

    type(target, 'go Control room');

    const response = target.querySelector('.play-entry:last-child p:last-child')?.textContent ?? '';
    const scene = target.querySelector('.play-description')?.textContent ?? '';
    expect(response).toContain('control room');
    expect(response).not.toContain('Ways out');
    expect(response).not.toContain('objective');
    expect(scene).not.toContain('Elias Rook is dead by the radio mast');
    expect(scene).toContain('The silent console');
  });

  it('exposes active Conversation choices as labelled keyboard controls', () => {
    const route = findWinningCommands(world());
    const firstTopic = route.findIndex((command) => command.includes(' about '));
    expect(firstTopic).toBeGreaterThan(0);
    const openConversation = route[firstTopic].replace(/\s+about\s.+$/, '');
    const commands = [...route.slice(0, firstTopic), openConversation];
    const target = render({
      commands,
    });
    const topics = [
      ...target.querySelectorAll<HTMLButtonElement>('.play-conversation-topic'),
    ];

    expect(topics.length).toBeGreaterThan(0);
    for (const topic of topics) {
      expect(topic.type).toBe('button');
      expect(topic.textContent?.trim()).not.toBe('');
      expect(topic.getAttribute('aria-label')).toMatch(/^Ask .+ about /);
    }
  }, 20_000);

  it('replays the private story route, shows its ending and undoes the last turn', () => {
    const route = findWinningCommands(world());
    expect(route.length).toBeGreaterThan(0);
    expect(route.at(-1)).toBe('choose Present the complete case');
    const target = render({
      commands: route,
    });

    expect([...target.querySelectorAll('.play-typed')].map(
      (node) => node.textContent,
    )).toEqual(route.map((command) => `> ${command}`));
    expect(target.querySelector<HTMLElement>('.play-ending')?.hidden)
      .toBe(false);
    expect(target.querySelector('.play-authored-ending')?.textContent)
      .toContain('Nia Bell killed Elias');
    expect(target.querySelector('.play-log')?.textContent)
      .toContain('Ending: Elias Rook died');

    type(target, 'undo');
    expect(target.querySelector<HTMLElement>('.play-ending')?.hidden)
      .toBe(true);
  }, 20_000);

  it('offers an accessible control to restore an irreversible choice', () => {
    const onCommand = vi.fn();
    const route = findWinningCommands(world());
    const target = render({
      commands: route,
      onCommand,
    });
    const restore = target.querySelector<HTMLButtonElement>('.play-restore-recovery');

    expect(restore).not.toBeNull();
    expect(restore?.textContent).toBe('Restore latest recovery point');
    expect(target.querySelector('.play-recovery')?.textContent)
      .toContain('Let Nia hear the complete case');
    expect(target.querySelector<HTMLElement>('.play-ending')?.hidden).toBe(false);

    restore?.click();

    expect(target.querySelector<HTMLElement>('.play-ending')?.hidden).toBe(true);
    expect(target.querySelector('.play-log')?.textContent)
      .toContain('> restore');
    expect(onCommand).toHaveBeenCalledWith(
      [...route, 'restore'],
    );
  }, 20_000);

  it('keeps undiscovered character and item names out of the screen and corrections', () => {
    const target = render();

    expect(target.textContent).not.toContain('Nia Bell');
    expect(target.textContent).not.toContain('Recorded voice note');

    type(target, 'take Recorded voice note');
    const response = target.querySelector('#play-response')?.textContent ?? '';
    const correction = target.querySelector('.play-log')?.textContent ?? '';
    expect(response).not.toContain('Recorded voice note');
    expect(correction).not.toContain('Recorded voice note');
    expect(target.querySelector<HTMLInputElement>('#play-command')?.value)
      .toBe('take Recorded voice note');
    expect(target.querySelector('.play-sidebar > p')?.textContent)
      .toBe('Turns taken: 0');
  });

  it('blocks play after the private story reaches the save command limit', () => {
    const append = vi.spyOn(
      HTMLOListElement.prototype,
      'append',
    ).mockImplementation(() => undefined);
    const commands = Array<string>(MAX_SAVE_COMMANDS).fill('');
    const onCommand = vi.fn();
    const target = render({
      commands,
      onCommand,
    });

    for (const command of ['look', 'undo']) {
      type(target, command);
      expect(target.querySelector('#play-response')?.textContent)
        .toContain('save command limit');
      expect(target.querySelector('#play-response')?.classList.contains('visually-hidden'))
        .toBe(false);
      expect(target.querySelector('#play-command')?.getAttribute('aria-invalid'))
        .toBe('true');
      expect(document.activeElement).toBe(
        target.querySelector('#play-command'),
      );
    }

    expect(append).toHaveBeenCalledTimes(MAX_SAVE_COMMANDS);
    expect(onCommand).not.toHaveBeenCalled();
  }, 90_000);

  it('blocks the next command at the private story save file limit', () => {
    const name = '\ud800'.repeat(MAX_SAVE_NAME_LENGTH);
    const fullCommand = '\ud800'.repeat(MAX_COMMAND_LENGTH);
    const commands = Array<string>(900).fill(fullCommand);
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
    expect(size([...commands, 'look']))
      .toBe(MAX_SAVE_FILE_LENGTH);

    const append = vi.spyOn(
      HTMLOListElement.prototype,
      'append',
    ).mockImplementation(() => undefined);
    const onCommand = vi.fn();
    const target = render({ commands, onCommand });

    type(target, 'look');
    expect(onCommand).toHaveBeenCalledOnce();
    const recorded = onCommand.mock.calls[0][0];
    expect(exportSaveFile(createSave(
      name,
      privateCrimeMystery.id,
      recorded,
      new Date(),
    ))).toHaveLength(MAX_SAVE_FILE_LENGTH);
    type(target, 'look');

    expect(onCommand).toHaveBeenCalledOnce();
    expect(append).toHaveBeenCalledTimes(recorded.length);
    expect(target.querySelector('#play-response')?.textContent)
      .toContain('save file limit');
  }, 20_000);
});
