import React, { useRef, useEffect, useState } from 'react';
import styled from 'styled-components';
import { useTranslation } from 'react-i18next';
import { glassCard } from '@/styles/glass';
import { GlassInput } from '@/components/ui/GlassInput';
import { GlassButton } from '@/components/ui/GlassButton';
import { PinInput } from './PinInput';
import type { AuthMethod } from '@/stores/settingsStore';

interface LockScreenProps {
  onUnlock: (credential: string) => void;
  method: AuthMethod;
  error?: string;
}

const Overlay = styled.div`
  position: fixed;
  top: 0;
  left: 0;
  width: 100vw;
  height: 100vh;
  z-index: ${({ theme }) => theme.zIndex.lock};
  display: flex;
  align-items: center;
  justify-content: center;
  background: ${({ theme }) => theme.colors.background};
`;

const ThreeContainer = styled.div`
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  z-index: 0;
  pointer-events: none;
`;

const Card = styled.div`
  ${glassCard}
  position: relative;
  z-index: 1;
  width: 100%;
  max-width: 360px;
  padding: ${({ theme }) => theme.spacing.xl};
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.lg};
`;

const LockIcon = styled.div`
  font-size: 2.5rem;
  line-height: 1;
  user-select: none;
`;

const Title = styled.h2`
  font-size: ${({ theme }) => theme.typography.sizes.xl};
  font-weight: ${({ theme }) => theme.typography.weights.semibold};
  color: ${({ theme }) => theme.colors.text};
  margin: 0;
`;

const ErrorMessage = styled.div`
  color: ${({ theme }) => theme.colors.error};
  font-size: ${({ theme }) => theme.typography.sizes.sm};
  text-align: center;
`;

const FormWrapper = styled.div`
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.md};
  align-items: center;
`;

export const LockScreen: React.FC<LockScreenProps> = ({
  onUnlock,
  method,
  error,
}) => {
  const { t } = useTranslation();
  const threeContainerRef = useRef<HTMLDivElement>(null);
  const PIN_LENGTH = 4;
  const [pin, setPin] = useState('');
  const [password, setPassword] = useState('');
  const [biometricError, setBiometricError] = useState<string | null>(null);
  const [biometricAttempted, setBiometricAttempted] = useState(false);

  // Auto-unlock when PIN is fully entered
  useEffect(() => {
    if (method === 'pin' && pin.length === PIN_LENGTH) {
      onUnlock(pin);
    }
  }, [pin, method, onUnlock]);

  // Auto-attempt biometric verification on mount
  useEffect(() => {
    if (method !== 'biometric' || biometricAttempted) return;
    setBiometricAttempted(true);
    attemptBiometric();
  }, [method, biometricAttempted]);

  const attemptBiometric = async () => {
    setBiometricError(null);
    if (!window.electronAPI) {
      setBiometricError('Biometric authentication is not available');
      return;
    }
    try {
      const result = await window.electronAPI.authBiometricVerify();
      if (result && typeof result === 'object' && 'success' in result) {
        if ((result as { success: boolean }).success) {
          onUnlock('biometric-verified');
        } else {
          setBiometricError(
            (result as { error?: string }).error || t('lock.wrongCredential')
          );
        }
      }
    } catch {
      setBiometricError(t('lock.wrongCredential'));
    }
  };

  // Initialize Three.js LockScene (only in browser with WebGL)
  useEffect(() => {
    const container = threeContainerRef.current;
    if (!container) return;

    let scene: { dispose: () => void } | null = null;

    // Dynamically import to avoid issues in test environments
    import('@/three/LockScene')
      .then(({ LockScene }) => {
        try {
          scene = new LockScene(container);
        } catch {
          // WebGL not available
        }
      })
      .catch(() => {
        // Module not available in test
      });

    return () => {
      scene?.dispose();
    };
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onUnlock(method === 'pin' ? pin : password);
  };

  return (
    <Overlay
      role="dialog"
      aria-modal="true"
      aria-label={t('lock.title')}
    >
      <ThreeContainer ref={threeContainerRef} />
      <Card>
        <LockIcon aria-hidden="true">&#128274;</LockIcon>
        <Title>{t('lock.title')}</Title>

        <form onSubmit={handleSubmit} style={{ width: '100%' }}>
          <FormWrapper>
            {method === 'pin' && (
              <PinInput value={pin} onChange={setPin} length={PIN_LENGTH} />
            )}

            {method === 'password' && (
              <GlassInput
                id="lock-password"
                label={t('lock.enterPassword')}
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                aria-label={t('lock.enterPassword')}
              />
            )}

            {method === 'biometric' && (
              <>
                <div style={{ fontSize: '3rem', opacity: 0.6 }} aria-hidden="true">&#128270;</div>
                {biometricError && (
                  <ErrorMessage role="alert">{biometricError}</ErrorMessage>
                )}
                <GlassButton
                  type="button"
                  variant="primary"
                  onClick={attemptBiometric}
                  aria-label={t('lock.useBiometric')}
                >
                  {t('lock.useBiometric')}
                </GlassButton>
              </>
            )}

            {error && <ErrorMessage role="alert">{error}</ErrorMessage>}

            {method !== 'biometric' && (
              <GlassButton
                type="submit"
                variant="primary"
                aria-label={t('lock.unlock')}
              >
                {t('lock.unlock')}
              </GlassButton>
            )}
          </FormWrapper>
        </form>
      </Card>
    </Overlay>
  );
};
