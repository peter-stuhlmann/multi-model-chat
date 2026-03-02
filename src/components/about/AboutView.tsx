import React, { useRef, useEffect } from 'react';
import styled, { keyframes } from 'styled-components';
import { useTranslation } from 'react-i18next';
import gsap from 'gsap';
import { GlassCard } from '@/components/ui';
import { glassButton } from '@/styles/glass';
import { useUpdateStore } from '@/stores/updateStore';

const GITHUB_URL = 'https://github.com/peter-stuhlmann/multi-model-chat';
const PAYPAL_URL = 'https://paypal.me/peteraroundtheworld';
const AUTHOR = 'Peter R. Stuhlmann';
const LICENSE = 'MIT';

interface ChangelogEntry {
  version: string;
  date: string;
  changeKeys: string[];
}

const changelog: ChangelogEntry[] = [
  {
    version: '0.1.0',
    date: '2026-03-02',
    changeKeys: [
      'about.changelog010_initial',
      'about.changelog010_chat',
      'about.changelog010_export',
      'about.changelog010_dashboard',
      'about.changelog010_lock',
      'about.changelog010_i18n',
      'about.changelog010_theme',
    ],
  },
];

/* ------------------------------------------------------------------ */
/*  Styled                                                             */
/* ------------------------------------------------------------------ */

const Container = styled.div`
  max-width: 700px;
  margin: 0 auto;
  padding: ${({ theme }) => theme.spacing.lg};
  overflow-y: auto;
  height: 100%;

  @media (max-width: ${({ theme }) => theme.breakpoints.sm}) {
    padding: ${({ theme }) => theme.spacing.md};
  }
`;

const Header = styled.div`
  text-align: center;
  margin-bottom: ${({ theme }) => theme.spacing.lg};
`;

const AppName = styled.h1`
  font-size: ${({ theme }) => theme.typography.sizes.h1};
  font-weight: ${({ theme }) => theme.typography.weights.bold};
  color: ${({ theme }) => theme.colors.text};
  margin: 0 0 ${({ theme }) => theme.spacing.xs};
`;

const VersionBadge = styled.span`
  display: inline-block;
  padding: 2px 10px;
  border-radius: ${({ theme }) => theme.borderRadius.full};
  background: ${({ theme }) => theme.colors.primary}22;
  color: ${({ theme }) => theme.colors.primary};
  font-size: ${({ theme }) => theme.typography.sizes.sm};
  font-weight: ${({ theme }) => theme.typography.weights.medium};
`;

const VibeLineWrapper = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  color: ${({ theme }) => theme.colors.textSecondary};
  font-size: ${({ theme }) => theme.typography.sizes.md};
  margin: ${({ theme }) => theme.spacing.sm} 0 0;
  flex-wrap: wrap;
`;

const fadeSwap = keyframes`
  0%, 28% { opacity: 1; transform: scale(1); }
  33%, 95% { opacity: 0; transform: scale(0.6); }
  100% { opacity: 1; transform: scale(1); }
`;

const IconSlot = styled.span<{ $index: number }>`
  display: inline-flex;
  position: absolute;
  animation: ${fadeSwap} 3s ease-in-out infinite;
  animation-delay: ${({ $index }) => $index * -1}s;
`;

const VibeIconContainer = styled.span`
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
`;

const LinksRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  gap: ${({ theme }) => theme.spacing.md};
  margin-bottom: ${({ theme }) => theme.spacing.lg};
  flex-wrap: wrap;
`;

const LinkButton = styled.button`
  ${glassButton}
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: ${({ theme }) => theme.typography.sizes.sm};
  color: ${({ theme }) => theme.colors.text};
  text-decoration: none;
  border-radius: ${({ theme }) => theme.borderRadius.md};
`;

const LicenseBadge = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: ${({ theme }) => `${theme.spacing.sm} ${theme.spacing.md}`};
  font-size: ${({ theme }) => theme.typography.sizes.sm};
  color: ${({ theme }) => theme.colors.textSecondary};
`;

const SectionTitle = styled.h2`
  font-size: ${({ theme }) => theme.typography.sizes.lg};
  font-weight: ${({ theme }) => theme.typography.weights.semibold};
  color: ${({ theme }) => theme.colors.text};
  margin: 0 0 ${({ theme }) => theme.spacing.sm};
`;

const ChangelogCard = styled(GlassCard)`
  margin-bottom: ${({ theme }) => theme.spacing.md};
  position: relative;
  padding-inline-start: ${({ theme }) => theme.spacing.lg};
`;

const Timeline = styled.div`
  position: relative;

  &::before {
    content: '';
    position: absolute;
    inset-inline-start: 0;
    top: 8px;
    bottom: 8px;
    width: 2px;
    background: ${({ theme }) => theme.colors.primary}44;
    border-radius: 1px;
  }
`;

const TimelineItem = styled.div`
  position: relative;
  padding-inline-start: 24px;
  padding-bottom: ${({ theme }) => theme.spacing.md};

  &:last-child {
    padding-bottom: 0;
  }
