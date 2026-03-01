import React from 'react';
import styled, { css } from 'styled-components';
import { glassPanel } from '@/styles/glass';
import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeHighlight from 'rehype-highlight';

interface MessageBubbleProps {
  role: 'user' | 'assistant' | 'system';
  content: string;
  tokensInput?: number;
  tokensOutput?: number;
  cost?: number;
  attachments?: string[];
}

const BubbleWrapper = styled.div<{ $role: string }>`
  display: flex;
  justify-content: ${({ $role }) => ($role === 'user' ? 'flex-end' : 'flex-start')};
  padding: ${({ theme }) => `${theme.spacing.xs} ${theme.spacing.md}`};
  width: 100%;
`;

const Bubble = styled.div<{ $role: string }>`
  ${glassPanel}
  max-width: 75%;
  padding: ${({ theme }) => `${theme.spacing.sm} ${theme.spacing.md}`};
  border-radius: ${({ theme }) => theme.borderRadius.lg};
  word-wrap: break-word;
  overflow-wrap: break-word;

  ${({ $role, theme }) =>
    $role === 'user'
      ? css`
          background: ${theme.colors.primary};
          color: white;
          border-bottom-right-radius: ${theme.spacing.xs};
        `
      : css`
          background: ${theme.glass.background};
          color: ${theme.colors.text};
          border-bottom-left-radius: ${theme.spacing.xs};
        `}

  /* Markdown styles */
  p {
    margin: 0 0 ${({ theme }) => theme.spacing.xs};
    &:last-child {
      margin-bottom: 0;
    }
  }

  pre {
    position: relative;
    background: rgba(0, 0, 0, 0.1);
    border-radius: ${({ theme }) => theme.borderRadius.sm};
    padding: ${({ theme }) => theme.spacing.sm};
    overflow-x: auto;
    margin: ${({ theme }) => `${theme.spacing.xs} 0`};
  }

  code {
    font-family: 'Fira Code', 'Cascadia Code', 'Consolas', monospace;
    font-size: ${({ theme }) => theme.typography.sizes.sm};
  }

  ul, ol {
    padding-left: ${({ theme }) => theme.spacing.lg};
    margin: ${({ theme }) => `${theme.spacing.xs} 0`};
  }

  table {
    border-collapse: collapse;
    width: 100%;
    margin: ${({ theme }) => `${theme.spacing.xs} 0`};
  }

  th, td {
    border: 1px solid ${({ theme }) => theme.colors.border};
    padding: ${({ theme }) => theme.spacing.xs};
    text-align: left;
  }

  blockquote {
    border-left: 3px solid ${({ theme }) => theme.colors.primary};
    padding-left: ${({ theme }) => theme.spacing.sm};
    margin: ${({ theme }) => `${theme.spacing.xs} 0`};
    opacity: 0.8;
  }

  a {
    color: ${({ $role, theme }) => ($role === 'user' ? 'white' : theme.colors.primary)};
    text-decoration: underline;
  }
`;

const TokenBadge = styled.div`
  display: flex;
  gap: ${({ theme }) => theme.spacing.sm};
  margin-top: ${({ theme }) => theme.spacing.xs};
  font-size: ${({ theme }) => theme.typography.sizes.xs};
  color: ${({ theme }) => theme.colors.textMuted};
  opacity: 0.7;
`;

const CopyButton = styled.button`
  position: absolute;
  top: ${({ theme }) => theme.spacing.xs};
  right: ${({ theme }) => theme.spacing.xs};
  background: rgba(255, 255, 255, 0.15);
  border: none;
  border-radius: ${({ theme }) => theme.borderRadius.sm};
  color: inherit;
  cursor: pointer;
  padding: 2px 6px;
  font-size: ${({ theme }) => theme.typography.sizes.xs};
  opacity: 0;
  transition: opacity ${({ theme }) => theme.transitions.fast};

  pre:hover & {
    opacity: 1;
  }

  &:hover {
    background: rgba(255, 255, 255, 0.25);
  }
`;

const CodeBlockWrapper: React.FC<React.HTMLAttributes<HTMLPreElement> & { children?: React.ReactNode }> = ({ children, ...props }) => {
  const handleCopy = () => {
    const codeEl = (props as Record<string, unknown>).node as HTMLElement | undefined;
    const text = typeof children === 'string' ? children : '';
    if (codeEl) {
      navigator.clipboard.writeText(codeEl.textContent || '');
    } else {
      navigator.clipboard.writeText(text);
    }
  };

  return (
    <pre {...props}>
      <CopyButton onClick={handleCopy} type="button" aria-label="Copy code">
        Copy
      </CopyButton>
      {children}
    </pre>
  );
};

export const MessageBubble: React.FC<MessageBubbleProps> = ({
  role,
  content,
  tokensInput,
  tokensOutput,
  cost,
}) => {
  const hasTokenInfo = tokensInput !== undefined || tokensOutput !== undefined;

  return (
    <BubbleWrapper $role={role}>
      <Bubble $role={role}>
        <Markdown
          remarkPlugins={[remarkGfm]}
          rehypePlugins={[rehypeHighlight]}
          components={{
            pre: CodeBlockWrapper,
          }}
        >
          {content}
        </Markdown>
        {hasTokenInfo && (
          <TokenBadge>
            {tokensInput !== undefined && <span>In: {tokensInput}</span>}
            {tokensOutput !== undefined && <span>Out: {tokensOutput}</span>}
            {cost !== undefined && <span>${cost.toFixed(4)}</span>}
          </TokenBadge>
        )}
      </Bubble>
    </BubbleWrapper>
  );
};
