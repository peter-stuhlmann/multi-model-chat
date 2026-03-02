import React, { useState, useMemo, useCallback, useRef, useEffect } from 'react';
import styled from 'styled-components';
import { useTranslation } from 'react-i18next';
import { glassPanel } from '@/styles/glass';
import { useChatStore, type MessageAttachment } from '@/stores/chatStore';
import { Lightbox } from '@/components/chat/Lightbox';

const ITEMS_PER_PAGE = 30;
const TARGET_ROW_HEIGHT = 200;
const GAP = 4;

type MediaFilter = 'all' | 'images' | 'audio';

interface MediaItem {
  attachment: MessageAttachment;
  chatId: string;
  messageId: string;
  createdAt: number;
}

const Container = styled.div`
  display: flex;
  flex-direction: column;
  height: 100%;
  overflow: hidden;
`;

const Header = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: ${({ theme }) => theme.spacing.md};
  flex-shrink: 0;
`;

const Title = styled.h2`
  margin: 0;
  font-size: ${({ theme }) => theme.typography.sizes.lg};
  font-weight: ${({ theme }) => theme.typography.weights.semibold};
  color: ${({ theme }) => theme.colors.text};
  font-family: ${({ theme }) => theme.typography.fontFamily};
`;

const FilterBar = styled.div`
  display: flex;
  gap: 6px;
`;

const FilterChip = styled.button<{ $active: boolean }>`
  padding: 4px 12px;
  border-radius: 9999px;
  border: 1px solid ${({ $active, theme }) =>
    $active ? theme.colors.primary : theme.glass.border};
  background: ${({ $active, theme }) =>
    $active ? theme.colors.primary + '20' : 'transparent'};
  color: ${({ $active, theme }) =>
    $active ? theme.colors.primary : theme.colors.textSecondary};
  font-family: ${({ theme }) => theme.typography.fontFamily};
  font-size: ${({ theme }) => theme.typography.sizes.xs};
  font-weight: 600;
  cursor: pointer;
  transition: all 120ms;

  &:hover {
    background: ${({ theme }) => theme.colors.primary}15;
  }
`;

const GalleryScroll = styled.div`
  flex: 1;
  overflow-y: auto;
  padding: ${({ theme }) => `0 ${theme.spacing.md} ${theme.spacing.md}`};
`;

const GalleryRow = styled.div`
  display: flex;
  gap: ${GAP}px;
  margin-bottom: ${GAP}px;