`;

const TimelineDot = styled.div`
  position: absolute;
  inset-inline-start: -5px;
  top: 6px;
  width: 12px;
  height: 12px;
  border-radius: 50%;
  background: ${({ theme }) => theme.colors.primary};
  border: 2px solid ${({ theme }) => theme.colors.surface};
`;

const EntryHeader = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.sm};
  margin-bottom: ${({ theme }) => theme.spacing.xs};
`;

const EntryVersion = styled.span`
  font-weight: ${({ theme }) => theme.typography.weights.semibold};
  color: ${({ theme }) => theme.colors.text};
  font-size: ${({ theme }) => theme.typography.sizes.md};
`;

const EntryDate = styled.span`
  color: ${({ theme }) => theme.colors.textMuted};
  font-size: ${({ theme }) => theme.typography.sizes.sm};
`;

const ChangeList = styled.ul`
  margin: 0;
  padding-inline-start: 18px;
  list-style: disc;
`;

const ChangeItem = styled.li`
  color: ${({ theme }) => theme.colors.textSecondary};
  font-size: ${({ theme }) => theme.typography.sizes.sm};
  line-height: 1.6;
`;

/* ------------------------------------------------------------------ */
/*  Icons                                                              */
/* ------------------------------------------------------------------ */

const ExternalLinkIcon: React.FC = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6" />
    <polyline points="15 3 21 3 21 9" />
    <line x1="10" y1="14" x2="21" y2="3" />
  </svg>
);

const ScaleIcon: React.FC = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
    <circle cx="12" cy="12" r="3" />
  </svg>
);

{/* Coca-Cola contour bottle — hand-drawn silhouette, classic hobbleskirt shape */}
const ColaIcon: React.FC = () => (
  <svg width="18" height="18" viewBox="0 0 32 64" fill="currentColor">
    <path d="M11 0h10v2H11zM10 2h12v3H10zM11 5h10l.5 1c.3.8.5 1.8.5 3v2c0 1.2.8 2.5 2 4s2.5 3.5 3 6c.3 1.5.5 3 .5 4.5 0 2-.5 3.5-1.5 5-1.2 1.8-2 3-2 4.5v1c0 1.5.8 3 2 4.5 1 1.3 1.5 2.5 1.5 4v5c0 2-1 4-3 5-.8.5-2 .8-3.5 1h-9c-1.5-.2-2.7-.5-3.5-1-2-1-3-3-3-5v-5c0-1.5.5-2.7 1.5-4 1.2-1.5 2-3 2-4.5v-1c0-1.5-.8-2.7-2-4.5-1-1.5-1.5-3-1.5-5 0-1.5.2-3 .5-4.5.5-2.5 1.8-4.5 3-6s2-2.8 2-4V9c0-1.2.2-2.2.5-3l.5-1z" />
  </svg>
);

{/* Cannabis leaf — SVG Repo #89591 (CC0 Public Domain), viewBox 0 0 499.8 499.8 */}
const LeafIcon: React.FC = () => (
  <svg width="18" height="18" viewBox="0 0 499.8 499.8" fill="currentColor">
    <path d="M477.16 292.045s-62.848-4.221-125.061 22.069c11.664-13.634 23.084-28.804 33.416-45.603 51.428-83.723 56.047-174.385 56.047-174.385s-78.774 45.1-130.221 128.822c-7.563 12.3-13.99 24.738-19.668 37.029 3.467-20.557 5.744-42.617 5.744-65.72C297.417 86.977 249.892 0 249.892 0s-47.506 86.977-47.506 194.259c0 23.102 2.279 45.163 5.742 65.713-5.68-12.293-12.123-24.723-19.67-37.023C137.017 139.227 58.238 94.127 58.238 94.127s4.623 90.662 56.05 174.385c10.329 16.799 21.75 31.969 33.416 45.603C85.472 287.824 22.64 292.045 22.64 292.045s37.99 47.329 100.418 73.905c23.818 10.137 47.734 15.764 68.231 18.881-9.681.716-19.997 2.132-30.503 4.71-45.443 11.111-77.006 38.909-77.006 38.909s42.105 9.768 87.561-1.351c29.467-7.217 52.928-21.347 65.893-30.448l-10.852 86.821c-.506 4.125.635 8.272 3.157 11.404 2.522 3.125 6.147 4.923 9.974 4.923h20.791c3.826 0 7.451-1.798 9.975-4.923 2.522-3.132 3.66-7.279 3.156-11.404l-10.852-86.814c12.967 9.103 36.426 23.225 65.875 30.441 45.457 11.118 87.561 1.351 87.561 1.351s-31.564-27.798-77.002-38.909c-10.512-2.578-20.828-3.994-30.508-4.71 20.504-3.117 44.42-8.744 68.238-18.881 62.432-26.576 100.418-73.905 100.418-73.905z" />
  </svg>
);

const HeartIcon: React.FC = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" stroke="none">
    <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
  </svg>
);

