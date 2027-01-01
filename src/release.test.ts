// @vitest-environment happy-dom
import { expect, test } from 'vitest';
import { renderReleaseFooter } from './release';

test('renders the release commit and date', () => {
  const root = document.createElement('main');
  const commit = '39581864a6ec3f844976bfaf8a377044fee42834';

  const footer = renderReleaseFooter(root, {
    commit,
    date: '2026-12-29T17:06:20+10:00',
  });

  expect(footer.querySelector('.release-commit')?.textContent).toBe('3958186');
  expect(footer.querySelector<HTMLTimeElement>('time')?.dateTime)
    .toBe('2026-12-29');
  expect(footer.querySelector('time')?.textContent).toBe('2026-12-29');
  expect(footer.querySelector('.release-commit')?.getAttribute('title'))
    .toBe(commit);
  expect(root.lastElementChild).toBe(footer);
});

test('renders unavailable release metadata without an invalid date value', () => {
  const footer = renderReleaseFooter(document.createElement('main'), {
    commit: 'unknown',
    date: 'unknown',
  });
  const date = footer.querySelector<HTMLTimeElement>('time');

  expect(footer.querySelector('.release-commit')?.textContent).toBe('unknown');
  expect(date?.textContent).toBe('unknown');
  expect(date?.hasAttribute('datetime')).toBe(false);
  expect(footer.getAttribute('aria-label')).toBe('Release unknown, unknown');
});
