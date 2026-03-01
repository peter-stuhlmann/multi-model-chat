import { css } from 'styled-components';

export const marginStart = (value: string) => css`
  [dir='ltr'] & { margin-left: ${value}; }
  [dir='rtl'] & { margin-right: ${value}; }
`;

export const marginEnd = (value: string) => css`
  [dir='ltr'] & { margin-right: ${value}; }
  [dir='rtl'] & { margin-left: ${value}; }
`;

export const paddingStart = (value: string) => css`
  [dir='ltr'] & { padding-left: ${value}; }
  [dir='rtl'] & { padding-right: ${value}; }
`;

export const paddingEnd = (value: string) => css`
  [dir='ltr'] & { padding-right: ${value}; }
  [dir='rtl'] & { padding-left: ${value}; }
`;

export const startPosition = (value: string) => css`
  [dir='ltr'] & { left: ${value}; }
  [dir='rtl'] & { right: ${value}; }
`;

export const endPosition = (value: string) => css`
  [dir='ltr'] & { right: ${value}; }
  [dir='rtl'] & { left: ${value}; }
`;
