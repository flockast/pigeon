import { describe, expect, it } from 'vitest';
import { renderMarkdown } from './markdown';

describe('renderMarkdown', () => {
  it('экранирует сырой HTML', () => {
    const html = renderMarkdown('<b>жирный</b>');

    expect(html).not.toContain('<b>');
    expect(html).toContain('&lt;b&gt;');
  });

  it('экранирует script, не допуская выполнения', () => {
    const html = renderMarkdown('<script>alert(1)</script>Привет');

    expect(html).not.toContain('<script');
    expect(html).toContain('&lt;script&gt;');
    expect(html).toContain('Привет');

    const host = document.createElement('div');
    host.innerHTML = html;
    expect(host.querySelector('script')).toBeNull();
  });

  it('преобразует markdown в безопасный HTML', () => {
    const html = renderMarkdown('**жирный** и `код`');

    expect(html).toContain('<strong>жирный</strong>');
    expect(html).toContain('<code>код</code>');
  });

  it('добавляет rel для ссылок', () => {
    const html = renderMarkdown('[документы](https://example.com)');

    expect(html).toContain('href="https://example.com"');
    expect(html).toContain('target="_blank"');
    expect(html).toContain('rel="noopener noreferrer"');
  });
});
