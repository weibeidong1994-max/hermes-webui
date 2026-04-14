import { LitElement, html, css } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import type { Session } from '../services/types';
import { api } from '../services/api';
import { sharedStyles } from '../styles/shared';

@customElement('session-list')
export class SessionList extends LitElement {
  @property({ type: String }) activeSessionId: string | null = null;
  @state() private sessions: Session[] = [];
  @state() private loading = false;
  @state() private searchQuery = '';

  static styles = [
    sharedStyles,
    css`
      :host {
        display: flex;
        flex-direction: column;
        height: 100%;
        gap: var(--space-sm);
        overflow: hidden;
      }

      .search-container {
        padding: var(--space-sm) 12px;
        flex-shrink: 0;
      }

      .search-input {
        width: 100%;
        max-width: 100%;
        padding: 9px 14px;
        font-family: var(--font-sans);
        font-size: var(--font-size-sm);
        color: var(--text);
        background: var(--bg);
        border: 1px solid var(--border);
        border-radius: var(--radius-md);
        outline: none;
        transition: all var(--transition-fast);
      }

      .search-input:focus {
        border-color: var(--primary);
        box-shadow: 0 0 0 3px var(--primary-muted);
      }

      .search-input::placeholder {
        color: var(--text-muted);
      }

      .new-chat-btn {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
        margin: 0 12px;
        padding: 10px 16px;
        font-family: var(--font-sans);
        font-size: var(--font-size-sm);
        font-weight: 600;
        color: white;
        background: linear-gradient(135deg, var(--primary) 0%, var(--primary-hover) 100%);
        border: none;
        border-radius: var(--radius-md);
        cursor: pointer;
        transition: all var(--transition-fast);
        flex-shrink: 0;
        letter-spacing: 0.2px;
      }

      .new-chat-btn:hover {
        box-shadow: var(--shadow-primary);
        transform: translateY(-1px);
      }

      .new-chat-btn:active {
        transform: translateY(0);
      }

      .sessions-container {
        flex: 1;
        overflow-y: auto;
        padding: var(--space-xs) 12px;
      }

      .session-item {
        display: flex;
        flex-direction: column;
        padding: 10px 14px;
        margin-bottom: 2px;
        background: transparent;
        border: 1px solid transparent;
        border-radius: var(--radius-md);
        cursor: pointer;
        transition: all var(--transition-fast);
      }

      .session-item:hover {
        background: var(--bg-elevated);
        border-color: var(--border);
      }

      .session-item.active {
        background: var(--primary-muted);
        border-color: rgba(20, 184, 166, 0.2);
      }

      .session-item.active .session-title {
        color: var(--primary);
      }

      .session-title {
        font-size: var(--font-size-sm);
        font-weight: 500;
        color: var(--text);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        line-height: 1.4;
      }

      .session-meta {
        display: flex;
        gap: 6px;
        font-size: var(--font-size-xs);
        color: var(--text-muted);
        margin-top: 4px;
      }

      .empty-state {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        padding: var(--space-xl) var(--space-md);
        color: var(--text-muted);
        text-align: center;
      }

      .empty-icon {
        width: 48px;
        height: 48px;
        border-radius: 12px;
        background: var(--bg-elevated);
        display: flex;
        align-items: center;
        justify-content: center;
        margin-bottom: var(--space-md);
        opacity: 0.6;
      }

      .empty-text {
        font-size: var(--font-size-sm);
      }
    `,
  ];

  async connectedCallback() {
    super.connectedCallback();
    await this.loadSessions();
  }

  async loadSessions() {
    this.loading = true;
    try {
      this.sessions = await api.listSessions();
    } catch (e) {
      console.error('Failed to load sessions:', e);
    } finally {
      this.loading = false;
    }
  }

  private handleSelectSession(session: Session) {
    this.dispatchEvent(new CustomEvent('select', {
      detail: { session },
      bubbles: true,
      composed: true,
    }));
  }

  private handleNewChat() {
    this.dispatchEvent(new CustomEvent('new-chat', {
      bubbles: true,
      composed: true,
    }));
  }

  private formatDate(timestamp: number): string {
    const date = new Date(timestamp * 1000);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));

    if (days === 0) return 'Today';
    if (days === 1) return 'Yesterday';
    if (days < 7) return `${days} days ago`;
    return date.toLocaleDateString();
  }

  private get filteredSessions(): Session[] {
    if (!this.searchQuery) return this.sessions;
    const query = this.searchQuery.toLowerCase();
    return this.sessions.filter(s =>
      s.title.toLowerCase().includes(query)
    );
  }

  render() {
    const sessions = this.filteredSessions;

    return html`
      <div class="search-container">
        <input
          type="text"
          class="search-input"
          placeholder="Search sessions..."
          .value=${this.searchQuery}
          @input=${(e: Event) => this.searchQuery = (e.target as HTMLInputElement).value}
        />
      </div>

      <div class="new-chat-btn" @click=${this.handleNewChat}>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round">
          <path d="M12 5v14M5 12h14"/>
        </svg>
        New Chat
      </div>

      <div class="sessions-container">
        ${this.loading
          ? html`<div class="empty-state"><span class="empty-text">Loading...</span></div>`
          : sessions.length === 0
            ? html`
              <div class="empty-state">
                <div class="empty-icon">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" opacity="0.5">
                    <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/>
                  </svg>
                </div>
                <div class="empty-text">No conversations yet</div>
              </div>
            `
            : sessions.map(session => html`
              <div
                class="session-item ${this.activeSessionId === session.id ? 'active' : ''}"
                @click=${() => this.handleSelectSession(session)}
              >
                <div class="session-title">${session.title || 'New conversation'}</div>
                <div class="session-meta">
                  <span>${this.formatDate(session.updated_at)}</span>
                  <span>·</span>
                  <span>${session.message_count} messages</span>
                </div>
              </div>
            `)
        }
      </div>
    `;
  }
}
