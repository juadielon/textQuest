// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest';
import { privateCrimeMystery } from './private-crime-mystery';
import { privateStoryWinningCommands } from './private-story-route.fixture';
import { renderPlayScreen } from './play-screen';

function render(commands: readonly string[]): HTMLElement {
  const target = document.createElement('main');
  document.body.append(target);
  renderPlayScreen(target, privateCrimeMystery, { commands: [...commands] });
  return target;
}

function submit(target: HTMLElement, command: string): void {
  const input = target.querySelector<HTMLInputElement>('#play-command')!;
  input.value = command;
  target.querySelector<HTMLFormElement>('.play-command')!.requestSubmit();
}

afterEach(() => {
  document.body.replaceChildren();
});

describe('the Accusation play screen', () => {
  it.each([
    ['Ivo Hart, the engineer', 'ENGINEER CLEARED BY STUBBORN MACHINE'],
    ['Mara Fen, the journalist', 'MARA FEN CLEARED; STATION FILE REOPENED'],
    ['Owen Reed, the accountant', 'ACCOUNTANT CLEARED; NUMBERS DETAINED'],
    ['Edie Moss, the caretaker', 'CARETAKER CLEARED BY LAUNDRY DUTY'],
  ] as const)('renders a distinct recoverable failure for %s', (target, headline) => {
    const targetScreen = render(privateStoryWinningCommands.slice(0, -1));

    submit(targetScreen, `Accuse ${target}`);

    expect(targetScreen.querySelector<HTMLElement>('.play-ending')?.hidden)
      .toBe(false);
    expect(targetScreen.querySelector('.play-ending-headline')?.textContent)
      .toBe(headline);
    const article = targetScreen.querySelector('.play-ending-newspaper')!;
    expect(article.tagName).toBe('ARTICLE');
    expect(article.querySelector('.play-ending-header')).not.toBeNull();
    expect(article.querySelector('.play-ending-byline')?.textContent).toMatch(/^By /);
    expect(article.querySelectorAll('.play-ending-section').length)
      .toBeGreaterThan(0);
    expect(targetScreen.querySelector('.play-restore-recovery'))
      .not.toBeNull();
    expect(targetScreen.querySelectorAll('.play-ending-subhead')).not.toHaveLength(0);
  }, 20_000);

  it('renders an under-proof Nia Accusation without revealing a replacement answer', () => {
    const target = render([
      'go Station office',
      'go Interview room',
      'Accuse Nia Bell, the producer',
    ]);
    const article = target.querySelector('.play-authored-ending')!.textContent!;

    expect(target.querySelector('.play-ending-headline')?.textContent)
      .toBe('PRODUCER’S CASE RETURNED FOR PROOF');
    expect(target.querySelector('article.play-ending-newspaper')).not.toBeNull();
    expect(target.querySelectorAll('.play-ending-section').length).toBe(3);
    expect(target.querySelector('.play-ending-byline')?.textContent)
      .toBe('By its court stenographer');
    expect(article).toContain('did not contain every required proof');
    for (const name of ['Ivo Hart', 'Mara Fen', 'Owen Reed', 'Edie Moss']) {
      expect(article).not.toContain(name);
    }
    expect(target.querySelector('.play-restore-recovery')).not.toBeNull();
  });
});
