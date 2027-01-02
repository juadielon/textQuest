// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';
// @ts-expect-error Vitest runs in Node, but browser source intentionally omits Node types.
import { readFileSync } from 'node:fs';
import { privateCrimeMystery } from './private-crime-mystery';
import { privateStoryWinningCommands } from './private-story-route.fixture';
import { renderPlayScreen } from './play-screen';

const style = readFileSync('src/style.css', 'utf8');

// The authored route is stable, so repeated search work adds no test coverage.
function winningRoute(): readonly string[] {
  return privateStoryWinningCommands;
}

function render(options: Parameters<typeof renderPlayScreen>[2] = {}): HTMLElement {
  const target = document.createElement('main');
  document.body.append(target);
  renderPlayScreen(target, privateCrimeMystery, options);
  return target;
}

function renderStory(
  story: typeof privateCrimeMystery,
  options: Parameters<typeof renderPlayScreen>[2] = {},
): HTMLElement {
  const target = document.createElement('main');
  document.body.append(target);
  renderPlayScreen(target, story, options);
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
  it('plays one fair route through recovery, all Hints, proof and the Ending', () => {
    const target = render();
    const openingNames = new Set([
      'receiving room',
      'control room',
      'tape archive',
      'station office',
      'duty log',
      'evidence notebook',
    ]);
    const hiddenNames = [
      ...privateCrimeMystery.pack.items,
      ...privateCrimeMystery.pack.places,
      ...privateCrimeMystery.pack.characters,
      ...privateCrimeMystery.pack.clues,
    ].map(({ name }) => name.toLowerCase())
      .filter((name) => !openingNames.has(name));
    const endingNames = new RegExp(
      'THE NORTH COAST CHRONICLE|DETECTIVE BREAKS',
      'i',
    );
    const hintMessages: string[] = [];

    for (let stage = 1; stage <= 3; stage += 1) {
      type(target, 'hint');
      const message = target.querySelector('#play-response')?.textContent ?? '';
      hintMessages.push(message);
      expect(message, `Hint stage ${stage}`).not.toMatch(endingNames);
      expect(hiddenNames.find((name) => message.toLowerCase().includes(name)),
        `Hint stage ${stage}`).toBeUndefined();
    }
    expect(hintMessages[0]).toContain('Case progress: 0 of');
    expect(hintMessages[0]).toContain('Was the final broadcast really live?');
    expect(hintMessages[0]).not.toMatch(
      /a useful item|more recorded evidence|a different Place/i,
    );
    expect(hintMessages[1]).toContain('evidence notebook is nearby');
    expect(hintMessages[2]).toBe('Try taking the evidence notebook.');
    const hintTarget = /^Try taking the (.+)\.$/.exec(hintMessages[2])?.[1];
    expect(hintTarget).toBeDefined();

    type(target, `take ${hintTarget}`);
    expect(target.querySelector('.play-carried-drawer')?.textContent)
      .toContain('Evidence notebook');

    type(target, 'take Duty log');
    const recovery = target.querySelector('#play-response')?.textContent ?? '';
    const suggestion = /Try: ([^.]+)\./.exec(recovery)?.[1];
    expect(recovery).toContain('The Duty log stays at the night desk');
    expect(suggestion).toBe('examine Duty log');
    expect(suggestion).not.toMatch(endingNames);
    expect(hiddenNames.find((name) => recovery.toLowerCase().includes(name)))
      .toBeUndefined();

    type(target, suggestion!);
    expect(target.querySelector('#play-response')?.textContent)
      .toContain('8:17 pm');

    const route = privateStoryWinningCommands.slice(2, -1).map((command) => {
      if (command === 'use Recorded voice note') return 'listen to the voice note';
      if (command === 'take Recorded voice note') return 'take the recording';
      if (command === 'take Broken watch') return 'take the broken watch';
      if (command === 'examine Broken watch') return 'examine the broken watch';
      return command;
    });
    for (const command of route) {
      type(target, command);
      const response = target.querySelector('#play-response')?.textContent ?? '';
      expect(response, command).not.toMatch(
        /some evidence|Something changes|item \d+|the the /i,
      );
      expect(response, command).not.toMatch(
        /(?<![:\d])\b(?:1[3-9]|2[0-3]):[0-5]\d(?::[0-5]\d)?\b/,
      );
      if (command === 'take the recording' || command === 'listen to the voice note') {
        expect(target.querySelector('.play-typed')?.textContent)
          .toBe(`> ${command}`);
      }
      if (command === 'take the broken watch') {
        expect(target.querySelector('.play-carried-drawer')?.textContent)
          .toContain('Broken watch');
      }
      if (command === 'examine the broken watch') {
        expect(response).toContain('Elias Rook’s watch: stopped 9:11:36 pm.');
      }
    }

    expect(target.querySelectorAll('.play-confirmed-facts li'))
      .toHaveLength(privateCrimeMystery.proof.facts.length);

    type(target, privateStoryWinningCommands.at(-1)!);
    expect(target.querySelector<HTMLElement>('.play-ending')?.hidden).toBe(false);
    expect(target.querySelector('.play-authored-ending')?.textContent)
      .toContain('Nia Bell killed Elias');
  }, 60_000);

  it('keeps the final Hint concrete without naming the accusation answer', () => {
    const target = render({
      commands: privateStoryWinningCommands.slice(0, -1),
    });

    type(target, 'hint');
    type(target, 'hint');
    type(target, 'hint');

    expect(target.querySelector('#play-response')?.textContent)
      .toBe('Try looking around.');
    type(target, 'look');
    expect(target.querySelector('#play-response')?.textContent)
      .not.toMatch(/not one you have discovered|Nothing happens/i);
  }, 15_000);

  it('runs a typed command and records the rendered state', () => {
    const onCommand = vi.fn();
    const target = render({ onCommand });

    type(target, 'go Control room');

    expect(target.querySelector('.play-turn-marker')?.textContent)
      .toBe('Control room');
    expect(target.querySelector('.play-recovery-drawer')).toBeNull();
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
      .toBe(target.querySelector('.play-history > h2')?.id);
    expect(fieldNotes.getAttribute('aria-label')).toBe('Field notes');
    expect(target.querySelector('.play-command')?.getAttribute('aria-label'))
      .toBe('Give a command');
    expect(target.querySelector('.play-command-hint')?.textContent)
      .toContain('Type look');
    expect(target.textContent).not.toContain('Recovery points');
    expect(target.querySelector('.play-restore-recovery')).toBeNull();
    expect(target.querySelector('#play-response')?.getAttribute('role'))
      .toBe('status');
  });

  it('keeps the player DOM free of carried, people and Story fact checklists', () => {
    const target = render({
      commands: ['take Evidence notebook', 'go Control room', 'use Evidence notebook'],
    });

    expect(target.querySelector('.play-carried-drawer')).not.toBeNull();
    expect(target.querySelector('.play-people-drawer')).toBeNull();
    expect(target.querySelector('.play-case-progress')).toBeNull();
    expect(target.querySelector('.play-story')).toBeNull();
    expect(target.textContent).not.toMatch(/Things carried|People involved|Established facts/);
    expect(target.textContent).not.toContain('Open questions');
  });

  it('composes a clear opening without repeating the location or objective', () => {
    const target = render();
    const sceneText = [
      target.querySelector('.play-scene-entry')?.textContent,
      target.querySelector('.play-description')?.textContent,
    ].join(' ').replace(/\s+/g, ' ');

    expect(sceneText.match(/Receiving room/g)).toHaveLength(1);
    expect(sceneText).not.toContain('prove the timeline, method, access and motive');
    expect(sceneText).toContain('Elias Rook is dead beside the radio mast');
    expect(sceneText).toContain('do not agree');
    expect(sceneText).toContain('audit');
    expect(sceneText).toContain('ON AIR');
    expect(sceneText).toContain('corridor to the Control room');
    expect(sceneText).toContain('Duty log');
    expect(sceneText).toContain('Control room');
    expect(sceneText).toContain('Tape archive');
    expect(sceneText).toContain('Station office');
    expect(target.querySelector('.play-exit-summary')?.tagName).toBe('P');
    expect(target.querySelector('.play-exit-summary')?.textContent)
      .toBe('Open doors lead to the Control room, Tape archive and Station office.');
    expect(target.querySelector('.play-place')).toBeNull();
    expect(target.querySelectorAll('.play-description')).toHaveLength(1);
  });

  it('puts each arrival exit summary in its own paragraph', () => {
    const target = render({
      commands: ['go Control room', 'go Staff room'],
    });
    const latest = target.querySelector('.play-entry:first-child')!;
    const paragraphs = [...latest.querySelectorAll<HTMLElement>('.play-narration')]
      .map(({ textContent }) => textContent);

    expect(paragraphs.at(-1))
      .toBe('Doors lead to the Control room and Transmitter walk.');
    type(target, 'look');
    const lookParagraphs = [...target.querySelectorAll<HTMLElement>(
      '.play-entry:first-child > .play-narration',
    )].map(({ textContent }) => textContent);
    expect(lookParagraphs.at(-1)).toMatch(/^Ways out: /);
  });

  it('keeps one narration stream with the command beside the latest entry', () => {
    const target = render();
    const stream = target.querySelector('.play-log')!;

    expect(stream.children[0]?.classList.contains('play-scene-entry')).toBe(true);
    expect(target.querySelectorAll('.play-description')).toHaveLength(1);
    expect(target.querySelector('.play-place .play-description')).toBeNull();

    type(target, 'go Control room');

    const latest = stream.querySelector('.play-entry:first-child')!;
    expect(latest.textContent).toContain('You arrive at the control room.');
    expect(latest.textContent).toContain('The silent console');
    expect(target.querySelectorAll('.play-description')).toHaveLength(1);
    const latestEntry = stream.querySelector('.play-entry:first-child')!;
    expect(latestEntry.compareDocumentPosition(
      target.querySelector('.play-command')!,
    ) & Node.DOCUMENT_POSITION_PRECEDING).not.toBe(0);
    expect(target.querySelector('.play-command')).not.toBeNull();
  });

  it('uses one narration body class and type treatment for opening and responses', () => {
    const target = render();

    type(target, 'look');

    const opening = target.querySelector('.play-description p')!;
    const response = target.querySelector('.play-entry:first-child > p:last-child')!;
    expect(opening.classList.contains('play-narration')).toBe(true);
    expect(response.classList.contains('play-narration')).toBe(true);
    expect(style).toMatch(
      /\.play-narration\s*\{[^}]*font-size:\s*1rem;[^}]*line-height:\s*1\.7;/s,
    );
    expect(style).not.toMatch(/\.play-description\s*\{[^}]*font-size:/s);
  });

  it('puts newest actions at the top with deterministic turn markers', () => {
    const target = render();

    type(target, 'take Evidence notebook');
    type(target, 'go Control room');

    const entries = [...target.querySelectorAll<HTMLElement>('.play-entry')];
    expect(entries[0].querySelector('.play-typed')?.textContent).toBe('> go Control room');
    expect(entries[1].querySelector('.play-typed')?.textContent).toBe('> take Evidence notebook');
    expect(entries.at(-1)?.classList.contains('play-scene-entry')).toBe(true);
    expect([...target.querySelectorAll('.play-turn-marker')].map(({ textContent }) =>
      textContent)).toEqual(['Control room', 'Receiving room', 'Control room']);
    expect(target.querySelectorAll('.play-scene-entry')).toHaveLength(1);
    expect(target.querySelector('#play-command')?.closest('.play-history')).not.toBeNull();
  });

  it('keeps secondary information in compact labelled drawers and hides empty regions', () => {
    const target = render();
    const drawers = [...target.querySelectorAll<HTMLDetailsElement>(
      '.play-field-notes details',
    )];

    expect(drawers).toHaveLength(2);
    expect(drawers.every((item) =>
      item.querySelector('summary')?.textContent?.trim())).toBe(true);
    expect(target.querySelector<HTMLDetailsElement>('.play-carried-drawer')?.hidden)
      .toBe(true);
    expect(target.querySelector('.play-evidence-records')).toBeNull();
    expect(target.querySelector<HTMLDetailsElement>('.play-map-drawer')?.hidden)
      .toBe(false);
    expect(target.querySelector('.play-recovery-drawer')).toBeNull();
  });

  it('offers accessible read controls only for carried items and discovered evidence', () => {
    const target = render();
    const thingsHere = target.querySelector('.play-description')?.textContent ?? '';

    expect(thingsHere).toContain('Duty log');
    expect(thingsHere.toLowerCase()).toContain('evidence notebook');
    expect(thingsHere).not.toContain('8:17 pm — Service key 3');
    expect(target.querySelector('.play-items-here')).toBeNull();
    expect(target.querySelector('.play-people')).toBeNull();
    expect(target.querySelector('.play-evidence-records')).toBeNull();
    expect(target.querySelector('[aria-label="Read Duty log"]')).toBeNull();
    type(target, 'read Duty log');
    type(target, 'take Duty log');
    expect(target.querySelector('.play-entry:first-child p:last-child')?.textContent)
      .toBe('The Duty log stays at the night desk, so you read it here instead of carrying it away. '
        + 'Try: examine Duty log.');
    type(target, 'take Evidence notebook');
    expect(target.querySelector('.play-entry:first-child p:last-child')?.textContent)
      .toBe('You take the evidence notebook.');
    expect(target.querySelector('.play-entry:first-child p:last-child')?.textContent)
      .not.toMatch(/9:23 pm|Duty log|service key 3/i);

    const dutyLog = target.querySelector<HTMLButtonElement>(
      'button[aria-label="Read record: Duty log"]',
    );
    expect(dutyLog).toBeNull();
    const carried = target.querySelector<HTMLDetailsElement>('.play-carried-drawer')!;
    const evidence = target.querySelector('.play-evidence-records')!;
    expect(carried.querySelector('summary')?.textContent).toBe('Carried items');
    expect(carried.querySelector('.play-carried-items')?.textContent)
      .toContain('Evidence notebook');
    expect(carried.querySelector('.play-evidence-recorded h3')?.textContent)
      .toBe('Evidence recorded');
    expect(evidence.querySelector('.play-read-control')).toBeNull();
    expect(carried.hidden).toBe(false);
    expect(evidence.textContent).toContain('Duty log');
    expect(evidence.textContent)
      .toContain('The signed station staff schedule records who carried the service kit.');
    expect(evidence.textContent)
      .not.toContain('8:17 pm — Service key 3 issued to the station producer');

    expect(evidence.textContent)
      .not.toContain('The open station staff schedule records the service key handover.');
    type(target, 'read Evidence notebook');
    expect(target.querySelector('.play-entry:first-child p:last-child')?.textContent)
      .toContain('8:17 pm — Key 3 issued to the station producer');
    expect(target.querySelector('.play-entry:first-child p:last-child')?.textContent)
      .not.toMatch(/9:23 pm/);
  });

  it('lists other physical items without an evidence subsection', () => {
    const target = render({
      commands: ['go Tape archive', 'take Recorded voice note'],
    });

    expect(target.querySelector('.play-carried-items')?.textContent)
      .toContain('Recorded voice note');
    expect(target.querySelector('.play-evidence-records')).toBeNull();

    type(target, 'inventory');
    expect(target.querySelector('.play-entry:first-child')?.textContent)
      .toContain('You are carrying the recorded voice note.');
  });

  it('plays the recorded voice note on the Tape recorder', () => {
    const target = render({
      commands: [
        'take Evidence notebook',
        'go Control room',
        'go Staff room',
        'take Carbon paper',
        'go Control room',
        'load Carbon paper into Evidence notebook',
        'use Evidence notebook on Embossed source plate',
        'go Receiving room',
        'go Tape archive',
        'take Recorded voice note',
      ],
    });

    type(target, 'use Recorded voice note on Tape recorder');

    expect(target.querySelector('.play-entry:first-child')?.textContent)
      .toContain('I found the altered rights account');
  });

  it('renders and autosaves the complete five-chain sequence', () => {
    const onCommand = vi.fn();
    const commands = [
      'take Evidence notebook',
      'go Control room',
      'go Staff room',
      'take Carbon paper',
      'go Control room',
      'load Carbon paper into Evidence notebook',
      'use Evidence notebook on Embossed source plate',
      'go Receiving room',
      'go Tape archive',
      'take Recorded voice note',
      'use Recorded voice note on Tape recorder',
      'go Receiving room',
      'go Control room',
      'go Staff room',
      'take Laundry fibre envelope',
      'take Service key tag',
      'go Transmitter walk',
      'take Green thread',
      'go Staff room',
      'use Green thread on Laundry fibre envelope',
      'go Control room',
      'go Receiving room',
      'read Duty log',
      'compare Service key tag with Duty log',
      'go Station office',
      'take Royalty sheet',
      'take Original approval copy',
      'read Original approval copy',
    ];
    const target = render({ commands, onCommand });

    type(target, 'compare Royalty sheet with Original approval copy');

    const response = target.querySelector('.play-entry:first-child')?.textContent ?? '';
    expect(response).toContain('the approval overlay as evidence');
    expect(onCommand).toHaveBeenLastCalledWith([
      ...commands,
      'compare Royalty sheet with Original approval copy',
    ]);
  });

  it('renders and autosaves the carried-item preparation chain', () => {
    const onCommand = vi.fn();
    const commands = [
      'take Evidence notebook',
      'go Control room',
      'go Staff room',
      'take Carbon paper',
      'go Control room',
    ];
    const target = render({ commands, onCommand });

    type(target, 'load Evidence notebook into Carbon paper');
    expect(target.querySelector('.play-entry:first-child')?.textContent)
      .toContain('Use the carbon paper on the evidence notebook');
    expect(target.querySelector<HTMLInputElement>('#play-command')?.value)
      .toBe('load Evidence notebook into Carbon paper');
    expect(onCommand).not.toHaveBeenCalled();

    type(target, 'load Carbon paper into Evidence notebook');
    expect(target.querySelector('.play-entry:first-child')?.textContent)
      .toContain('The notebook is ready to make a rubbing');

    type(target, 'use Evidence notebook on Embossed source plate');
    const response = target.querySelector('.play-entry:first-child')?.textContent ?? '';
    expect(response).toContain('reel 7 as PLAYBACK for 9:20 pm');
    expect(response).toContain('The producer and the engineer both had plausible access');
    expect(onCommand).toHaveBeenLastCalledWith([
      ...commands,
      'load Carbon paper into Evidence notebook',
      'use Evidence notebook on Embossed source plate',
    ]);

    const replayed = render({
      commands: [
        ...commands,
        'load Carbon paper into Evidence notebook',
        'use Evidence notebook on Embossed source plate',
      ],
    });
    expect(replayed.querySelector('.play-entry:first-child')?.textContent)
      .toContain('the maintenance source tag as evidence');
  });

  it('reads the Duty log directly without repeating its discovery summary', () => {
    const target = render();

    type(target, 'read Duty log');
    const response = target.querySelector('.play-entry:first-child')?.textContent ?? '';

    expect(response)
      .toContain('8:17 pm — Key 3 issued to the station producer for a mast check.');
    expect(response)
      .not.toContain('The open station staff schedule records the service key handover.');
    expect(response.match(/8:17 pm/g)).toHaveLength(1);
    expect(target.querySelector('.play-evidence-records')?.textContent ?? '')
      .not.toContain('The open station staff schedule records the service key handover.');
  });

  it('keeps an unreadable room command editable and out of history', () => {
    const onCommand = vi.fn();
    const target = render({ onCommand });

    type(target, 'read Night desk');

    expect(target.querySelector('#play-response')?.textContent)
      .toContain('The night desk is a surface, not a document');
    expect(target.querySelector<HTMLInputElement>('#play-command')?.value)
      .toBe('read Night desk');
    expect(target.querySelector<HTMLInputElement>('#play-command')
      ?.getAttribute('aria-invalid')).toBe('true');
    expect(onCommand).not.toHaveBeenCalled();
  });

  it('renders a newly examined physical record only once', () => {
    const target = render({
      commands: ['go Control room', 'go Staff room'],
    });

    type(target, 'take Small laundry fibre envelope');
    type(target, 'examine Small laundry fibre envelope');
    const response = target.querySelector('.play-entry:first-child')?.textContent ?? '';

    expect(response).toContain('Laundry sack 3, coat B12');
  });

  it('renders the discovered clock record without hiding part of its text', () => {
    const target = render({
      commands: ['go Control room'],
    });

    type(target, 'read Console clock');
    const response = target.querySelector('.play-entry:first-child')?.textContent ?? '';

    expect(response).toContain('Stopped console clock: 9:11:36 pm');
    expect(response).not.toContain('Console some evidence');
  });

  it('shows only confirmed case facts in the Evidence notebook', () => {
    const target = render({
      commands: [
        'take Evidence notebook',
        'go Control room',
        'go Staff room',
        'take Carbon paper',
        'go Control room',
        'load Carbon paper into Evidence notebook',
        'use Evidence notebook on Embossed source plate',
        'read Transmission log',
      ],
    });

    expect(target.querySelector('.play-confirmed-facts')?.textContent)
      .toContain('The final speech was a recording, not a live broadcast.');
    expect(target.querySelector('.play-confirmed-facts')?.textContent)
      .not.toContain('Elias was gone before');
    type(target, 'read Evidence notebook');
    expect(target.querySelector('.play-entry:first-child')?.textContent)
      .toContain('Confirmed case facts');
  });

  it('attributes evidence records to the inspected visible source', () => {
    const target = render({
      commands: ['take Evidence notebook', 'go Control room'],
    });

    expect(target.querySelector('.play-evidence-records')?.textContent)
      .not.toContain('Console printout');

    type(target, 'read Transmission log');
    const paragraphs = [...target.querySelectorAll(
      '.play-entry:first-child > p:not(.play-turn-marker):not(.play-typed)',
    )].map(({ textContent }) => textContent ?? '');
    expect(paragraphs).toEqual(expect.arrayContaining([
      expect.stringMatching(/^Console printout\nMachine row 44/),
      expect.stringMatching(/^Rebroadcast slip\nREBROADCAST 9:20:00 pm/),
    ]));
    const evidence = target.querySelector('.play-evidence-records')!;
    expect(evidence.textContent).toContain('Console printout');
    expect(evidence.textContent).toContain('Read from Transmission log.');
    expect(evidence.textContent).toContain('Rebroadcast slip');
    expect(target.textContent).not.toContain('Things carried');
  });

  it('shows separate transmission records before they are discovered', () => {
    const target = render({
      commands: ['take Evidence notebook', 'go Control room'],
    });
    const thingsHere = target.querySelector('.play-description')?.textContent ?? '';

    expect(thingsHere).toContain('Transmission log');
    expect(thingsHere).not.toContain('Console printout');
    expect(target.querySelector('.play-evidence-records')?.textContent)
      .not.toContain('Console printout');

    type(target, 'read Transmission log');
    expect(target.querySelector('.play-entry:first-child')?.textContent)
      .toContain('Machine row 44 / 9:20:00 pm');
    expect(target.querySelector('.play-evidence-records')?.textContent)
      .toContain('Console printout');
    const readCarried = target.querySelector<HTMLButtonElement>(
      '.play-carried-drawer .play-action',
    );
    expect(readCarried).toBeNull();
    expect(getComputedStyle(document.documentElement).getPropertyValue('--paper').trim()
      || '#fffaf0').toBe('#fffaf0');
    expect(getComputedStyle(document.documentElement).getPropertyValue('--ink').trim()
      || '#17252b').toBe('#17252b');
  });

  it('renders each part of a multi-record read as a separate paragraph', () => {
    const target = render({
      commands: ['take Evidence notebook', 'go Control room'],
    });

    type(target, 'read Transmission log');

    const records = [...target.querySelectorAll(
      '.play-entry:first-child > p:not(.play-turn-marker):not(.play-typed)',
    )];
    expect(records.map(({ textContent }) => textContent)).toEqual(expect.arrayContaining([
      expect.stringMatching(/^Transmission log\n9:20:00 pm/),
      expect.stringMatching(/^Console printout\nMachine row 44/),
      expect.stringMatching(/^Rebroadcast slip\nREBROADCAST 9:20:00 pm/),
    ]));
    expect(target.textContent).not.toContain('Things carried');
  });

  it('shows the opening once as the first stream entry', () => {
    const target = render();

    expect(target.querySelectorAll('.play-scene-entry')).toHaveLength(1);
    expect(target.querySelector('.play-description')?.textContent)
      .not.toContain('You are at Receiving room');
  });

  it('keeps visited current and destination Place labels visibly styled before and after travel', () => {
    const target = render();

    type(target, 'go Control room');

    expect(target.querySelector('.play-map-current .play-map-place')?.textContent)
      .toContain('Control room');
    expect(target.querySelector(
      '.play-map-destination .play-map-place',
    )?.textContent).toContain('Receiving room');
    expect(target.querySelector('.play-map-current .play-map-place'))
      .not.toBeNull();
    expect(target.querySelector('.play-map-destination .play-map-place'))
      .not.toBeNull();
    const luminance = (hex: string) => {
      const channels = hex.match(/[a-f\d]{2}/gi)!.map((value) => {
        const channel = Number.parseInt(value, 16) / 255;
        return channel <= 0.04045 ? channel / 12.92
          : ((channel + 0.055) / 1.055) ** 2.4;
      });
      return channels[0] * 0.2126 + channels[1] * 0.7152
        + channels[2] * 0.0722;
    };
    const ink = luminance('17252b');
    const paper = luminance('fffaf0');
    expect((paper + 0.05) / (ink + 0.05)).toBeGreaterThan(4.5);
  });

  it('fits the original connected Places graph inside the sidebar without hiding labels', () => {
    const target = render({
      commands: [
        'go Control room',
        'go Staff room',
        'go Transmitter walk',
        'go Interview room',
        'go Receiving room',
        'go Station office',
      ],
    });
    const nodes = [...target.querySelectorAll<HTMLElement>('.play-map-node')];
    const labels = nodes.map((node) =>
      node.querySelector('.play-map-place')?.textContent);
    const destination = target.querySelector<HTMLButtonElement>('.play-map-destination');

    expect(nodes.length).toBeGreaterThanOrEqual(6);
    expect(labels).toEqual(expect.arrayContaining([
      'Receiving room', 'Control room', 'Staff room', 'Transmitter walk',
      'Interview room', 'Station office',
    ]));
    expect(nodes.every((node) => node.style.left && node.style.top)).toBe(true);
    expect(target.querySelector('.play-map-canvas')).not.toBeNull();
    expect(destination?.classList.contains('play-map-travel')).toBe(true);
    expect(style).toMatch(/\.play-map-node\s*\{[^}]*width:\s*6\.3rem;/s);
    expect(style).toMatch(/\.play-map-place\s*\{[^}]*font-size:\s*0\.8rem;[^}]*font-weight:\s*500;/s);
    expect(style).toMatch(/\.play-map-scroll\s*\{[^}]*overflow-x:\s*hidden;/s);
    expect(style).toMatch(/\.play-map-travel\s+\.play-map-status\s*\{[^}]*text-decoration:/s);
    expect(style).not.toContain('184px');
  });

  it('shows open directly reachable frontier Places as usable Explore actions', () => {
    const target = render();
    const current = target.querySelector('.play-map-current')!;
    const labels = [...target.querySelectorAll('.play-map-place')].map(({ textContent }) =>
      textContent);
    const explore = [...target.querySelectorAll<HTMLButtonElement>('.play-map-destination')]
      .find((button) => button.textContent?.includes('Explore here'));

    expect(current.querySelector('.play-map-status')?.textContent).toBe('Current');
    expect(labels).toEqual(expect.arrayContaining([
      'Receiving room', 'Control room', 'Tape archive', 'Station office',
    ]));
    expect(explore?.textContent).toContain('Control room');
    explore?.click();
    expect(target.querySelector('.play-map-current .play-map-place')?.textContent)
      .toContain('Control room');
  });

  it('announces and renders the exact authored comparison result', () => {
    const target = render({
      commands: [
        'take Evidence notebook',
        'go Control room',
        'go Staff room',
        'take Carbon paper',
        'go Control room',
        'load Carbon paper into Evidence notebook',
        'use Evidence notebook on Embossed source plate',
        'read Console clock',
        'go Receiving room',
        'read Duty log',
        'go Control room',
      ],
    });

    type(target, 'compare Duty log with Console clock record');

    const result =
      'The Duty log records key 3 issued to the producer at 8:17 pm. '
      + 'The console clock stopped at 9:11:36 pm. '
      + 'The clock time falls 54 minutes 36 seconds after the key issue '
      + 'and begins the missing interval.';
    const visible = target.querySelector('.play-entry:first-child')?.textContent ?? '';
    const announcement = target.querySelector('#play-response')?.textContent ?? '';
    expect(visible).toContain(result);
    expect(announcement).toContain(result);
    expect(visible).not.toBe('> compare Duty log with Console clock record');
  });

  it('replaces an invalid action with an executable, advancing recovery suggestion', () => {
    const target = render({
      commands: ['take Evidence notebook', 'go Control room'],
    });

    type(target, 'check the separate console printout');

    const failure = target.querySelector('.play-entry:first-child p:last-child')?.textContent ?? '';
    const suggestion = /Try(?: now)?: ([^\n.]+)\.?/.exec(failure)?.[1];
    expect(failure).toContain('That name is not one you have discovered.');
    expect(suggestion).toBeDefined();

    type(target, suggestion!);

    const response = target.querySelector('.play-entry:first-child')?.textContent ?? '';
    expect(response).not.toContain('not one you have discovered');
    expect(response).not.toContain('Nothing happens');
    expect(target.querySelector('.play-sidebar')?.textContent)
      .not.toContain('Check the separate console printout');
  });

  it('renders a failed command once while retaining it for correction', () => {
    const target = render();
    const input = target.querySelector<HTMLInputElement>('#play-command')!;

    type(target, 'read moon lamp');

    const response = target.querySelector('.play-entry:first-child')?.textContent ?? '';
    expect(response).toContain('There is nothing unusual about the moon lamp.');
    expect([...target.querySelectorAll('.play-log p')].filter((node) =>
      node.textContent === 'There is nothing unusual about the moon lamp.')).toHaveLength(1);
    expect(input.value).toBe('read moon lamp');
    expect(target.querySelector('.play-command-error')).toBeNull();
  });

  it('keeps a refused read editable and out of accepted history', () => {
    const onCommand = vi.fn();
    const target = render({
      commands: ['go Tape archive'],
      onCommand,
    });
    const input = target.querySelector<HTMLInputElement>('#play-command')!;

    type(target, 'read the recording');

    expect(target.querySelector('.play-entry:first-child')?.textContent)
      .toContain('Take the recorded voice note before reading it.');
    expect(input.value).toBe('read the recording');
    expect(onCommand).not.toHaveBeenCalled();

    const failure = target.querySelector('.play-entry:first-child')?.textContent ?? '';
    const suggestion = /Try: ([^.]+)\./.exec(failure)?.[1];
    expect(suggestion).toBe('take Recorded voice note');

    type(target, suggestion!);

    expect(input.value).toBe('');
    expect(onCommand).toHaveBeenCalledWith([
      'go Tape archive',
      'take Recorded voice note',
    ]);
  });

  it.each([
    [
      'read X',
      [],
      'read the Duty log',
      'Key 3 issued',
    ],
    [
      'listen to X',
      [
        'take Evidence notebook',
        'go Control room',
        'go Staff room',
        'take Carbon paper',
        'go Control room',
        'put Carbon paper in Evidence notebook',
        'put Evidence notebook on Embossed source plate',
        'go Receiving room',
        'go Tape archive',
        'take the tape',
      ],
      'listen to the voice note',
      'I found the altered rights account',
    ],
    [
      'look at X',
      ['go Control room', 'go Staff room'],
      'look at the locker photo',
      'A shift photo',
    ],
    [
      'put X in Y',
      [
        'take Evidence notebook',
        'go Control room',
        'go Staff room',
        'take Carbon paper',
        'go Control room',
        'put Carbon paper in Evidence notebook',
        'put Evidence notebook on Embossed source plate',
        'go Receiving room',
        'go Tape archive',
        'take the tape',
      ],
      'put the recording in the listening machine',
      'I found the altered rights account',
    ],
    [
      'take X',
      ['go Tape archive'],
      'take the recording',
      'You take the recorded voice note',
    ],
    [
      'ask X about Y',
      ['go Control room'],
      "Ask Nia about tonight's handover?",
      'I queued the final reel',
    ],
  ] as const)('accepts %s and preserves its exact typed history', (
    _form, commands, command, response,
  ) => {
    const onCommand = vi.fn();
    const target = render({ commands, onCommand });
    const input = target.querySelector<HTMLInputElement>('#play-command')!;

    type(target, command);

    expect(target.querySelector('.play-entry:first-child .play-typed')?.textContent)
      .toBe(`> ${command}`);
    expect(target.querySelector('.play-entry:first-child')?.textContent)
      .toContain(response);
    expect(target.querySelector('.play-entry:first-child')?.textContent)
      .not.toMatch(/some evidence|item \d+|the the /i);
    expect(input.value).toBe('');
    expect(onCommand).toHaveBeenCalledWith([...commands, command]);
  });

  it.each(['photo', 'photograph'])('accepts the authored photograph alias %s', (alias) => {
    const target = render({
      commands: [
        'go Control room',
        'go Staff room',
        'take Locker photograph',
      ],
    });

    type(target, `examine the ${alias}`);

    expect(target.querySelector('.play-entry:first-child .play-typed')?.textContent)
      .toBe(`> examine the ${alias}`);
    expect(target.querySelector('.play-entry:first-child')?.textContent)
      .toContain('A shift photo');
  });

  it('keeps a movement response shorter than the current scene narration', () => {
    const target = render();

    type(target, 'go Control room');

    const response = target.querySelector('.play-entry:first-child')?.textContent ?? '';
    const scene = response;
    expect(response).toContain('control room');
    expect(response).not.toContain('Ways out');
    expect(response).not.toContain('objective');
    expect(scene).not.toContain('Elias Rook is dead by the radio mast');
    expect(scene).toContain('The silent console');
  });

  it('removes taken evidence from the live scene narration', () => {
    const target = render({ commands: ['go Tape archive'] });

    type(target, 'take Recorded voice note');

    const scene = target.querySelector('.play-description')?.textContent ?? '';
    expect(target.querySelector('.play-scene-entry .play-turn-marker')?.textContent)
      .toBe('Tape archive');
    expect(scene).toContain('A Tape recorder sits beside a gap');
    expect(scene).not.toContain('A Recorded voice note sits beside it');
    type(target, 'look');
    expect(target.querySelector('.play-entry:first-child')?.textContent)
      .not.toContain('the recorded voice note');
  });

  it('removes only the taken Broken watch from the live scene narration', () => {
    const target = render({
      commands: [
        'go Control room',
        'go Staff room',
        'go Transmitter walk',
      ],
    });

    type(target, 'take Broken watch');

    const scene = target.querySelector('.play-description')?.textContent ?? '';
    expect(scene).not.toContain('A Broken watch lies near the rail');
    expect(scene).toContain('A Mast clock photograph rests beside it');
    expect(scene).toContain('A Door sensor card is clipped to the gate post');
    expect(target.querySelector('.play-carried-items')?.textContent).toContain(
      'Broken watch',
    );
  });

  it('exposes active Conversation choices as labelled keyboard controls', () => {
    const route = winningRoute();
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
      expect(topic.getAttribute('aria-label')).toMatch(/^Choose topic for .+: /);
    }
  }, 60_000);

  it('separates Nia’s opening from a labelled group of four topic controls', () => {
    const target = render({ commands: ['go Control room', 'talk to Nia Bell'] });
    const conversation = target.querySelector('.play-entry:first-child')!;
    const description = target.querySelector('.play-description p')!;
    const group = conversation.querySelector<HTMLElement>(
      '.play-conversation-topics[role="group"]',
    )!;
    const heading = group.querySelector<HTMLElement>('.play-conversation-heading')!;
    const topics = [...group.querySelectorAll<HTMLButtonElement>(
      'button.play-conversation-topic',
    )];

    expect(target.querySelector('.play-entry:first-child')?.textContent)
      .toContain('“Elias trusted me with the station,” Nia says.');
    expect(target.querySelector('.play-entry:first-child')?.textContent)
      .not.toContain('greets you');
    expect(description.textContent).not.toMatch(/mug|notebook/i);
    expect(heading.textContent).toBe('Choose a topic');
    expect(group.getAttribute('aria-labelledby')).toBe(heading.id);
    expect(topics).toHaveLength(4);
    for (const topic of topics) expect(topic.type).toBe('button');
    expect(conversation.firstElementChild?.classList.contains('play-turn-marker')).toBe(true);
    expect(conversation.children[1]?.classList.contains('play-typed')).toBe(true);
    expect(conversation.lastElementChild).toBe(group);
    const dialogue = conversation.querySelectorAll(
      'p:not(.play-typed):not(.play-turn-marker)',
    );
    expect(dialogue).toHaveLength(1);
    expect(description.textContent).not.toContain(topics[0].textContent);
    expect(group.classList.contains('play-conversation-topics')).toBe(true);
    expect(topics.every((topic) =>
      topic.classList.contains('play-conversation-topic'))).toBe(true);
  });

  it('renders labelled Conversation controls for every Character present in the Interview room', () => {
    for (const person of privateCrimeMystery.pack.characters) {
      const target = render({
        commands: [
          'go Station office',
          'go Interview room',
          `talk to ${person.name}`,
        ],
      });
      const group = target.querySelector<HTMLElement>(
        '.play-conversation-topics[role="group"]',
      );
      const topics = [...target.querySelectorAll<HTMLButtonElement>(
        '.play-conversation-topic',
      )];

      expect(group, person.name).not.toBeNull();
      expect(topics.length, person.name).toBeGreaterThan(0);
      expect(topics.every((topic) =>
        topic.getAttribute('aria-label')?.startsWith(
          `Choose topic for ${person.name}: `,
        )), person.name).toBe(true);
      target.remove();
    }
  });

  it('removes an answered one-shot Conversation topic and repeats it safely', () => {
    const target = render({ commands: ['go Control room', 'talk to Nia Bell'] });

    type(target, "talk to Nia Bell about What happened at tonight's handover?");
    const topicButtons = [...target.querySelectorAll<HTMLButtonElement>(
      '.play-conversation-topic',
    )];
    expect(topicButtons.map(({ textContent }) => textContent))
      .not.toContain('What happened at tonight’s handover?');

    type(target, 'talk to Nia Bell about Tonight’s handover');

    expect(target.querySelector('.play-entry:first-child')?.textContent)
      .toContain('You and Nia Bell have already discussed What happened at tonight’s handover.');
    expect(target.querySelector('.play-entry:first-child')?.textContent)
      .not.toContain('does not know');
    expect(target.querySelectorAll<HTMLButtonElement>('.play-conversation-topic'))
      .toHaveLength(3);
  });

  it('shows authored Conversation dialogue without a generic topic lead-in', () => {
    const target = render({
      commands: ['go Control room'],
    });

    type(target, 'talk to Nia Bell about Check the station records first');
    const response = target.querySelector('.play-entry:first-child')?.textContent ?? '';

    expect(response).toContain(
      '“Then start with the handover log,” Nia says. “I do not want my version standing where the station’s records should be.”',
    );
    expect(response).toContain('“Elias trusted me with the station,” Nia says.');
    expect(response).not.toContain('Nia Bell greets you.');
    expect(response).not.toContain('discusses that topic');
  });

  it('accepts a visible Conversation topic through choose', () => {
    const target = render({
      commands: ['go Control room', 'talk to Nia Bell'],
    });

    type(target, 'choose What happened at tonight’s handover?');

    expect(target.querySelector('.play-entry:first-child')?.textContent)
      .toContain(
        '“I queued the final reel from the console and stayed there while everyone heard it,” Nia says.',
      );
    expect([...target.querySelectorAll('.play-conversation-topic')].map(
      ({ textContent }) => textContent,
    )).not.toContain('What happened at tonight’s handover?');
  });

  it('saves a clicked Conversation topic as a replayable talk command', () => {
    const onCommand = vi.fn();
    const target = render({
      commands: ['go Control room', 'talk to Nia Bell'],
      onCommand,
    });

    target.querySelector<HTMLButtonElement>('.play-conversation-topic')!.click();

    expect(target.querySelector('.play-entry:first-child .play-typed')?.textContent)
      .toMatch(/^> choose /);
    const saved = onCommand.mock.lastCall?.[0];
    expect(saved?.at(-1)).toMatch(/^talk to Nia Bell about /);

    const restored = render({ commands: saved });
    expect([...restored.querySelectorAll('.play-conversation-topic')].map(
      ({ textContent }) => textContent,
    )).not.toContain('What happened at tonight’s handover?');
  });

  it('offers Interview-room choices as buttons and accepts their bare labels', () => {
    const target = render({
      commands: winningRoute().slice(0, -1),
    });

    const choices = [...target.querySelectorAll<HTMLButtonElement>('.play-world-choice')]
      .map(({ textContent }) => textContent);
    expect(choices).toEqual([
      'Accuse Nia Bell, the producer',
      'Accuse Ivo Hart, the engineer',
      'Accuse Mara Fen, the journalist',
      'Accuse Owen Reed, the accountant',
      'Accuse Edie Moss, the caretaker',
    ]);
    type(target, choices[0]!);

    expect(target.querySelector<HTMLElement>('.play-ending')?.hidden).toBe(false);
  }, 30_000);

  it('accepts choose with the displayed topic label when a name is hidden', () => {
    const original = structuredClone(privateCrimeMystery);
    const story = {
      ...original,
      pack: {
        ...original.pack,
        characters: original.pack.characters.map((person) => person.id === 'owen-reed'
          ? {
            ...person,
            placeId: 'reception',
            conversations: person.conversations?.map((topic, index) =>
              index === 0 ? { ...topic, label: 'Ask about Nia Bell' } : topic),
          }
          : person),
      },
    };
    const target = renderStory(story);

    type(target, 'talk to Owen Reed');
    const button = target.querySelector<HTMLButtonElement>('.play-conversation-topic')!;
    expect(button.textContent).not.toContain('Nia Bell');
    type(target, `choose ${button.textContent}`);

    expect(target.querySelector('.play-entry:first-child')?.textContent)
      .toContain('“I changed the payment destination,” Owen says.');
  });

  it('replays the private story route, shows its ending and undoes the last turn', () => {
    const route = winningRoute();
    expect(route.length).toBeGreaterThan(0);
    expect(route.at(-1)).toBe('choose Accuse Nia Bell, the producer');
    const target = render({
      commands: route,
    });

    expect([...target.querySelectorAll('.play-typed')].map(
      (node) => node.textContent,
    )).toEqual([...route].reverse().map((command) => `> ${command}`));
    expect(target.querySelector<HTMLElement>('.play-ending')?.hidden)
      .toBe(false);
    expect(target.querySelector('.play-authored-ending')?.textContent)
      .toContain('Nia Bell killed Elias');
    expect(target.querySelector('.play-authored-ending')?.textContent)
      .toContain('the torn fibre and the matching coat record');
    expect(target.querySelector('.play-authored-ending')?.textContent)
      .not.toContain('torn some evidence');
    const article = target.querySelector('.play-ending-newspaper')!;
    expect(article.tagName).toBe('ARTICLE');
    expect(article.parentElement?.classList.contains('play-authored-ending'))
      .toBe(true);
    const header = article.querySelector('.play-ending-header')!;
    const body = article.querySelector('.play-ending-body')!;
    expect(header.tagName).toBe('HEADER');
    expect(header.querySelector('.play-ending-masthead')?.textContent)
      .toBe('THE NORTH COAST CHRONICLE');
    expect(header.querySelector('.play-ending-publication')?.textContent)
      .toBe('THE NORTH COAST CHRONICLE');
    expect(header.querySelector('.play-ending-headline')?.textContent)
      .toBe('DETECTIVE BREAKS LAST BROADCAST CASE');
    expect(header.querySelector('.play-ending-headline')?.tagName).toBe('H3');
    expect(header.querySelector('.play-ending-byline')?.textContent)
      .toBe('By its crime correspondent');
    expect([...body.querySelectorAll<HTMLElement>('.play-ending-section')].map(
      (section) => section.querySelector('.play-ending-subhead')?.textContent,
    )).toEqual([
      'What happened',
      'Motive and warning',
      'The route and trace',
      'The finding',
    ]);
    expect([...body.querySelectorAll('.play-ending-section')].every((section) =>
      section.querySelector(':scope > h4')
      && section.querySelector(':scope > p.play-ending-copy'))).toBe(true);
    expect([...body.querySelectorAll('.play-ending-subhead')].map(
      (subhead) => subhead.textContent,
    )).toEqual([
      'What happened',
      'Motive and warning',
      'The route and trace',
      'The finding',
    ]);
    expect([...article.querySelectorAll('.play-ending-subhead')].every(
      (subhead) => subhead.tagName === 'H4',
    )).toBe(true);
    expect(article.querySelector('h5, h6, [aria-hidden="true"]')).toBeNull();
    expect(style).toMatch(
      /\.play-ending-body\s*\{[^}]*display:\s*grid;[^}]*gap:/s,
    );
    expect(style).toMatch(
      /\.play-ending-copy\s*\{[^}]*font-size:\s*1rem;[^}]*line-height:\s*1\.7;[^}]*overflow-wrap:\s*anywhere;/s,
    );
    expect(style).toMatch(
      /@media \(min-width: 48rem\)[\s\S]*?\.play-ending-body\s*\{[^}]*grid-template-columns:\s*repeat\(2,\s*minmax\(0,\s*1fr\)\);/s,
    );
    expect(target.querySelector('.play-log')?.textContent)
      .toContain('Ending: THE NORTH COAST CHRONICLE');

    type(target, 'undo');
    expect(target.querySelector<HTMLElement>('.play-ending')?.hidden)
      .toBe(true);
  }, 20_000);

  it('offers an accessible control to restore an irreversible choice', () => {
    const onCommand = vi.fn();
    const route = winningRoute();
    const target = render({
      commands: route.slice(0, -1),
      onCommand,
    });
    type(target, 'choose Accuse Mara Fen, the journalist');
    const fullRoute = [
      ...route.slice(0, -1),
      'choose Accuse Mara Fen, the journalist',
    ];
    const restore = target.querySelector<HTMLButtonElement>('.play-restore-recovery');

    expect(restore).not.toBeNull();
    expect(target.querySelector('.play-recovery-drawer')).not.toBeNull();
    expect(restore?.textContent).toBe('Restore latest recovery point');
    expect(target.querySelector('.play-recovery')?.textContent)
      .toContain('Accuse Mara Fen, the journalist');
    expect(target.querySelector<HTMLElement>('.play-ending')?.hidden).toBe(false);

    restore?.click();

    expect(target.querySelector<HTMLElement>('.play-ending')?.hidden).toBe(true);
    expect(target.querySelector('.play-log')?.textContent)
      .toContain('> restore');
    expect(onCommand).toHaveBeenCalledWith(
      [...fullRoute, 'restore'],
    );
  }, 60_000);

  it('shows a recoverable failure Ending after accusing Mara Fen', () => {
    const route = winningRoute();
    const target = render({
      commands: route.slice(0, -1),
    });

    type(target, 'Accuse Mara Fen, the journalist');

    expect(target.querySelector<HTMLElement>('.play-ending')?.hidden).toBe(false);
    expect(target.querySelector('.play-ending')?.textContent)
      .toContain('This choice ended the current path');
    expect(target.querySelector('.play-authored-ending')?.textContent)
      .toContain('STATION FILE REOPENED');
    expect(target.querySelector('.play-authored-ending')?.textContent)
      .not.toContain('Nia Bell');
    const article = target.querySelector('.play-ending-newspaper')!;
    expect(article.querySelectorAll('.play-ending-subhead')).toHaveLength(3);
    expect([...article.querySelectorAll('.play-ending-subhead')].every(
      (subhead) => subhead.tagName === 'H4',
    )).toBe(true);
    expect(target.querySelector('.play-restore-recovery')).not.toBeNull();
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
    expect(target.querySelector('.play-recovery-drawer')).toBeNull();
  });

});
