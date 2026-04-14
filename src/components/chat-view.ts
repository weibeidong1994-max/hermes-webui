import { LitElement, html, css } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import type { Message } from '../services/types';
import { api } from '../services/api';
import { sharedStyles } from '../styles/shared';
import './message-item';
import './input-box';

@customElement('chat-view')
export class ChatView extends LitElement {
  @property({ type: String }) sessionId: string | null = null;
  @state() private messages: Message[] = [];
  @state() private loading = false;
  @state() private streaming = false;
  @state() private streamingContent = '';
  @state() private toolProgress: { tool: string; emoji: string; label: string } | null = null;

  static styles = [
    sharedStyles,
    css`
      :host {
        display: flex;
        flex-direction: column;
        height: 100%;
        min-height: 0;
        background: var(--bg);
        color: var(--text);
      }

      .messages-container {
        flex: 1;
        overflow-y: auto;
        padding: var(--space-md) var(--space-lg);
        display: flex;
        flex-direction: column;
        gap: var(--space-sm);
        width: 100%;
      }

      /* ── Welcome Screen ── */
      .welcome-screen {
        flex: 1;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        padding: var(--space-xl);
        text-align: center;
        position: relative;
      }

      .welcome-screen::before {
        content: '';
        position: absolute;
        width: 400px;
        height: 400px;
        border-radius: 50%;
        background: radial-gradient(circle, rgba(20, 184, 166, 0.08) 0%, transparent 70%);
        pointer-events: none;
      }

      .welcome-icon {
        width: 72px;
        height: 72px;
        border-radius: 20px;
        background: linear-gradient(135deg, var(--primary) 0%, #0d9488 100%);
        display: flex;
        align-items: center;
        justify-content: center;
        margin-bottom: var(--space-lg);
        box-shadow: 0 8px 32px rgba(20, 184, 166, 0.25);
        animation: float 3s ease-in-out infinite;
      }

      @keyframes float {
        0%, 100% { transform: translateY(0); }
        50% { transform: translateY(-8px); }
      }

      .welcome-icon svg {
        width: 36px;
        height: 36px;
      }

      .welcome-title {
        font-size: var(--font-size-2xl);
        font-weight: 800;
        color: var(--text);
        margin-bottom: var(--space-sm);
        letter-spacing: -0.5px;
        position: relative;
      }

      .welcome-subtitle {
        font-size: var(--font-size-lg);
        color: var(--text-muted);
        margin-bottom: 36px;
        font-weight: 400;
      }

      .quick-actions {
        display: grid;
        grid-template-columns: repeat(2, 1fr);
        gap: var(--space-sm);
        max-width: 500px;
        width: 100%;
      }

      .quick-action {
        padding: 14px 18px;
        background: var(--bg-elevated);
        border: 1px solid var(--border);
        border-radius: var(--radius-md);
        cursor: pointer;
        transition: all var(--transition-fast);
        font-size: var(--font-size-sm);
        color: var(--text-secondary);
        text-align: left;
        line-height: 1.4;
        display: flex;
        align-items: center;
        gap: 10px;
      }

      .quick-action:hover {
        background: var(--bg-elevated-hover);
        border-color: var(--primary);
        color: var(--primary);
        transform: translateY(-1px);
        box-shadow: var(--shadow-md);
      }

      .quick-action-icon {
        font-size: 18px;
        flex-shrink: 0;
      }

      /* ── Tool Progress ── */
      .tool-progress {
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 10px 16px;
        background: var(--bg-elevated);
        border: 1px solid var(--border);
        border-radius: var(--radius-md);
        margin: var(--space-sm) 0;
        animation: fadeIn 0.3s ease;
      }

      .tool-emoji {
        font-size: 16px;
      }

      .tool-label {
        color: var(--text-muted);
        font-size: var(--font-size-sm);
      }

      .streaming-indicator {
        display: inline-block;
        width: 6px;
        height: 6px;
        background: var(--primary);
        border-radius: 50%;
        margin-left: var(--space-xs);
        animation: pulse 1.2s ease-in-out infinite;
      }

      @keyframes fadeIn {
        from { opacity: 0; transform: translateY(8px); }
        to { opacity: 1; transform: translateY(0); }
      }

      @keyframes pulse {
        0%, 100% { opacity: 1; transform: scale(1); }
        50% { opacity: 0.4; transform: scale(0.8); }
      }

      .input-container {
        padding: var(--space-md) var(--space-lg);
        border-top: 1px solid var(--border);
        background: var(--bg);
      }
    `,
  ];

  async connectedCallback() {
    super.connectedCallback();
    if (this.sessionId) {
      await this.loadMessages();
    }
  }

