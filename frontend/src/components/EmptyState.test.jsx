import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Trophy } from 'lucide-react';
import EmptyState from './EmptyState';

describe('EmptyState', () => {
  it('renders the configured icon, copy, and action', () => {
    const markup = renderToStaticMarkup(
      createElement(EmptyState, {
        icon: Trophy,
        title: 'No rankings yet',
        description: 'Complete a match to appear here.',
        action: createElement('a', { href: '/rooms/create' }, 'Create a room'),
      })
    );

    expect(markup).toContain('role="status"');
    expect(markup).toContain('No rankings yet');
    expect(markup).toContain('Complete a match to appear here.');
    expect(markup).toContain('href="/rooms/create"');
    expect(markup).toContain('Create a room');
    expect(markup).toContain('lucide-trophy');
  });

  it('renders without an action in compact mode', () => {
    const markup = renderToStaticMarkup(
      createElement(EmptyState, {
        title: 'All caught up',
        description: 'New alerts will appear here.',
        compact: true,
      })
    );

    expect(markup).toContain('All caught up');
    expect(markup).toContain('New alerts will appear here.');
    expect(markup).toContain('py-5');
    expect(markup).not.toContain('<a');
  });
});
