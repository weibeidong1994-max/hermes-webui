import { css } from 'lit';

// Minimal shared styles for Shadow DOM components.
// All CSS variables are defined in theme.css at :root level and
// inherit through Shadow DOM automatically — no duplication needed.
export const sharedStyles = css`
  *, *::before, *::after {
    box-sizing: border-box;
  }
`;
