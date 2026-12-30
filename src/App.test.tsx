import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import App from './App';

describe('WebQuake app', () => {
  it('renders the dashboard and globe without browser-only effects', () => {
    const html = renderToString(<App />);
    expect(html).toContain('Earthquakes,');
    expect(html).toContain('Global activity');
    expect(html).toContain('Latest activity');
    expect(html).toContain('WebAssembly core');
  });
});
