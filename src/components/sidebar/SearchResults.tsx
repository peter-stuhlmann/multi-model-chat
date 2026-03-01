import React, { useEffect, useRef } from 'react';
import styled from 'styled-components';
import { glassCard } from '@/styles/glass';
import { useTranslation } from 'react-i18next';
import gsap from 'gsap';
import type { SearchResult } from '@/hooks/useSearch';

interface SearchResultsProps {
  results: SearchResult[];
  query?: string;
  onSelectResult: (chatId: string, messageId?: string) => void;
}

const ResultsContainer = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.xs};
  padding: ${({ theme }) => theme.spacing.sm};
`;

const ResultList = styled.ul`
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.xs};
`;

const ResultItem = styled.li`
  ${glassCard}
  padding: ${({ theme }) => theme.spacing.sm};
  cursor: pointer;
  transition: all ${({ theme }) => theme.transitions.fast};

  &:hover {
    background: ${({ theme }) => theme.glass.backgroundHover};
  }

  &:focus-visible {
    outline: 2px solid ${({ theme }) => theme.colors.primary};
    outline-offset: 2px;
  }
`;

const ChatTitle = styled.div`
  font-size: ${({ theme }) => theme.typography.sizes.sm};
  font-weight: ${({ theme }) => theme.typography.weights.semibold};
  color: ${({ theme }) => theme.colors.text};
  margin-bottom: ${({ theme }) => theme.spacing.xs};
`;

const MessageSnippet = styled.div`
  font-size: ${({ theme }) => theme.typography.sizes.xs};
  color: ${({ theme }) => theme.colors.textMuted};
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;

  mark {
    background: ${({ theme }) => theme.colors.warning}40;
    color: ${({ theme }) => theme.colors.text};
    border-radius: 2px;
    padding: 0 2px;
  }
`;

const NoResults = styled.p`
  font-size: ${({ theme }) => theme.typography.sizes.sm};
  color: ${({ theme }) => theme.colors.textMuted};
  text-align: center;
  padding: ${({ theme }) => theme.spacing.md};
  margin: 0;
`;

const StatusRegion = styled.div`
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
`;

export const SearchResults: React.FC<SearchResultsProps> = ({
  results,
  query = '',
  onSelectResult,
}) => {
  const { t } = useTranslation();
  const listRef = useRef<HTMLUListElement>(null);

  // GSAP fade-in animation for results
  useEffect(() => {
    if (listRef.current && results.length > 0) {
      const items = listRef.current.querySelectorAll('li');
      gsap.fromTo(
        items,
        { opacity: 0, y: 10 },
        {
          opacity: 1,
          y: 0,
          duration: 0.3,
          stagger: 0.05,
          ease: 'power2.out',
        }
      );
    }
  }, [results]);

  // Don't render if no query and no results
  if (results.length === 0 && !query.trim()) {
    return null;
  }

  return (
    <ResultsContainer>
      <StatusRegion role="status" aria-live="polite" aria-atomic="true">
        {results.length > 0
          ? t('chat.searchResults', { count: results.length })
          : query.trim()
            ? t('chat.noSearchResults')
            : ''}
      </StatusRegion>

      {results.length > 0 ? (
        <ResultList ref={listRef} role="list" aria-label={t('chat.searchResultsLabel')}>
          {results.map((result) => (
            <ResultItem
              key={`${result.chatId}-${result.messageContent.slice(0, 20)}`}
              role="listitem"
              tabIndex={0}
              onClick={() => onSelectResult(result.chatId, result.messageId)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectResult(result.chatId, result.messageId);
                }
              }}
            >
              <ChatTitle>{result.chatTitle}</ChatTitle>
              <MessageSnippet
                dangerouslySetInnerHTML={{ __html: result.highlight }}
              />
            </ResultItem>
          ))}
        </ResultList>
      ) : (
        query.trim() && <NoResults>{t('chat.noSearchResults')}</NoResults>
      )}
    </ResultsContainer>
  );
};
