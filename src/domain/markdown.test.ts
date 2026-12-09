import { describe, it, expect } from 'vitest';
import { renderMarkdown } from './markdown';

describe('renderMarkdown', () => {
  it('escapes HTML so model output cannot inject markup', () => {
    const html = renderMarkdown('<img src=x onerror=alert(1)> **hi**');
    expect(html).not.toContain('<img');
    expect(html).toContain('&lt;img');
    expect(html).toContain('<strong>hi</strong>');
  });
  it('renders headings, lists and paragraphs', () => {
    expect(renderMarkdown('# Plan\n\n- one\n- two\n\n1. a\n2. b\n\ntext')).toBe('<h2>Plan</h2><ul><li>one</li><li>two</li></ul><ol><li>a</li><li>b</li></ol><p>text</p>');
  });
  it('renders tables', () => {
    const html = renderMarkdown('| Shot | Size |\n|---|---|\n| 1 | WS |\n| 2 | CU |');
    expect(html).toBe('<table><thead><tr><th>Shot</th><th>Size</th></tr></thead><tbody><tr><td>1</td><td>WS</td></tr><tr><td>2</td><td>CU</td></tr></tbody></table>');
  });
  it('renders inline code and italics', () => {
    expect(renderMarkdown('use `ffmpeg` *now*')).toBe('<p>use <code>ffmpeg</code> <em>now</em></p>');
  });
});
