import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import PlayerAvatar from './PlayerAvatar';

describe('PlayerAvatar', () => {
  it('renders the default initial letter when avatarUrl is not set', () => {
    const markup = renderToStaticMarkup(
      createElement(PlayerAvatar, { name: 'Devi', size: 'xl', highlight: true })
    );

    expect(markup).toContain('>D<');
    expect(markup).not.toContain('<img');
  });

  it('renders the custom profile image when avatarUrl is provided', () => {
    const markup = renderToStaticMarkup(
      createElement(PlayerAvatar, {
        name: 'Devi',
        avatarUrl: 'https://example.com/dp.png',
        size: 'xl',
      })
    );

    expect(markup).toContain('<img');
    expect(markup).toContain('src="https://example.com/dp.png"');
    expect(markup).toContain('alt="Devi avatar"');
  });

  it('renders an interactive zoom button when enlargeable is enabled', () => {
    const markup = renderToStaticMarkup(
      createElement(PlayerAvatar, {
        name: 'Devi',
        size: 'xl',
        enlargeable: true,
      })
    );

    expect(markup).toContain('<button');
    expect(markup).toContain('aria-label="View Devi profile picture"');
    expect(markup).toContain('cursor-zoom-in');
  });
});
