import React, { useMemo, useState } from 'react';
import styled, { keyframes } from 'styled-components';
import { glassPanel } from '@/styles/glass';
import { useTranslation } from 'react-i18next';

interface AttachmentPreviewProps {
  files: File[];
  onRemove: (index: number) => void;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

const ScrollRow = styled.ul`
  display: flex;
  gap: ${({ theme }) => theme.spacing.sm};
  padding: ${({ theme }) => `${theme.spacing.xs} ${theme.spacing.md}`};
  overflow-x: auto;
  list-style: none;
  margin: 0;

  &::-webkit-scrollbar {
    height: 4px;
  }

  &::-webkit-scrollbar-thumb {
    background: ${({ theme }) => theme.colors.textMuted};
    border-radius: 2px;
  }
`;

const FileCard = styled.li`
  ${glassPanel}
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.xs};
  padding: ${({ theme }) => theme.spacing.xs};
  border-radius: ${({ theme }) => theme.borderRadius.sm};
  flex-shrink: 0;
  max-width: 200px;
`;

const shimmer = keyframes`
  0% { background-position: -200px 0; }
  100% { background-position: 200px 0; }
`;

const SkeletonBox = styled.div`
  width: 64px;
  height: 64px;
  border-radius: ${({ theme }) => theme.borderRadius.sm};
  background: linear-gradient(
    90deg,
    ${({ theme }) => theme.colors.surface} 25%,
    ${({ theme }) => theme.glass.backgroundHover} 50%,
    ${({ theme }) => theme.colors.surface} 75%
  );
  background-size: 400px 100%;
  animation: ${shimmer} 1.5s ease-in-out infinite;
`;

const SkeletonText = styled.div<{ $width?: string }>`
  height: 12px;
  width: ${({ $width }) => $width || '80px'};
  border-radius: 4px;
  background: linear-gradient(
    90deg,
    ${({ theme }) => theme.colors.surface} 25%,
    ${({ theme }) => theme.glass.backgroundHover} 50%,
    ${({ theme }) => theme.colors.surface} 75%
  );
  background-size: 400px 100%;
  animation: ${shimmer} 1.5s ease-in-out infinite;
`;

const Thumbnail = styled.img`
  width: 64px;
  height: 64px;
  object-fit: cover;
  border-radius: ${({ theme }) => theme.borderRadius.sm};
`;

const FileInfo = styled.div`
  display: flex;
  flex-direction: column;
  min-width: 0;
`;

const FileName = styled.span`
  font-size: ${({ theme }) => theme.typography.sizes.xs};
  color: ${({ theme }) => theme.colors.text};
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
`;

const FileSize = styled.span`
  font-size: ${({ theme }) => theme.typography.sizes.xs};
  color: ${({ theme }) => theme.colors.textMuted};
`;

const RemoveButton = styled.button`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  border-radius: ${({ theme }) => theme.borderRadius.full};
  border: none;
  background: ${({ theme }) => theme.colors.error}20;
  color: ${({ theme }) => theme.colors.error};
  cursor: pointer;
  flex-shrink: 0;
  padding: 0;
  transition: all ${({ theme }) => theme.transitions.fast};

  &:hover {
    background: ${({ theme }) => theme.colors.error}40;
  }

  &:focus-visible {
    outline: 2px solid ${({ theme }) => theme.colors.primary};
    outline-offset: 2px;
  }
`;

const FileIconSvg: React.FC = () => (
  <svg
    data-testid="file-icon"
    width="32"
    height="32"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.5"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
    <polyline points="14 2 14 8 20 8" />
  </svg>
);

const CloseIcon: React.FC = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
    <line x1="18" y1="6" x2="6" y2="18" />
    <line x1="6" y1="6" x2="18" y2="18" />
  </svg>
);

interface FileItemProps {
  file: File;
  index: number;
  onRemove: (index: number) => void;
}

const FileItem: React.FC<FileItemProps> = ({ file, index, onRemove }) => {
  const { t } = useTranslation();
  const isImage = file.type.startsWith('image/');
  const [imageLoaded, setImageLoaded] = useState(false);

  const previewUrl = useMemo(() => {
    if (isImage) {
      try {
        return URL.createObjectURL(file);
      } catch {
        return null;
      }
    }
    return null;
  }, [file, isImage]);

  const showSkeleton = isImage && previewUrl && !imageLoaded;

  return (
    <FileCard>
      {showSkeleton && <SkeletonBox />}
      {previewUrl ? (
        <Thumbnail
          src={previewUrl}
          alt={file.name}
          onLoad={() => setImageLoaded(true)}
          style={showSkeleton ? { display: 'none' } : undefined}
        />
      ) : (
        <FileIconSvg />
      )}
      {showSkeleton ? (
        <FileInfo>
          <SkeletonText $width="90px" />
          <SkeletonText $width="50px" />
        </FileInfo>
      ) : (
        <FileInfo>
          <FileName>{file.name}</FileName>
          <FileSize>{formatFileSize(file.size)}</FileSize>
        </FileInfo>
      )}
      <RemoveButton
        type="button"
        aria-label={`${t('chat.removeAttachment')} ${file.name}`}
        onClick={() => onRemove(index)}
      >
        <CloseIcon />
      </RemoveButton>
    </FileCard>
  );
};

export const AttachmentPreview: React.FC<AttachmentPreviewProps> = ({
  files,
  onRemove,
}) => {
  if (files.length === 0) return null;

  return (
    <ScrollRow role="list">
      {files.map((file, index) => (
        <FileItem
          key={`${file.name}-${file.size}-${index}`}
          file={file}
          index={index}
          onRemove={onRemove}
        />
      ))}
    </ScrollRow>
  );
};
