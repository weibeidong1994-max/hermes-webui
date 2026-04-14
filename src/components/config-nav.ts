import { LitElement, html, css } from 'lit';
import { customElement, property } from 'lit/decorators.js';
import type { ConfigSection } from '../services/types';
import { sharedStyles } from '../styles/shared';

@customElement('config-nav')
export class ConfigNav extends LitElement {
  @property({ type: String }) activeSection: ConfigSection = 'model';

  static styles = [
    sharedStyles,
    css`
      :host {
        display: flex;
        flex-direction: column;
        gap: 2px;
        padding: var(--space-sm) 12px;
      }

      .nav-title {
        font-size: var(--font-size-xs);
        font-weight: 700;
        text-transform: uppercase;
        letter-spacing: 0.8px;
        color: var(--text-muted);
        padding: 10px 14px;
        margin-bottom: 4px;
      }

      .section-btn {
        display: flex;
        align-items: center;
        gap: 10px;
        width: 100%;
        padding: 10px 14px;
        font-family: var(--font-sans);
        font-size: var(--font-size-sm);
        font-weight: 500;
        color: var(--text-secondary);
        background: transparent;
        border: 1px solid transparent;
        border-radius: var(--radius-md);
        cursor: pointer;
        text-align: left;
        transition: all var(--transition-fast);
      }

      .section-btn:hover {
        background: var(--bg-elevated);
        border-color: var(--border);
        color: var(--text);
      }

      .section-btn.active {
        background: var(--primary-muted);
        border-color: rgba(20, 184, 166, 0.2);
        color: var(--primary);
      }

      .section-icon {
        width: 20px;
        height: 20px;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 14px;
        opacity: 0.7;
      }

      .section-btn.active .section-icon {
        opacity: 1;
      }
    `,
  ];

  private sections: Array<{ id: ConfigSection; label: string; icon: string }> = [
    { id: 'model', label: 'Model', icon: '🤖' },
    { id: 'agent', label: 'Agent', icon: '⚙️' },
    { id: 'terminal', label: 'Terminal', icon: '💻' },
    { id: 'platforms', label: 'Platforms', icon: '🔌' },
  ];

  private handleSelect(section: ConfigSection) {
    this.dispatchEvent(new CustomEvent('select', {
      detail: { section },
      bubbles: true,
      composed: true,
    }));
  }

  render() {
    return html`
      <div class="nav-title">Settings</div>
      ${this.sections.map(section => html`
        <button
          class="section-btn ${this.activeSection === section.id ? 'active' : ''}"
          @click=${() => this.handleSelect(section.id)}
        >
          <span class="section-icon">${section.icon}</span>
          <span>${section.label}</span>
        </button>
      `)}
    `;
  }
}
