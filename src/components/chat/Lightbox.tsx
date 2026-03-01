import React, { useEffect, useCallback, useState } from 'react';
import { createPortal } from 'react-dom';
import styled from 'styled-components';
import type { MessageAttachment } from '@/stores/chatStore';

interface LightboxProps {
  attachments: MessageAttachment[];
  initialIndex: number;
  onClose: () => void;
}

const Backdrop = styled.div`
  position: fixed;
  inset: 0;
  z-index: ${({ theme }) => theme.zIndex.modal + 50};
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(0, 0, 0, 0.85);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
`;

const ImageContainer = styled.div`
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  max-width: 90vw;
  max-height: 85vh;
`;

const LightboxImage = styled.img`
  max-width: 90vw;
  max-height: 85vh;
  object-fit: contain;
  border-radius: ${({ theme }) => theme.borderRadius.sm};
  box-shadow: 0 16px 64px rgba(0, 0, 0, 0.5);
  user-select: none;
`;

const NavButton = styled.button`
  position: fixed;
  top: 50%;
  transform: translateY(-50%);
  display: flex;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 44px;
  border-radius: ${({ theme }) => theme.borderRadius.full};
  border: none;
  background: rgba(255, 255, 255, 0.15);
  color: white;
  cursor: pointer;
  transition: background 150ms;
  z-index: 1;

  &:hover {
    background: rgba(255, 255, 255, 0.3);
  }
`;

const PrevButton = styled(NavButton)`
  left: 16px;
`;

const NextButton = styled(NavButton)`
  right: 16px;
`;

const CloseButton = styled.button`
  position: fixed;
  top: 16px;
  right: 16px;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  border-radius: ${({ theme }) => theme.borderRadius.full};
  border: none;
  background: rgba(255, 255, 255, 0.15);
  color: white;
  cursor: pointer;
  transition: background 150ms;
  z-index: 1;

  &:hover {
    background: rgba(255, 255, 255, 0.3);
  }
`;

const Caption = styled.div`
  position: fixed;
  bottom: 24px;
  left: 50%;
  transform: translateX(-50%);
  color: rgba(255, 255, 255, 0.8);
  font-size: ${({ theme }) => theme.typography.sizes.sm};
  text-align: center;
  white-space: nowrap;
`;

const Counter = styled.span`
  color: rgba(255, 255, 255, 0.5);
  margin-inline-start: 12px;
`;

export const Lightbox: React.FC<LightboxProps> = ({ attachments, initialIndex, onClose }) => {
  const [index, setIndex] = useState(initialIndex);
  const images = attachments.filter((a) => a.mimeType.startsWith('image/'));
  const current = images[index];

  const goPrev = useCallback(() => {
    setIndex((i) => (i > 0 ? i - 1 : images.length - 1));
  }, [images.length]);

  const goNext = useCallback(() => {
    setIndex((i) => (i < images.length - 1 ? i + 1 : 0));
  }, [images.length]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft') goPrev();
      if (e.key === 'ArrowRight') goNext();
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [onClose, goPrev, goNext]);

  if (!current) return null;

  return createPortal(
    <Backdrop onClick={(e) => e.target === e.currentTarget && onClose()} data-testid="lightbox">
      <CloseButton onClick={onClose} aria-label="Close">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <line x1="18" y1="6" x2="6" y2="18" />
          <line x1="6" y1="6" x2="18" y2="18" />
        </svg>
      </CloseButton>

      {images.length > 1 && (
        <>
          <PrevButton onClick={goPrev} aria-label="Previous">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <polyline points="15 18 9 12 15 6" />
            </svg>
          </PrevButton>
          <NextButton onClick={goNext} aria-label="Next">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <polyline points="9 6 15 12 9 18" />
            </svg>
          </NextButton>
        </>
      )}

      <ImageContainer>
        <LightboxImage src={current.dataUrl} alt={current.filename} />
      </ImageContainer>

      <Caption>
        {current.filename}
        {images.length > 1 && <Counter>{index + 1} / {images.length}</Counter>}
      </Caption>
    </Backdrop>,
    document.body,
  );
};
