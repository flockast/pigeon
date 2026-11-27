import DOMPurify from 'dompurify';
import MarkdownIt from 'markdown-it';

const markdown = new MarkdownIt({
  html: false,
  linkify: true,
  breaks: true,
});

/** Возвращает безопасный HTML: парсер запрещает сырой HTML, DOMPurify — второй барьер. */
export function renderMarkdown(raw: string): string {
  const rendered = markdown.render(raw);
  const sanitized = DOMPurify.sanitize(rendered, { ADD_ATTR: ['target'] });

  const host = document.createElement('div');
  host.innerHTML = sanitized;
  for (const anchor of host.querySelectorAll('a')) {
    anchor.setAttribute('target', '_blank');
    anchor.setAttribute('rel', 'noopener noreferrer');
  }
  return host.innerHTML;
}
