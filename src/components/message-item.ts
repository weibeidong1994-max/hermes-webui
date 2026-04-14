import { LitElement, html, css } from 'lit';
import { customElement, property } from 'lit/decorators.js';
import type { Message } from '../services/types';
import { marked, Tokens } from 'marked';
import hljs from 'highlight.js';
import { sharedStyles } from '../styles/shared';

// Custom renderer for syntax highlighting
const renderer = new marked.Renderer();
renderer.code = function({ text, lang }: Tokens.Code): string {
  let highlighted: string;
  if (lang && hljs.getLanguage(lang)) {
    try {
      highlighted = hljs.highlight(text, { language: lang }).value;
    } catch {
      highlighted = text;
    }
  } else {
    highlighted = hljs.highlightAuto(text).value;
  }
  const langLabel = lang ? `<div class="code-lang">${lang}</div>` : '';
  return `<div class="code-block">${langLabel}<pre><code class="hljs language-${lang || 'auto'}">${highlighted}</code></pre></div>`;
};
marked.setOptions({ renderer });

@customElement('message-item')
export class MessageItem extends LitElement {
  @property({ type: Object }) message!: Message;

  static styles = [
    sharedStyles,
    css`
      :host {
        display: block;
        width: 100%;
        margin: var(--space-xs) 0;
        animation: messageIn 0.25s ease-out;
      }

      @keyframes messageIn {
        from { opacity: 0; transform: translateY(6px); }
        to { opacity: 1; transform: translateY(0); }
      }

      .message-wrapper {
        display: flex;
        width: 100%;
      }

      .message-wrapper.user {
        justify-content: flex-end;
      }

      .message-wrapper.assistant {
        justify-content: flex-start;
      }

      .message {
        padding: 12px 16px;
        border-radius: var(--radius-lg);
        max-width: 85%;
        word-wrap: break-word;
        overflow-wrap: break-word;
        color: var(--text);
        line-height: 1.6;
      }

      .message.user {
        background: linear-gradient(135deg, rgba(20, 184, 166, 0.15) 0%, rgba(20, 184, 166, 0.08) 100%);
        border: 1px solid rgba(20, 184, 166, 0.25);
        border-bottom-right-radius: var(--radius-sm);
      }

      .message.assistant {
        background: var(--bg-elevated);
        border: 1px solid var(--border);
        border-bottom-left-radius: var(--radius-sm);
      }

      .content :first-child {
        margin-top: 0;
      }

      .content :last-child {
        margin-bottom: 0;
      }

      .content p {
        margin: var(--space-sm) 0;
      }

      /* Code blocks */
      .content .code-block {
        position: relative;
        background: var(--bg-code);
        border: 1px solid var(--border);
        border-radius: var(--radius-md);
        overflow: hidden;
        margin: var(--space-sm) 0;
      }

      .content .code-lang {
        padding: 6px 12px;
        font-family: var(--font-mono);
        font-size: 11px;
        color: var(--text-muted);
        background: var(--code-lang-bg);
        border-bottom: 1px solid var(--border);
        text-transform: uppercase;
        letter-spacing: 0.5px;
      }

      .content pre {
        margin: 0;
        padding: 14px 16px;
        overflow-x: auto;
      }

      .content code {
        font-family: var(--font-mono);
        font-size: var(--font-size-sm);
        line-height: 1.6;
      }

      .content :not(pre) > code {
        background: rgba(20, 184, 166, 0.1);
        padding: 2px 7px;
        border-radius: var(--radius-sm);
        font-size: var(--font-size-sm);
        color: var(--primary-light);
      }

      .content ul, .content ol {
        margin: var(--space-sm) 0;
        padding-left: var(--space-lg);
      }

      .content li {
        margin: 4px 0;
      }

      .content blockquote {
        border-left: 3px solid var(--primary);
        margin: var(--space-sm) 0;
        padding: 8px 16px;
        color: var(--text-muted);
        background: var(--bg-accent);
        border-radius: 0 var(--radius-sm) var(--radius-sm) 0;
      }

      .content a {
        color: var(--primary);
        text-decoration: none;
        border-bottom: 1px solid transparent;
        transition: border-color var(--transition-fast);
      }

      .content a:hover {
        border-bottom-color: var(--primary);
      }

      .content table {
        border-collapse: collapse;
        width: 100%;
        margin: var(--space-sm) 0;
      }

      .content th, .content td {
        padding: 8px 12px;
        border: 1px solid var(--border);
        text-align: left;
      }

      .content th {
        background: var(--bg-accent);
        font-weight: 600;
      }

      .meta-row {
        display: flex;
        align-items: center;
        gap: 8px;
        margin-top: 8px;
      }

      .role-badge {
        font-size: var(--font-size-xs);
        font-weight: 700;
        text-transform: uppercase;
        letter-spacing: 0.6px;
        color: var(--text-muted);
      }

      .timestamp {
        font-size: var(--font-size-xs);
        color: var(--text-muted);
        opacity: 0.7;
      }
    `,
  ];

  private renderContent(content: string | undefined | null): string {
    if (content === null || content === undefined || content === '') {
      return '';
    }
    if (this.message.role === 'user') {
      return content
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/\n/g, '<br>');
    }
    return marked.parse(content) as string;
  }

  private formatTime(timestamp?: number): string {
    if (!timestamp) return '';
    const date = new Date(timestamp * 1000);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }

  render() {
    const roleClass = this.message.role;
    const roleLabel = this.message.role === 'user' ? 'You' : 'Hermes';

    return html`
      <div class="message-wrapper ${roleClass}">
        <div class="message ${roleClass}">
          <div class="content">
            <div .innerHTML=${this.renderContent(this.message.content)}></div>
          </div>
          <div class="meta-row">
            <span class="role-badge">${roleLabel}</span>
            ${this.message.timestamp
              ? html`<span class="timestamp">${this.formatTime(this.message.timestamp)}</span>`
              : ''
            }
          </div>
        </div>
      </div>
    `;
  }
}
