import React from 'react';
import styled, { keyframes } from 'styled-components';
import { useTranslation } from 'react-i18next';
import { GlassCard, GlassButton } from '@/components/ui';
import { useUpdate } from '@/hooks/useUpdate';

const pulse = keyframes`
  0%, 100% { opacity: 1; }
  50% { opacity: 0.7; }
`;

const BannerCard = styled(GlassCard)<{ $accent?: boolean }>`
  margin-bottom: ${({ theme }) => theme.spacing.md};
  border: 1px solid ${({ $accent, theme }) =>
    $accent ? theme.colors.primary : theme.glass.border};
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.sm};
`;

const BannerRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: ${({ theme }) => theme.spacing.md};
  flex-wrap: wrap;
`;

const BannerText = styled.span`
  font-size: ${({ theme }) => theme.typography.sizes.sm};
  color: ${({ theme }) => theme.colors.text};
  line-height: 1.4;
`;

const ProgressBar = styled.div`
  width: 100%;
  height: 4px;
  background: ${({ theme }) => theme.glass.background};
  border-radius: 2px;
  overflow: hidden;
`;

const ProgressFill = styled.div<{ $percent: number }>`
  height: 100%;
  width: ${({ $percent }) => $percent}%;
  background: ${({ theme }) => theme.colors.primary};
  border-radius: 2px;
  transition: width 0.3s ease;
`;

const CheckingText = styled(BannerText)`
  animation: ${pulse} 1.5s ease-in-out infinite;
`;

export const UpdateBanner: React.FC = () => {
  const { t } = useTranslation();
  const {
    status,
    availableVersion,
    currentVersion,
    downloadPercent,
    downloadUpdate,
    installUpdate,
    checkForUpdates,
  } = useUpdate();

  if (status === 'not-available') return null;

  if (status === 'checking') {
    return (
      <BannerCard>
        <BannerRow>
          <CheckingText>{t('update.checking')}</CheckingText>
        </BannerRow>
      </BannerCard>
    );
  }

  if (status === 'available') {
    return (
      <BannerCard $accent>
        <BannerRow>
          <BannerText>
            {t('update.available', {
              newVersion: availableVersion,
              currentVersion: currentVersion ?? '?',
            })}
          </BannerText>
          <GlassButton variant="primary" size="sm" onClick={downloadUpdate}>
            {t('update.downloadNow')}
          </GlassButton>
        </BannerRow>
      </BannerCard>
    );
  }

  if (status === 'downloading') {
    return (
      <BannerCard>
        <BannerRow>
          <BannerText>
            {t('update.downloading', { percent: downloadPercent })}
          </BannerText>
        </BannerRow>
        <ProgressBar>
          <ProgressFill $percent={downloadPercent} />
        </ProgressBar>
      </BannerCard>
    );
  }

  if (status === 'downloaded') {
    return (
      <BannerCard $accent>
        <BannerRow>
          <BannerText>
            {t('update.readyToInstall', { version: availableVersion })}
          </BannerText>
          <GlassButton variant="primary" size="sm" onClick={installUpdate}>
            {t('update.installNow')}
          </GlassButton>
        </BannerRow>
      </BannerCard>
    );
  }

  if (status === 'error') {
    return (
      <BannerCard>
        <BannerRow>
          <BannerText>{t('update.error')}</BannerText>
          <GlassButton size="sm" onClick={checkForUpdates}>
            {t('update.retry')}
          </GlassButton>
        </BannerRow>
      </BannerCard>
    );
  }

  return null;
};
