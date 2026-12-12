// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { encodeShareWord, parseShareWord, type RandomValueSource } from './adventure-settings';
import { gameTitle, renderStartScreen } from './start-screen';
import { emptyShareWordMessage } from './start-screen-model';

// Always picks the first catalogue entry, so new adventures are predictable in tests.
const zeroSource: RandomValueSource = {
  getRandomValues(array) {
    array.fill(0);
    return array;
  },
};

let app: HTMLElement;
const onStart = vi.fn();

beforeEach(() => {
  app = document.createElement('main');
  document.body.append(app);
  onStart.mockClear();
  renderStartScreen(app, { randomSource: zeroSource, onStart });
});

afterEach(() => {
  document.body.replaceChildren();
});

function get<T extends Element>(selector: string): T {
  const element = app.querySelector<T>(selector);
  if (!element) {
    throw new Error(`Missing ${selector}`);
  }
  return element;
}

function openShareWord(text: string): void {
  get<HTMLInputElement>('#share-word').value = text;
  get<HTMLFormElement>('#open-share-word').requestSubmit();
}

describe('renderStartScreen', () => {
  it('shows the title, both forms and no adventure yet', () => {
    expect(get('h1').textContent).toBe(gameTitle);
    expect(get<HTMLInputElement>('#length-medium').checked).toBe(true);
    expect(onStart).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(get('h1'));
    expect(get('h1').getAttribute('tabindex')).toBe('-1');
  });

  it('shows deferred genres as disabled and keeps fixed Adventures selectable', () => {
    expect(get<HTMLInputElement>('#genre-light-fantasy').checked).toBe(false);
    expect(get<HTMLInputElement>('#genre-light-fantasy').disabled).toBe(true);
    expect(get<HTMLInputElement>('#genre-cosy-mystery').checked).toBe(false);
    expect(get<HTMLInputElement>('#genre-science-fiction').checked).toBe(false);
    expect(get<HTMLInputElement>('#genre-science-fiction').disabled).toBe(true);
    expect(get<HTMLInputElement>('#genre-random').checked).toBe(true);
    expect(app.querySelector('label[for="genre-random"]')?.textContent)
      .toBe('Random genre');
    expect(app.querySelector('label[for="genre-light-fantasy"]')?.textContent)
      .toContain('Deferred');
    expect(app.querySelector('label[for="genre-science-fiction"]')?.textContent)
      .toContain('Deferred');

    get<HTMLInputElement>('#genre-cosy-mystery').checked = true;
    get<HTMLFormElement>('#new-adventure').requestSubmit();

    expect(onStart).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ genre: 'cosy-mystery', length: 'medium' }),
    );
  });

  it('avoids the previous fixed Adventure when random genre is submitted', () => {
    const values = [1, 0];
    renderStartScreen(app, {
      onStart,
      previousCatalogueId: 'silver-teapot-short',
      randomSource: {
        getRandomValues(array) {
          array[0] = values.shift() ?? 0;
          return array;
        },
      },
    });

    get<HTMLInputElement>('#length-short').checked = true;
    get<HTMLFormElement>('#new-adventure').requestSubmit();

    expect(onStart).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ length: 'short' }),
    );
    expect(onStart.mock.calls[0][0].catalogueId).not.toBe('silver-teapot-short');
  });

  it('starts a fixed cosy mystery when selected', () => {
    get<HTMLInputElement>('#genre-cosy-mystery').checked = true;
    get<HTMLFormElement>('#new-adventure').requestSubmit();

    expect(onStart).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ genre: 'cosy-mystery', length: 'medium' }),
    );
  });

  it('avoids the previous fixed Adventure when a genre is selected', () => {
    renderStartScreen(app, {
      onStart,
      previousCatalogueId: 'silver-teapot-medium',
      randomSource: zeroSource,
    });

    get<HTMLInputElement>('#genre-cosy-mystery').checked = true;
    get<HTMLFormElement>('#new-adventure').requestSubmit();

    expect(onStart).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        genre: 'cosy-mystery',
        length: 'medium',
      }),
    );
    expect(onStart.mock.calls[0][0].catalogueId).not.toBe('silver-teapot-medium');
  });

  it('labels every control', () => {
    for (const input of app.querySelectorAll('input')) {
      expect(app.querySelector(`label[for="${input.id}"]`)?.textContent).not.toBe('');
    }
    expect(get('legend').textContent).toBe('Adventure length');
  });

  it.each(['short', 'medium', 'long'] as const)('opens a new %s adventure with its settings', (length) => {
    get<HTMLInputElement>(`#length-${length}`).checked = true;
    get<HTMLFormElement>('#new-adventure').requestSubmit();

    expect(onStart).toHaveBeenCalledExactlyOnceWith(
      parseShareWord(`silverteapot-${length}`),
    );
  });

  it('announces share-word errors to screen readers', () => {
    expect(get('#share-word-error').getAttribute('role')).toBe('alert');
  });

  it('shows the same settings when a new adventure share word is typed back in', () => {
    get<HTMLFormElement>('#new-adventure').requestSubmit();
    const created = onStart.mock.calls[0][0];

    openShareWord(encodeShareWord(created).toUpperCase());

    expect(onStart).toHaveBeenLastCalledWith(created);
    expect(onStart).toHaveBeenCalledTimes(2);
  });

  it('shows the existing message for an invalid word and marks the field', () => {
    const input = get<HTMLInputElement>('#share-word');

    openShareWord('nope');

    expect(get('#share-word-error').textContent).toMatch(/not one textQuest knows/);
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(input.getAttribute('aria-describedby')).toContain('share-word-error');
    expect(document.activeElement).toBe(input);
    expect(onStart).not.toHaveBeenCalled();
  });

  it('asks for a word when the field is blank', () => {
    openShareWord(' ');

    expect(get('#share-word-error').textContent).toBe(emptyShareWordMessage);
  });

  it('clears the error once a valid word is opened', () => {
    openShareWord('nope');
    openShareWord('silverteapot-short');

    expect(get('#share-word-error').textContent).toBe('');
    expect(get('#share-word').hasAttribute('aria-invalid')).toBe(false);
    expect(onStart).toHaveBeenCalledExactlyOnceWith(parseShareWord('silverteapot-short'));
  });

  it('never turns typed text into HTML', () => {
    openShareWord('<img src=x onerror=alert(1)>');

    expect(app.querySelector('img')).toBeNull();
    expect(onStart).not.toHaveBeenCalled();
  });

  it('clears share-word errors when starting a new adventure', () => {
    openShareWord('nope');
    get<HTMLFormElement>('#new-adventure').requestSubmit();

    expect(get('#share-word-error').textContent).toBe('');
    expect(get('#share-word').hasAttribute('aria-invalid')).toBe(false);
    expect(onStart).toHaveBeenCalledExactlyOnceWith(parseShareWord('silverteapot-medium'));
  });

  it('shows a saves button only when there is somewhere to open', () => {
    expect(app.querySelector('#open-saves')).toBeNull();
    const onOpenSaves = vi.fn();
    renderStartScreen(app, { onStart, onOpenSaves });

    get<HTMLButtonElement>('#open-saves').click();

    expect(get('#open-saves').textContent).toBe('Your saves');
    expect(onOpenSaves).toHaveBeenCalledOnce();
    expect(document.activeElement).toBe(get('h1'));
  });

  it('opens an incoming share word through the same callback as a typed word', () => {
    renderStartScreen(app, { onStart, shareWord: ' Silver Teapot Short ' });
    expect(onStart).toHaveBeenCalledExactlyOnceWith(parseShareWord('silverteapot-short'));
  });

  it('focuses an invalid incoming word and lets the player correct it', () => {
    renderStartScreen(app, { onStart, shareWord: 'nope' });
    expect(onStart).not.toHaveBeenCalled();
    expect(get<HTMLInputElement>('#share-word').value).toBe('nope');
    expect(get('#share-word-error').textContent).toContain('not one textQuest knows');
    expect(document.activeElement).toBe(get('#share-word'));
    openShareWord('silverteapot-short');
    expect(onStart).toHaveBeenCalledExactlyOnceWith(parseShareWord('silverteapot-short'));
  });
});