  async updated(changedProperties: Map<string, unknown>) {
    if (changedProperties.has('sessionId') && this.sessionId) {
      await this.loadMessages();
    }
  }

  async loadMessages() {
    if (!this.sessionId) return;

    this.loading = true;
    try {
      const allMessages = await api.getSessionMessages(this.sessionId);
      this.messages = allMessages.filter(m => m.role === 'user' || m.role === 'assistant');
    } catch (e) {
      console.error('Failed to load messages:', e);
    } finally {
      this.loading = false;
    }
  }

  async handleSend(e: CustomEvent<{ message: string }>) {
    const { message } = e.detail;
    if (!message.trim()) return;

    const userMessage: Message = {
      role: 'user',
      content: message,
      timestamp: Date.now() / 1000,
    };
    this.messages = [...this.messages, userMessage];
    this.requestUpdate();
    this.scrollToBottom();

    this.streaming = true;
    this.streamingContent = '';

    try {
      const allMessages = this.messages.map(m => ({
        role: m.role,
        content: m.content,
      }));

      for await (const chunk of api.streamChat(allMessages, 'hermes-agent', (progress) => {
        this.toolProgress = progress;
        this.requestUpdate();
      })) {
        this.streamingContent += chunk;
        this.requestUpdate();
        this.scrollToBottom();
      }

      const assistantMessage: Message = {
        role: 'assistant',
        content: this.streamingContent,
        timestamp: Date.now() / 1000,
      };
      this.messages = [...this.messages, assistantMessage];

      this.dispatchEvent(new CustomEvent('session-updated', {
        bubbles: true,
        composed: true,
      }));

      if (!this.sessionId) {
        this.dispatchEvent(new CustomEvent('new-session-created', {
          bubbles: true,
          composed: true,
        }));
      }
    } catch (e) {
      console.error('Chat error:', e);
      const errorMessage: Message = {
        role: 'assistant',
        content: `Error: ${e instanceof Error ? e.message : 'Failed to get response'}`,
        timestamp: Date.now() / 1000,
      };
      this.messages = [...this.messages, errorMessage];
    } finally {
      this.streaming = false;
      this.streamingContent = '';
      this.toolProgress = null;
      this.scrollToBottom();
    }
  }

  private scrollToBottom() {
    const container = this.shadowRoot?.querySelector('.messages-container');
    if (container) {
      container.scrollTop = container.scrollHeight;
    }
  }

  private handleQuickAction(prompt: string) {
    this.dispatchEvent(new CustomEvent('send', {
      detail: { message: prompt },
      bubbles: true,
      composed: true,
    }));
  }

  private renderWelcomeScreen() {
    return html`
      <div class="welcome-screen">
        <div class="welcome-icon">
          <svg viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/>
          </svg>
        </div>
        <div class="welcome-title">Welcome to Hermes Agent</div>
        <div class="welcome-subtitle">Your AI-powered coding assistant</div>
        <div class="quick-actions">
          <button class="quick-action" @click=${() => this.handleQuickAction('Help me debug my code')}>
            <span class="quick-action-icon">🐛</span>
            <span>Debug code</span>
          </button>
          <button class="quick-action" @click=${() => this.handleQuickAction('Explain this codebase')}>
            <span class="quick-action-icon">📚</span>
            <span>Explain codebase</span>
          </button>
          <button class="quick-action" @click=${() => this.handleQuickAction('Write tests for my code')}>
            <span class="quick-action-icon">✅</span>
            <span>Write tests</span>
          </button>
          <button class="quick-action" @click=${() => this.handleQuickAction('Refactor this code')}>
            <span class="quick-action-icon">♻️</span>
            <span>Refactor code</span>
          </button>
        </div>
      </div>
    `;
  }

  render() {
    const showWelcome = this.messages.length === 0 && !this.streaming;

    return html`
      <div class="messages-container">
        ${showWelcome
          ? this.renderWelcomeScreen()
          : html`
            ${this.messages.map(msg => html`
              <message-item .message=${msg}></message-item>
            `)}

            ${this.toolProgress
              ? html`
                <div class="tool-progress">
                  <span class="tool-emoji">${this.toolProgress.emoji}</span>
                  <span class="tool-label">${this.toolProgress.label}</span>
                </div>
              `
              : ''
            }

            ${this.streaming && this.streamingContent
              ? html`
                <message-item
                  .message=${{ role: 'assistant' as const, content: this.streamingContent }}
                ></message-item>
                <span class="streaming-indicator"></span>
              `
              : ''
            }
          `
        }
      </div>

      <div class="input-container">
        <input-box
          ?disabled=${this.streaming}
          ?loading=${this.streaming}
          @send=${this.handleSend}
        ></input-box>
      </div>
    `;
  }
}
