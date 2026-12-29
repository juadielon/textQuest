interface ReleaseMetadata {
  commit?: string;
  date?: string;
}

/** Adds the build commit and date to the bottom of the current page. */
export function renderReleaseFooter(
  root: HTMLElement,
  metadata: ReleaseMetadata = {
    commit: import.meta.env.VITE_RELEASE_COMMIT,
    date: import.meta.env.VITE_RELEASE_DATE,
  },
): HTMLElement {
  const footer = document.createElement('footer');
  footer.className = 'release-footer';
  const label = document.createElement('span');
  label.textContent = 'Release';
  const commit = document.createElement('code');
  commit.className = 'release-commit';
  commit.textContent = metadata.commit?.slice(0, 7) || 'development';
  if (metadata.commit) commit.title = metadata.commit;
  const date = document.createElement('time');
  const releaseDate = metadata.date?.slice(0, 10);
  if (releaseDate) {
    date.dateTime = releaseDate;
    date.textContent = releaseDate;
  } else {
    date.textContent = 'date not recorded';
  }
  footer.setAttribute(
    'aria-label',
    `Release ${commit.textContent}, ${date.textContent}`,
  );
  footer.append(label, commit, date);
  root.append(footer);
  return footer;
}
