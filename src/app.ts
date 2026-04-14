import { LitElement, html, css } from 'lit';
import { customElement, state, query } from 'lit/decorators.js';
import type { ConfigSection, Session } from './services/types';
import { api } from './services/api';
import { sharedStyles } from './styles/shared';
import './components/session-list';
import './components/chat-view';
import './components/config-nav';
import './components/config-panel';

@customElement('hermes-app')
export class HermesApp extends LitElement {
  @state() private currentView: 'chat' | 'config' = 'chat';
  @state() private currentSessionId: string | null = null;
  @state() private activeConfigSection: ConfigSection = 'model';
  @state() private sidebarCollapsed = false;
  @state() private theme: 'dark' | 'light' = 'dark';
  @query('session-list') private sessionList!: HTMLElement & { loadSessions: () => Promise<void> };

  static styles = [
    sharedStyles,
    css`
      :host {
        display: flex !important;
        flex-direction: row !important;
        width: 100vw;
        height: 100vh;
        margin: 0;
        padding: 0;
        background: var(--bg);
        color: var(--text);
        font-family: var(--font-sans);
        font-size: var(--font-size-md);
        line-height: 1.5;
        overflow: hidden;
      }

      /* ── Sidebar ── */
      .sidebar {
        display: flex;
        flex-direction: column;
        width: 288px;
        min-width: 288px;
        height: 100%;
        background: var(--bg-accent);
        border-right: 1px solid var(--border);
        flex-shrink: 0;
        position: relative;
        z-index: 2;
      }

      .sidebar::before {
        content: '';
        position: absolute;
        inset: 0;
        background: linear-gradient(180deg, rgba(20, 184, 166, 0.03) 0%, transparent 40%);
        pointer-events: none;
      }

      .sidebar.collapsed {
        width: 64px;
        min-width: 64px;
      }

      .sidebar-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 18px 16px;
        flex-shrink: 0;
        position: relative;
      }

      .logo {
        display: flex;
        align-items: center;
        gap: 10px;
        font-size: var(--font-size-lg);
        font-weight: 700;
        color: var(--text);
        letter-spacing: -0.3px;
      }

      .logo-icon {
        width: 32px;
        height: 32px;
        border-radius: var(--radius-md);
        background: linear-gradient(135deg, var(--primary) 0%, var(--primary-hover) 100%);
        display: flex;
        align-items: center;
        justify-content: center;
        box-shadow: var(--shadow-primary);
      }

      .logo-icon svg {
        width: 18px;
        height: 18px;
      }

      .collapse-btn {
        display: flex;
        align-items: center;
        justify-content: center;
        width: 30px;
        height: 30px;
        padding: 0;
        color: var(--text-muted);
        background: transparent;
        border: none;
        border-radius: var(--radius-sm);
        cursor: pointer;
        transition: all var(--transition-fast);
      }

      .collapse-btn:hover {
        background: var(--bg-elevated);
        color: var(--text);
      }

      .sidebar-nav {
        display: flex;
        gap: 4px;
        padding: 8px 12px;
        border-top: 1px solid var(--border);
        border-bottom: 1px solid var(--border);
        flex-shrink: 0;
      }

      .nav-btn {
        flex: 1;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
        padding: 9px 12px;
        font-family: var(--font-sans);
        font-size: var(--font-size-sm);
        font-weight: 500;
        color: var(--text-muted);
        background: transparent;
        border: none;
        border-radius: var(--radius-md);
        cursor: pointer;
        transition: all var(--transition-fast);
      }

      .nav-btn:hover {
        background: var(--bg-elevated);
        color: var(--text);
      }

      .nav-btn.active {
        color: var(--primary);
        background: var(--primary-muted);
      }

      .sidebar-content {
        flex: 1;
        overflow: hidden;
        display: flex;
        flex-direction: column;
      }

      /* ── Main area ── */
      .main {
        flex: 1;
        display: flex;
        flex-direction: column;
        height: 100%;
        min-width: 0;
        overflow: hidden;
        background: var(--bg);
        position: relative;
      }

      .main-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 14px 24px;
        border-bottom: 1px solid var(--border);
        background: var(--bg-header);
        backdrop-filter: blur(12px);
        -webkit-backdrop-filter: blur(12px);
        flex-shrink: 0;
        position: relative;
        z-index: 1;
      }

      .main-title {
        font-size: var(--font-size-md);
        font-weight: 600;
        color: var(--text);
        letter-spacing: -0.2px;
      }

      .header-actions {
        display: flex;
        gap: 6px;
      }

      .icon-btn {
        display: flex;
        align-items: center;
        justify-content: center;
        width: 34px;
        height: 34px;
        padding: 0;
        color: var(--text-muted);
        background: transparent;
        border: 1px solid var(--border);
        border-radius: var(--radius-md);
        cursor: pointer;
        transition: all var(--transition-fast);
      }

      .icon-btn:hover {
        background: var(--bg-elevated);
        color: var(--text);
        border-color: var(--border-muted);
      }

      .main-content {
        flex: 1;
        overflow: auto;
        display: flex;
        flex-direction: column;
        min-height: 0;
        background: var(--bg);
        color: var(--text);
      }
    `,
  ];

