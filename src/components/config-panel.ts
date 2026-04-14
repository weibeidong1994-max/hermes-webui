import { LitElement, html, css } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import type { ConfigSection, Config } from '../services/types';
import { api } from '../services/api';
import { sharedStyles } from '../styles/shared';

@customElement('config-panel')
export class ConfigPanel extends LitElement {
  @property({ type: String }) activeSection: ConfigSection = 'model';
  @state() private config: Config | null = null;
  @state() private loading = false;
  @state() private saving = false;
  @state() private saveMessage = '';

  static styles = [
    sharedStyles,
    css`
      :host {
        display: block;
        height: 100%;
        overflow-y: auto;
        padding: var(--space-lg);
      }

      .config-content {
        max-width: 640px;
        margin: 0 auto;
      }

      .panel-title {
        font-size: var(--font-size-xl);
        font-weight: 700;
        color: var(--text);
        margin-bottom: var(--space-lg);
        letter-spacing: -0.3px;
      }

      .section-card {
        background: var(--bg-elevated);
        border: 1px solid var(--border);
        border-radius: var(--radius-lg);
        padding: var(--space-lg);
        margin-bottom: var(--space-lg);
      }

      .form-group {
        margin-bottom: var(--space-lg);
      }

      .form-group:last-child {
        margin-bottom: 0;
      }

      .form-label {
        display: block;
        font-size: var(--font-size-sm);
        font-weight: 600;
        color: var(--text-secondary);
        margin-bottom: var(--space-sm);
        letter-spacing: 0.2px;
      }

      .form-hint {
        font-size: var(--font-size-xs);
        color: var(--text-muted);
        margin-top: 6px;
      }

      .form-input, .form-select {
        width: 100%;
        padding: 10px 14px;
        font-family: var(--font-sans);
        font-size: var(--font-size-md);
        line-height: 1.5;
        color: var(--text);
        background: var(--bg);
        border: 1px solid var(--border);
        border-radius: var(--radius-md);
        outline: none;
        transition: all var(--transition-fast);
      }

      .form-input:focus, .form-select:focus {
        border-color: var(--primary);
        box-shadow: 0 0 0 3px var(--primary-muted);
      }

      textarea.form-input {
        resize: vertical;
        min-height: 80px;
      }

      .checkbox-group {
        display: flex;
        align-items: center;
        gap: 10px;
      }

      .checkbox {
        width: 18px;
        height: 18px;
        accent-color: var(--primary);
        cursor: pointer;
      }

      .button-group {
        display: flex;
        gap: var(--space-sm);
        margin-top: var(--space-lg);
      }

      .btn {
        padding: 10px 20px;
        font-family: var(--font-sans);
        font-size: var(--font-size-sm);
        font-weight: 600;
        border-radius: var(--radius-md);
        cursor: pointer;
        transition: all var(--transition-fast);
        letter-spacing: 0.2px;
      }

      .btn-primary {
        color: white;
        background: var(--primary);
        border: 1px solid var(--primary);
      }

      .btn-primary:hover {
        background: var(--primary-hover);
        box-shadow: var(--shadow-primary);
      }

      .btn-primary:disabled {
        opacity: 0.5;
        cursor: not-allowed;
        box-shadow: none;
      }

      .btn-secondary {
        color: var(--text);
        background: var(--bg-elevated);
        border: 1px solid var(--border);
      }

      .btn-secondary:hover {
        background: var(--bg-elevated-hover);
        border-color: var(--border-muted);
      }

      .save-message {
        font-size: var(--font-size-sm);
        margin-top: var(--space-md);
        padding: 10px 14px;
        border-radius: var(--radius-md);
        font-weight: 500;
      }

      .save-message.success {
        color: var(--success);
        background: rgba(34, 197, 94, 0.1);
        border: 1px solid rgba(34, 197, 94, 0.2);
      }

      .save-message.error {
        color: var(--error);
        background: rgba(244, 63, 94, 0.1);
        border: 1px solid rgba(244, 63, 94, 0.2);
      }

      .loading {
        display: flex;
        align-items: center;
        justify-content: center;
        height: 200px;
        color: var(--text-muted);
      }

      .tag-group {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
      }

      .tag {
        padding: 6px 12px;
        font-size: var(--font-size-xs);
        font-weight: 500;
        color: var(--text-secondary);
        background: var(--bg);
        border: 1px solid var(--border);
        border-radius: var(--radius-full);
        cursor: pointer;
        transition: all var(--transition-fast);
        user-select: none;
      }

      .tag:hover {
        border-color: var(--border-muted);
      }

      .tag.active {
        color: var(--primary);
        background: var(--primary-muted);
        border-color: var(--primary);
      }
    `,
  ];

