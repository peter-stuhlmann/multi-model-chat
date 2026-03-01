import { createGlobalStyle } from 'styled-components';

export const GlobalStyles = createGlobalStyle`
  *, *::before, *::after {
    margin: 0;
    padding: 0;
    box-sizing: border-box;
  }

  html {
    font-size: 16px;
    -webkit-font-smoothing: antialiased;
    -moz-osx-font-smoothing: grayscale;
  }

  body {
    font-family: ${({ theme }) => theme.typography.fontFamily};
    background: ${({ theme }) => theme.colors.background};
    color: ${({ theme }) => theme.colors.text};
    line-height: 1.6;
    overflow: hidden;
    min-width: 280px;
    min-height: 100vh;
    transition: background ${({ theme }) => theme.transitions.normal},
      color ${({ theme }) => theme.transitions.normal};
  }

  #root {
    width: 100%;
    height: 100vh;
    display: flex;
    user-select: none;
  }

  :focus-visible {
    outline: 2px solid ${({ theme }) => theme.colors.primary};
    outline-offset: 2px;
  }

  ::selection {
    background: ${({ theme }) => theme.colors.primary};
    color: white;
  }

  ::-webkit-scrollbar {
    width: 6px;
  }

  ::-webkit-scrollbar-track {
    background: transparent;
  }

  ::-webkit-scrollbar-thumb {
    background: ${({ theme }) => theme.colors.border};
    border-radius: 3px;
  }

  @media (prefers-reduced-motion: reduce) {
    *, *::before, *::after {
      animation-duration: 0.01ms !important;
      animation-iteration-count: 1 !important;
      transition-duration: 0.01ms !important;
    }
  }

  /* highlight.js syntax theme — adapts to light/dark mode */
  ${({ theme }) =>
    theme.mode !== 'light'
      ? `
    .hljs{color:#adbac7}
    .hljs-doctag,.hljs-keyword,.hljs-meta .hljs-keyword,.hljs-template-tag,.hljs-template-variable,.hljs-type,.hljs-variable.language_{color:#f47067}
    .hljs-title,.hljs-title.class_,.hljs-title.class_.inherited__,.hljs-title.function_{color:#dcbdfb}
    .hljs-attr,.hljs-attribute,.hljs-literal,.hljs-meta,.hljs-number,.hljs-operator,.hljs-selector-attr,.hljs-selector-class,.hljs-selector-id,.hljs-variable{color:#6cb6ff}
    .hljs-meta .hljs-string,.hljs-regexp,.hljs-string{color:#96d0ff}
    .hljs-built_in,.hljs-symbol{color:#f69d50}
    .hljs-code,.hljs-comment,.hljs-formula{color:#768390}
    .hljs-name,.hljs-quote,.hljs-selector-pseudo,.hljs-selector-tag{color:#8ddb8c}
    .hljs-subst{color:#adbac7}
    .hljs-section{color:#316dca;font-weight:700}
    .hljs-bullet{color:#eac55f}
    .hljs-emphasis{color:#adbac7;font-style:italic}
    .hljs-strong{color:#adbac7;font-weight:700}
    .hljs-addition{color:#b4f1b4;background-color:#1b4721}
    .hljs-deletion{color:#ffd8d3;background-color:#78191b}
  `
      : `
    .hljs{color:#383a42}
    .hljs-comment,.hljs-quote{color:#a0a1a7;font-style:italic}
    .hljs-doctag,.hljs-formula,.hljs-keyword{color:#a626a4}
    .hljs-deletion,.hljs-name,.hljs-section,.hljs-selector-tag,.hljs-subst{color:#e45649}
    .hljs-literal{color:#0184bb}
    .hljs-addition,.hljs-attribute,.hljs-meta .hljs-string,.hljs-regexp,.hljs-string{color:#50a14f}
    .hljs-attr,.hljs-number,.hljs-selector-attr,.hljs-selector-class,.hljs-selector-pseudo,.hljs-template-variable,.hljs-type,.hljs-variable{color:#986801}
    .hljs-bullet,.hljs-link,.hljs-meta,.hljs-selector-id,.hljs-symbol,.hljs-title{color:#4078f2}
    .hljs-built_in,.hljs-class .hljs-title,.hljs-title.class_{color:#c18401}
    .hljs-emphasis{font-style:italic}
    .hljs-strong{font-weight:700}
    .hljs-link{text-decoration:underline}
  `}
`;