const DonateWrapper = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.sm};
  margin-top: ${({ theme }) => theme.spacing.xl};
  padding: ${({ theme }) => theme.spacing.md} 0;
  opacity: 0.65;
  transition: opacity 0.2s;

  &:hover {
    opacity: 1;
  }
`;

const DonateText = styled.span`
  font-size: ${({ theme }) => theme.typography.sizes.sm};
  color: ${({ theme }) => theme.colors.textMuted};
`;

const DonateButton = styled.button`
  ${glassButton}
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: ${({ theme }) => theme.typography.sizes.sm};
  color: ${({ theme }) => theme.colors.textSecondary};
  border-radius: ${({ theme }) => theme.borderRadius.md};
`;

const PayPalIcon: React.FC = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
    <path d="M7.076 21.337H2.47a.641.641 0 01-.633-.74L4.944 2.23A.772.772 0 015.706 1.6h6.574c2.181 0 3.79.568 4.786 1.69.928 1.048 1.28 2.536.99 4.424-.023.15-.05.299-.08.447a7.585 7.585 0 01-.36 1.279c-.96 2.606-3.21 3.88-6.334 3.88h-1.44a.772.772 0 00-.762.632l-.929 5.89a.641.641 0 01-.633.545h-.002l-.64-.05z" fill="#003087" />
    <path d="M19.429 7.865c-.01.064-.02.129-.033.194-.96 4.934-4.24 6.641-8.43 6.641H9.287a1.036 1.036 0 00-1.024.877l-.876 5.554-.248 1.572a.545.545 0 00.539.631h3.783c.45 0 .832-.327.903-.77l.037-.193.716-4.538.046-.25a.91.91 0 01.898-.77h.567c3.665 0 6.531-1.489 7.37-5.795.35-1.8.169-3.303-.757-4.357a3.629 3.629 0 00-1.041-.796z" fill="#0070E0" />
    <path d="M18.332 7.418a7.888 7.888 0 00-.973-.216 12.376 12.376 0 00-1.968-.143h-5.97a.91.91 0 00-.898.77l-1.272 8.063-.037.235a1.036 1.036 0 011.024-.877h2.132c4.19 0 7.47-1.703 8.43-6.627.028-.146.053-.288.074-.427a4.86 4.86 0 00-.542-.278z" fill="#003087" />
  </svg>
);

/* ------------------------------------------------------------------ */
/*  Component                                                          */
/* ------------------------------------------------------------------ */

export const AboutView: React.FC = () => {
  const { t } = useTranslation();
  const currentVersion = useUpdateStore((s) => s.currentVersion) ?? '0.1.0';
  const timelineRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const items = timelineRef.current?.querySelectorAll('.changelog-item');
    if (!items?.length) return;
    gsap.fromTo(
      items,
      { opacity: 0, y: 30 },
      { opacity: 1, y: 0, duration: 0.5, stagger: 0.08, ease: 'power2.out' },
    );
  }, []);

  return (
    <Container>
      <Header>
        <AppName>{t('app.title')}</AppName>
        <VersionBadge>v{currentVersion}</VersionBadge>
        <VibeLineWrapper>
          <span>Vibe coded von {AUTHOR} mit</span>
          <VibeIconContainer>
            <IconSlot $index={0}><ColaIcon /></IconSlot>
            <IconSlot $index={1}><LeafIcon /></IconSlot>
            <IconSlot $index={2}><HeartIcon /></IconSlot>
          </VibeIconContainer>
          <span>und Claude Code in Berlin</span>
        </VibeLineWrapper>
      </Header>

      <LinksRow>
        <LinkButton onClick={() => window.electronAPI?.openExternal(GITHUB_URL)}>
          {t('about.viewOnGithub')}
          <ExternalLinkIcon />
        </LinkButton>
        <LicenseBadge>
          <ScaleIcon />
          {t('about.license')}: {LICENSE}
        </LicenseBadge>
      </LinksRow>

      <SectionTitle>{t('about.changelog')}</SectionTitle>
      <ChangelogCard>
        <Timeline ref={timelineRef}>
          {changelog.map((entry) => (
            <TimelineItem key={entry.version} className="changelog-item">
              <TimelineDot />
              <EntryHeader>
                <EntryVersion>v{entry.version}</EntryVersion>
                <EntryDate>{entry.date}</EntryDate>
              </EntryHeader>
              <ChangeList>
                {entry.changeKeys.map((key, i) => (
                  <ChangeItem key={i}>{t(key)}</ChangeItem>
                ))}
              </ChangeList>
            </TimelineItem>
          ))}
        </Timeline>
      </ChangelogCard>

      <DonateWrapper>
        <DonateText>{t('about.donateHint')}</DonateText>
        <DonateButton onClick={() => window.electronAPI?.openExternal(PAYPAL_URL)}>
          <PayPalIcon />
          PayPal
        </DonateButton>
      </DonateWrapper>
    </Container>
  );
};