  async connectedCallback() {
    super.connectedCallback();
    await this.loadConfig();
  }

  async loadConfig() {
    this.loading = true;
    try {
      this.config = await api.getConfig();
    } catch (e) {
      console.error('Failed to load config:', e);
    } finally {
      this.loading = false;
    }
  }

  async handleSave() {
    if (!this.config) return;

    this.saving = true;
    this.saveMessage = '';
    try {
      await api.updateConfig(this.config);
      this.saveMessage = 'Configuration saved successfully!';
      setTimeout(() => this.saveMessage = '', 3000);
    } catch (e) {
      this.saveMessage = `Error: ${e instanceof Error ? e.message : 'Failed to save'}`;
    } finally {
      this.saving = false;
    }
  }

  private updateConfig(path: string[], value: unknown) {
    if (!this.config) return;

    // Deep clone to avoid mutating nested objects
    const newConfig: Config = JSON.parse(JSON.stringify(this.config));
    let current: Record<string, unknown> = newConfig as unknown as Record<string, unknown>;
    for (let i = 0; i < path.length - 1; i++) {
      current = current[path[i]] as Record<string, unknown>;
    }
    current[path[path.length - 1]] = value;
    this.config = newConfig;
  }

  render() {
    if (this.loading) {
      return html`<div class="loading">Loading configuration...</div>`;
    }

    if (!this.config) {
      return html`<div class="loading">Failed to load configuration</div>`;
    }

    return html`
      <div class="config-content">
        <h2 class="panel-title">${this.getSectionTitle()}</h2>
        <div class="section-card">
          ${this.renderSection()}
        </div>
        ${this.saveMessage
          ? html`<div class="save-message ${this.saveMessage.includes('Error') ? 'error' : 'success'}">${this.saveMessage}</div>`
          : ''
        }
        <div class="button-group">
          <button class="btn btn-primary" @click=${this.handleSave} ?disabled=${this.saving}>
            ${this.saving ? 'Saving...' : 'Save Changes'}
          </button>
          <button class="btn btn-secondary" @click=${this.loadConfig}>
            Reset
          </button>
        </div>
      </div>
    `;
  }

  private getSectionTitle(): string {
    const titles: Record<ConfigSection, string> = {
      model: 'Model Configuration',
      agent: 'Agent Settings',
      terminal: 'Terminal Settings',
      platforms: 'Platform Connections',
    };
    return titles[this.activeSection];
  }

  private renderSection() {
    switch (this.activeSection) {
      case 'model': return this.renderModelSection();
      case 'agent': return this.renderAgentSection();
      case 'terminal': return this.renderTerminalSection();
      case 'platforms': return this.renderPlatformsSection();
      default: return html``;
    }
  }

  private renderModelSection() {
    return html`
      <div class="form-group">
        <label class="form-label">Provider</label>
        <select class="form-select" @change=${(e: Event) => this.updateConfig(['model', 'provider'], (e.target as HTMLSelectElement).value)}>
          <option value="openai" ?selected=${this.config?.model.provider === 'openai'}>OpenAI</option>
          <option value="anthropic" ?selected=${this.config?.model.provider === 'anthropic'}>Anthropic</option>
          <option value="azure" ?selected=${this.config?.model.provider === 'azure'}>Azure OpenAI</option>
          <option value="local" ?selected=${this.config?.model.provider === 'local'}>Local Model</option>
        </select>
      </div>
      <div class="form-group">
        <label class="form-label">Model</label>
        <input
          type="text"
          class="form-input"
          .value=${this.config?.model.model || ''}
          @input=${(e: Event) => this.updateConfig(['model', 'model'], (e.target as HTMLInputElement).value)}
          placeholder="e.g., gpt-4o, claude-3-5-sonnet-latest"
        />
        <div class="form-hint">The model identifier to use for completions</div>
      </div>
      <div class="form-group">
        <label class="form-label">API Key</label>
        <input
          type="password"
          class="form-input"
          .value=${this.config?.model.api_key || ''}
          @input=${(e: Event) => this.updateConfig(['model', 'api_key'], (e.target as HTMLInputElement).value)}
          placeholder="Enter your API key"
        />
      </div>
      <div class="form-group">
        <label class="form-label">Base URL (optional)</label>
        <input
          type="text"
          class="form-input"
          .value=${this.config?.model.base_url || ''}
          @input=${(e: Event) => this.updateConfig(['model', 'base_url'], (e.target as HTMLInputElement).value)}
          placeholder="Custom API endpoint"
        />
      </div>
    `;
  }

