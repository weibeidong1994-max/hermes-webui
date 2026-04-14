import { LitElement, html, css } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import { sharedStyles } from '../styles/shared';

@customElement('input-box')
export class InputBox extends LitElement {
  @property({ type: Boolean }) disabled = false;
  @property({ type: Boolean }) loading = false;
  @state() private inputValue = '';

  static styles = [
    sharedStyles,
    css`
      :host {
        display: block;
        width: 100%;
      }

      .input-container {
        display: flex;
        gap: var(--space-sm);
        padding: 12px 16px;
        background: var(--bg-elevated);
        border: 1px solid var(--border);
        border-radius: var(--radius-lg);
        transition: all var(--transition-fast);
      }

      .input-container:focus-within {
        border-color: var(--primary);
        box-shadow: 0 0 0 3px var(--primary-muted), 0 4px 16px var(--focus-shadow);
      }

      .input-container.disabled {
        opacity: 0.5;
        pointer-events: none;
      }

      textarea {
        flex: 1;
        min-height: 24px;
        max-height: 200px;
        padding: 0;
        font-family: var(--font-sans);
        font-size: var(--font-size-md);
        line-height: 1.5;
        color: var(--text);
        background: transparent;
        border: none;
        resize: none;
        outline: none;
      }

      textarea::placeholder {
        color: var(--text-muted);
      }

      .send-button {
        display: flex;
        align-items: center;
        justify-content: center;
        width: 36px;
        height: 36px;
        padding: 0;
        color: var(--text-muted);
        background: transparent;
        border: none;
        border-radius: var(--radius-md);
        cursor: pointer;
        transition: all var(--transition-fast);
        flex-shrink: 0;
      }

      .send-button:hover:not(:disabled) {
        background: var(--primary);
        color: white;
        box-shadow: 0 2px 8px rgba(20, 184, 166, 0.3);
      }

      .send-button:disabled {
        opacity: 0.3;
        cursor: not-allowed;
      }

      .send-button.loading {
        color: var(--primary);
      }

      .spinner {
        width: 18px;
        height: 18px;
        border: 2px solid currentColor;
        border-right-color: transparent;
        border-radius: 50%;
        animation: spin 0.8s linear infinite;
      }

      @keyframes spin {
        to { transform: rotate(360deg); }
      }
    `,
  ];

  private handleInput(e: Event) {
    const textarea = e.target as HTMLTextAreaElement;
    this.inputValue = textarea.value;
    textarea.style.height = 'auto';
    textarea.style.height = Math.min(textarea.scrollHeight, 200) + 'px';
  }

  private handleKeyDown(e: KeyboardEvent) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      this.sendMessage();
    }
  }

  private sendMessage() {
    const message = this.inputValue.trim();
    if (!message || this.disabled) return;

    this.dispatchEvent(new CustomEvent('send', {
      detail: { message },
      bubbles: true,
      composed: true,
    }));

    this.inputValue = '';
    const textarea = this.shadowRoot?.querySelector('textarea');
    if (textarea) {
      textarea.value = '';
      textarea.style.height = 'auto';
    }
  }

  render() {
    return html`
      <div class="input-container ${this.disabled ? 'disabled' : ''}">
        <textarea
          placeholder="Send a message..."
          rows="1"
          .value=${this.inputValue}
          @input=${this.handleInput}
          @keydown=${this.handleKeyDown}
          ?disabled=${this.disabled}
        ></textarea>
        <button
          class="send-button ${this.loading ? 'loading' : ''}"
          @click=${this.sendMessage}
          ?disabled=${this.disabled || !this.inputValue.trim()}
        >
          ${this.loading
            ? html`<div class="spinner"></div>`
            : html`
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M22 2L11 13M22 2L15 22L11 13M11 13L2 9L22 2"/>
              </svg>
            `
          }
        </button>
      </div>
    `;
  }
}