`;

const Thumb = styled.button`
  border: none;
  padding: 0;
  cursor: pointer;
  border-radius: ${({ theme }) => theme.borderRadius.sm};
  overflow: hidden;
  transition: opacity 150ms;

  &:hover { opacity: 0.85; }

  img {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
`;

const AudioThumb = styled.button`
  ${glassPanel}
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  border: none;
  color: ${({ theme }) => theme.colors.textSecondary};
  font-size: ${({ theme }) => theme.typography.sizes.xs};
  font-family: ${({ theme }) => theme.typography.fontFamily};
  gap: 6px;

  &:hover {
    background: ${({ theme }) => theme.glass.backgroundHover};
  }
`;

const PaginationBar = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  gap: ${({ theme }) => theme.spacing.sm};
  padding: ${({ theme }) => theme.spacing.md};
  flex-shrink: 0;
  border-top: 1px solid ${({ theme }) => theme.glass.border};
  font-family: ${({ theme }) => theme.typography.fontFamily};
  font-size: ${({ theme }) => theme.typography.sizes.sm};
  color: ${({ theme }) => theme.colors.textSecondary};
`;

const PageButton = styled.button`
  ${glassPanel}
  padding: 4px 12px;
  border-radius: ${({ theme }) => theme.borderRadius.md};
  cursor: pointer;
  color: ${({ theme }) => theme.colors.text};
  font-family: ${({ theme }) => theme.typography.fontFamily};
  font-size: ${({ theme }) => theme.typography.sizes.sm};

  &:disabled {
    opacity: 0.3;
    cursor: not-allowed;
  }

  &:hover:not(:disabled) {
    background: ${({ theme }) => theme.glass.backgroundHover};
  }
`;

const EmptyState = styled.div`
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  color: ${({ theme }) => theme.colors.textMuted};
  font-size: ${({ theme }) => theme.typography.sizes.lg};
  font-family: ${({ theme }) => theme.typography.fontFamily};
`;

export const MediaPoolView: React.FC = () => {
  const { t } = useTranslation();
  const messages = useChatStore((s) => s.messages);
  const [filter, setFilter] = useState<MediaFilter>('all');
  const [page, setPage] = useState(0);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const galleryRef = useRef<HTMLDivElement>(null);
  const [containerWidth, setContainerWidth] = useState(800);

  // Collect all generated media from messages
  const allMedia = useMemo(() => {
    const items: MediaItem[] = [];
    for (const msg of messages) {
      if (!msg.attachments) continue;
      for (const att of msg.attachments) {
        if (!att.generated) continue;
        items.push({
          attachment: att,
          chatId: msg.chatId,
          messageId: msg.id,
          createdAt: msg.createdAt,
        });
      }
    }
    items.sort((a, b) => b.createdAt - a.createdAt);
    return items;
  }, [messages]);

  // Filter
  const filteredMedia = useMemo(() => {
    if (filter === 'images') return allMedia.filter((m) => m.attachment.mimeType.startsWith('image/'));
    if (filter === 'audio') return allMedia.filter((m) => m.attachment.mimeType.startsWith('audio/'));
    return allMedia;
  }, [allMedia, filter]);

  // Pagination
  const totalPages = Math.max(1, Math.ceil(filteredMedia.length / ITEMS_PER_PAGE));
  const pageItems = filteredMedia.slice(page * ITEMS_PER_PAGE, (page + 1) * ITEMS_PER_PAGE);

  // Image items only (for lightbox)
  const imageItems = pageItems.filter((m) => m.attachment.mimeType.startsWith('image/'));

  // Observe container width for justified layout
  useEffect(() => {
    const el = galleryRef.current;
    if (!el) return;
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        setContainerWidth(entry.contentRect.width);
      }
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Justified layout: pack images into rows
  const rows = useMemo(() => {
    const result: { item: MediaItem; width: number; height: number }[][] = [];
    let currentRow: { item: MediaItem; width: number; height: number }[] = [];
    let rowWidth = 0;
    const availableWidth = containerWidth;

    for (const item of pageItems) {
      const isImage = item.attachment.mimeType.startsWith('image/');
      const aspectRatio = isImage ? 1 : 2;
      const itemWidth = TARGET_ROW_HEIGHT * aspectRatio;

      currentRow.push({ item, width: itemWidth, height: TARGET_ROW_HEIGHT });
      rowWidth += itemWidth + (currentRow.length > 1 ? GAP : 0);

      if (rowWidth >= availableWidth) {
        const totalGap = (currentRow.length - 1) * GAP;
        const scale = (availableWidth - totalGap) / (rowWidth - totalGap);
        const scaledHeight = Math.floor(TARGET_ROW_HEIGHT * scale);
        result.push(currentRow.map((r) => ({
          ...r,
          width: Math.floor(r.width * scale),
          height: scaledHeight,
        })));
        currentRow = [];
        rowWidth = 0;
      }
    }
    if (currentRow.length > 0) {
      result.push(currentRow);
    }
    return result;
  }, [pageItems, containerWidth]);

  const handlePageChange = useCallback((newPage: number) => {
    setPage(Math.max(0, Math.min(newPage, totalPages - 1)));
  }, [totalPages]);

  // Reset page on filter change
  useEffect(() => { setPage(0); }, [filter]);

  return (
    <Container>
      <Header>
        <Title>{t('media.title')}</Title>
        <FilterBar>
          <FilterChip $active={filter === 'all'} onClick={() => setFilter('all')}>
            {t('media.all')}
          </FilterChip>
          <FilterChip $active={filter === 'images'} onClick={() => setFilter('images')}>
            {t('media.images')}
          </FilterChip>
          <FilterChip $active={filter === 'audio'} onClick={() => setFilter('audio')}>
            {t('media.audio')}
          </FilterChip>
        </FilterBar>
      </Header>

      {filteredMedia.length === 0 ? (
        <EmptyState>{t('media.noMedia')}</EmptyState>
      ) : (
        <GalleryScroll ref={galleryRef}>
          {rows.map((row, rowIndex) => (
            <GalleryRow key={rowIndex}>
              {row.map(({ item, width, height }) => {
                const isImage = item.attachment.mimeType.startsWith('image/');
                if (isImage) {
                  const imgIdx = imageItems.findIndex((i) => i.attachment.id === item.attachment.id);
                  return (
                    <Thumb
                      key={item.attachment.id}
                      style={{ width, height }}
                      onClick={() => setLightboxIndex(imgIdx)}
                    >
                      <img
                        src={item.attachment.dataUrl}
                        alt={item.attachment.filename}
                        loading="lazy"
                      />
                    </Thumb>
                  );
                }
                return (
                  <AudioThumb
                    key={item.attachment.id}
                    style={{ width, height }}
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M9 18V5l12-2v13" />
                      <circle cx="6" cy="18" r="3" />
                      <circle cx="18" cy="16" r="3" />
                    </svg>
                    {item.attachment.filename}
                  </AudioThumb>
                );
              })}
            </GalleryRow>
          ))}
        </GalleryScroll>
      )}

      {totalPages > 1 && (
        <PaginationBar>
          <PageButton disabled={page === 0} onClick={() => handlePageChange(page - 1)}>
            ←
          </PageButton>
          <span>{t('media.page', { current: page + 1, total: totalPages })}</span>
          <PageButton disabled={page >= totalPages - 1} onClick={() => handlePageChange(page + 1)}>
            →
          </PageButton>
        </PaginationBar>
      )}

      {lightboxIndex !== null && (
        <Lightbox
          attachments={imageItems.map((i) => i.attachment)}
          initialIndex={lightboxIndex}
          onClose={() => setLightboxIndex(null)}
        />
      )}
    </Container>
  );
};