  private renderAgentSection() {
    return html`
      <div class="form-group">
        <label class="form-label">Max Iterations</label>
        <input
          type="number"
          class="form-input"
          .value=${String(this.config?.agent.max_iterations || 30)}
          @input=${(e: Event) => this.updateConfig(['agent', 'max_iterations'], parseInt((e.target as HTMLInputElement).value))}
        />
        <div class="form-hint">Maximum number of tool-calling iterations per request</div>
      </div>
      <div class="form-group">
        <label class="form-label">Enabled Toolsets</label>
        <div class="tag-group">
          ${['file', 'shell', 'web', 'code', 'memory'].map(toolset => html`
            <span
              class="tag ${this.config?.agent.enabled_toolsets?.includes(toolset) ? 'active' : ''}"
              @click=${() => {
                const current = this.config?.agent.enabled_toolsets || [];
                const newToolsets = current.includes(toolset)
                  ? current.filter(t => t !== toolset)
                  : [...current, toolset];
                this.updateConfig(['agent', 'enabled_toolsets'], newToolsets);
              }}
            >
              ${toolset}
            </span>
          `)}
        </div>
      </div>
      <div class="form-group">
        <label class="form-label">System Prompt (optional)</label>
        <textarea
          class="form-input"
          rows="4"
          .value=${this.config?.agent.system_prompt || ''}
          @input=${(e: Event) => this.updateConfig(['agent', 'system_prompt'], (e.target as HTMLTextAreaElement).value)}
          placeholder="Custom system prompt override"
        ></textarea>
      </div>
    `;
  }

  private renderTerminalSection() {
    return html`
      <div class="form-group">
        <div class="checkbox-group">
          <input
            type="checkbox"
            class="checkbox"
            ?checked=${this.config?.terminal.enabled}
            @change=${(e: Event) => this.updateConfig(['terminal', 'enabled'], (e.target as HTMLInputElement).checked)}
          />
          <label class="form-label" style="margin: 0;">Enable Terminal Access</label>
        </div>
        <div class="form-hint">Allow the agent to execute shell commands</div>
      </div>
      <div class="form-group">
        <label class="form-label">Command Timeout (seconds)</label>
        <input
          type="number"
          class="form-input"
          .value=${String(this.config?.terminal.timeout || 60)}
          @input=${(e: Event) => this.updateConfig(['terminal', 'timeout'], parseInt((e.target as HTMLInputElement).value))}
        />
      </div>
    `;
  }

  private renderPlatformsSection() {
    return html`
      <div class="form-group">
        <div class="checkbox-group">
          <input
            type="checkbox"
            class="checkbox"
            ?checked=${this.config?.platforms.api_server?.enabled}
            @change=${(e: Event) => this.updateConfig(['platforms', 'api_server', 'enabled'], (e.target as HTMLInputElement).checked)}
          />
          <label class="form-label" style="margin: 0;">Enable API Server</label>
        </div>
        <div class="form-hint">Exposes OpenAI-compatible API at port ${this.config?.platforms.api_server?.port || 8642}</div>
      </div>
      <div class="form-group">
        <label class="form-label">Host</label>
        <input
          type="text"
          class="form-input"
          .value=${this.config?.platforms.api_server?.host || '127.0.0.1'}
          @input=${(e: Event) => this.updateConfig(['platforms', 'api_server', 'host'], (e.target as HTMLInputElement).value)}
        />
      </div>
      <div class="form-group">
        <label class="form-label">Port</label>
        <input
          type="number"
          class="form-input"
          .value=${String(this.config?.platforms.api_server?.port || 8642)}
          @input=${(e: Event) => this.updateConfig(['platforms', 'api_server', 'port'], parseInt((e.target as HTMLInputElement).value))}
        />
      </div>
      <div class="form-group">
        <label class="form-label">CORS Origins</label>
        <input
          type="text"
          class="form-input"
          .value=${this.config?.platforms.api_server?.cors_origins?.join(', ') || ''}
          @input=${(e: Event) => this.updateConfig(['platforms', 'api_server', 'cors_origins'], (e.target as HTMLInputElement).value.split(',').map(s => s.trim()))}
          placeholder="* or origin1, origin2"
        />
        <div class="form-hint">Comma-separated list of allowed origins, or * for all</div>
      </div>
    `;
  }
}
