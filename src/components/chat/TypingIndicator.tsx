import React, { useRef, useEffect } from 'react';
import styled from 'styled-components';
import { glassPanel } from '@/styles/glass';
import gsap from 'gsap';

const IndicatorWrapper = styled.div`
  display: flex;
  justify-content: flex-start;
  padding: ${({ theme }) => `${theme.spacing.xs} ${theme.spacing.md}`};
`;

const DotsContainer = styled.div`
  ${glassPanel}
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: ${({ theme }) => `${theme.spacing.sm} ${theme.spacing.md}`};
  border-radius: ${({ theme }) => theme.borderRadius.lg};
  border-bottom-left-radius: ${({ theme }) => theme.spacing.xs};
`;

const Dot = styled.span`
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: ${({ theme }) => theme.colors.textMuted};
`;

const SrOnly = styled.span`
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border-width: 0;
`;

export const TypingIndicator: React.FC = () => {
  const dot1Ref = useRef<HTMLSpanElement>(null);
  const dot2Ref = useRef<HTMLSpanElement>(null);
  const dot3Ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const dots = [dot1Ref.current, dot2Ref.current, dot3Ref.current];
    if (dots.some((d) => !d)) return;

    const tl = gsap.timeline({ repeat: -1 });

    dots.forEach((dot, i) => {
      tl.to(
        dot,
        {
          y: -6,
          duration: 0.3,
          ease: 'power2.out',
        },
        i * 0.15
      ).to(
        dot,
        {
          y: 0,
          duration: 0.3,
          ease: 'power2.in',
        },
        i * 0.15 + 0.3
      );
    });

    return () => {
      tl.kill();
    };
  }, []);

  return (
    <IndicatorWrapper aria-live="polite">
      <DotsContainer>
        <Dot ref={dot1Ref} />
        <Dot ref={dot2Ref} />
        <Dot ref={dot3Ref} />
      </DotsContainer>
      <SrOnly>AI is typing...</SrOnly>
    </IndicatorWrapper>
  );
};