  connectedCallback() {
    super.connectedCallback();
    try {
      this.theme = (localStorage.getItem('hermes.theme') as 'dark' | 'light') || 'dark';
    } catch {
      this.theme = 'dark';
    }
  }

  private handleViewChange(view: 'chat' | 'config') {
    this.currentView = view;
  }

  private handleSessionSelect(e: CustomEvent<{ session: Session }>) {
    this.currentSessionId = e.detail.session.id;
  }

  private handleNewChat() {
    this.currentSessionId = null;
  }

  private handleConfigSectionSelect(e: CustomEvent<{ section: ConfigSection }>) {
    this.activeConfigSection = e.detail.section;
  }

  private toggleSidebar() {
    this.sidebarCollapsed = !this.sidebarCollapsed;
  }

  private toggleTheme() {
    this.theme = this.theme === 'dark' ? 'light' : 'dark';
    try {
      localStorage.setItem('hermes.theme', this.theme);
    } catch { /* ignore */ }
    // Set on document root — CSS variables cascade into all Shadow DOM
    document.documentElement.setAttribute('data-theme', this.theme);
    document.body.style.background = 'var(--bg)';
    document.body.style.color = 'var(--text)';
  }

  private handleSessionUpdated() {
    this.sessionList?.loadSessions?.();
  }

  private async handleNewSessionCreated() {
    try {
      const sessions = await api.listSessions();
      if (sessions.length > 0) {
        this.currentSessionId = sessions[0].id;
      }
      this.sessionList?.loadSessions?.();
    } catch (e) {
      console.error('Failed to get new session:', e);
    }
  }

  render() {
    return html`
      <aside class="sidebar ${this.sidebarCollapsed ? 'collapsed' : ''}">
        <div class="sidebar-header">
          ${!this.sidebarCollapsed
            ? html`
              <div class="logo">
                <div class="logo-icon">
                  <svg viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/>
                  </svg>
                </div>
                <span>Hermes</span>
              </div>
            `
            : html`
              <div class="logo-icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/>
                </svg>
              </div>
            `
          }
          <button class="collapse-btn" @click=${this.toggleSidebar}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
              ${this.sidebarCollapsed
                ? html`<path d="M9 18l6-6-6-6"/>`
                : html`<path d="M15 18l-6-6 6-6"/>`
              }
            </svg>
          </button>
        </div>

        <nav class="sidebar-nav">
          <button
            class="nav-btn ${this.currentView === 'chat' ? 'active' : ''}"
            @click=${() => this.handleViewChange('chat')}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/>
            </svg>
            ${!this.sidebarCollapsed ? 'Chat' : ''}
          </button>
          <button
            class="nav-btn ${this.currentView === 'config' ? 'active' : ''}"
            @click=${() => this.handleViewChange('config')}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="12" cy="12" r="3"/>
              <path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83 0 2 2 0 010-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z"/>
            </svg>
            ${!this.sidebarCollapsed ? 'Settings' : ''}
          </button>
        </nav>

        <div class="sidebar-content">
          ${this.currentView === 'chat'
            ? html`
              <session-list
                .activeSessionId=${this.currentSessionId}
                @select=${this.handleSessionSelect}
                @new-chat=${this.handleNewChat}
              ></session-list>
            `
            : html`
              <config-nav
                .activeSection=${this.activeConfigSection}
                @select=${this.handleConfigSectionSelect}
              ></config-nav>
            `
          }
        </div>
      </aside>

      <main class="main">
        <header class="main-header">
          <h1 class="main-title">
            ${this.currentView === 'chat' ? 'Chat' : 'Settings'}
          </h1>
          <div class="header-actions">
            <button class="icon-btn" title="Toggle theme" @click=${this.toggleTheme}>
              ${this.theme === 'dark'
                ? html`
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <circle cx="12" cy="12" r="5"/>
                    <path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/>
                  </svg>
                `
                : html`
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z"/>
                  </svg>
                `
              }
            </button>
          </div>
        </header>

        <section class="main-content">
          ${this.currentView === 'chat'
            ? html`
              <chat-view
                .sessionId=${this.currentSessionId}
                @session-updated=${this.handleSessionUpdated}
                @new-session-created=${this.handleNewSessionCreated}
              ></chat-view>
            `
            : html`
              <config-panel
                .activeSection=${this.activeConfigSection}
              ></config-panel>
            `
          }
        </section>
      </main>
    `;
  }
}
