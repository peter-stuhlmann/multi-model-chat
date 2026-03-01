import React, { useRef, useEffect } from 'react';
import styled from 'styled-components';
import { useSettingsStore } from '@/stores/settingsStore';
import { useTheme } from '@/hooks/useTheme';
import { BackgroundScene } from '@/three/BackgroundScene';

const Container = styled.div`
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  z-index: -1;
  pointer-events: none;
`;

export const ThreeBackground: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<BackgroundScene | null>(null);
  const threeBackground = useSettingsStore((s) => s.threeBackground);
  const { resolvedTheme } = useTheme();

  // Check prefers-reduced-motion
  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  useEffect(() => {
    const container = containerRef.current;
    if (!container || !threeBackground || prefersReducedMotion) return;

    try {
      const scene = new BackgroundScene(container, resolvedTheme);
      sceneRef.current = scene;

      const resizeObserver = new ResizeObserver((entries) => {
        for (const entry of entries) {
          const { width, height } = entry.contentRect;
          if (width > 0 && height > 0) {
            scene.resize(width, height);
          }
        }
      });
      resizeObserver.observe(container);

      return () => {
        resizeObserver.disconnect();
        scene.dispose();
        sceneRef.current = null;
      };
    } catch {
      // WebGL not available — silently skip
      return;
    }
  }, [threeBackground, prefersReducedMotion]);

  // Update theme when it changes
  useEffect(() => {
    sceneRef.current?.setTheme(resolvedTheme);
  }, [resolvedTheme]);

  if (!threeBackground || prefersReducedMotion) return null;

  return <Container ref={containerRef} data-testid="three-background" />;
};
