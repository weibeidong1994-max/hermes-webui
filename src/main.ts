// Main entry point for Hermes WebUI

// Import styles first
import './styles/theme.css';

// Import components
import './app';
import './components/chat-view';
import './components/config-nav';
import './components/config-panel';
import './components/input-box';
import './components/message-item';
import './components/session-list';

// Initialize theme from localStorage
function initTheme() {
  try {
    const savedTheme = localStorage.getItem('hermes.theme') || 'dark';
    document.documentElement.setAttribute('data-theme', savedTheme);
  } catch {
    // Ignore localStorage errors
  }
}

// Initialize on load
initTheme();

// Log startup message
console.log('%c🚀 Hermes WebUI loaded', 'color: #14b8a6; font-weight: bold; font-size: 14px;');
