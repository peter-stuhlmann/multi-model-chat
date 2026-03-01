import React, { useState, useCallback } from 'react';
import styled from 'styled-components';
import { useTranslation } from 'react-i18next';
import { GlassButton, GlassInput, GlassModal } from '@/components/ui';
import { useSettingsStore, AuthMethod } from '@/stores/settingsStore';
import { generateMasterPassword, hashCredential } from '@/utils/crypto';

const Section = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.md};
`;

const Row = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
`;

const Label = styled.label`
  font-size: ${({ theme }) => theme.typography.sizes.md};
  font-weight: ${({ theme }) => theme.typography.weights.medium};
  color: ${({ theme }) => theme.colors.text};
`;

const Toggle = styled.button<{ $active: boolean }>`
  width: 48px;
  height: 26px;
  border-radius: 13px;
  border: 1px solid ${({ theme }) => theme.glass.border};
  background: ${({ $active, theme }) =>
    $active ? theme.colors.primary : theme.glass.background};
  position: relative;
  cursor: pointer;
  transition: all ${({ theme }) => theme.transitions.fast};
  padding: 0;

  &::after {
    content: '';
    position: absolute;
    top: 2px;
    left: ${({ $active }) => ($active ? '22px' : '2px')};
    width: 20px;
    height: 20px;
    border-radius: 50%;
    background: white;
    transition: left ${({ theme }) => theme.transitions.fast};
  }
`;

const RadioGroup = styled.div`
  display: flex;
  gap: ${({ theme }) => theme.spacing.sm};
  flex-wrap: wrap;
`;

const RadioButton = styled.label<{ $selected: boolean }>`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.xs};
  padding: ${({ theme }) => `${theme.spacing.sm} ${theme.spacing.md}`};
  border-radius: ${({ theme }) => theme.borderRadius.md};
  border: 1px solid ${({ $selected, theme }) =>
    $selected ? theme.colors.primary : theme.glass.border};
  background: ${({ $selected, theme }) =>
    $selected ? theme.colors.primary + '15' : theme.glass.background};
  cursor: pointer;
  transition: all ${({ theme }) => theme.transitions.fast};
  font-size: ${({ theme }) => theme.typography.sizes.sm};
  color: ${({ theme }) => theme.colors.text};

  input {
    display: none;
  }
`;

const SliderContainer = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.xs};
`;

const SliderRow = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.md};
`;

const StyledSlider = styled.input`
  flex: 1;
  accent-color: ${({ theme }) => theme.colors.primary};
`;

const SliderValue = styled.span`
  font-size: ${({ theme }) => theme.typography.sizes.sm};
  color: ${({ theme }) => theme.colors.textSecondary};
  min-width: 80px;
  text-align: right;
`;

const ModalActions = styled.div`
  display: flex;
  gap: ${({ theme }) => theme.spacing.sm};
  margin-top: ${({ theme }) => theme.spacing.md};
  justify-content: flex-end;
`;

const MasterPasswordDisplay = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.sm};
  padding: ${({ theme }) => theme.spacing.md};
  border-radius: ${({ theme }) => theme.borderRadius.md};
  background: ${({ theme }) => theme.glass.background};
  border: 1px solid ${({ theme }) => theme.glass.border};
  font-family: 'Fira Code', 'Cascadia Code', 'Consolas', monospace;
  font-size: ${({ theme }) => theme.typography.sizes.lg};
  letter-spacing: 1px;
  word-break: break-all;
  user-select: text;
`;

const WarningText = styled.p`
  font-size: ${({ theme }) => theme.typography.sizes.sm};
  color: ${({ theme }) => theme.colors.warning};
  margin: ${({ theme }) => `${theme.spacing.sm} 0 0`};
  line-height: 1.5;
`;

export const LockSettings: React.FC = () => {
  const { t } = useTranslation();
  const { lockScreen, setLockScreen } = useSettingsStore();
  const [setupModalOpen, setSetupModalOpen] = useState(false);
  const [credential, setCredential] = useState('');
  const [confirmCredential, setConfirmCredential] = useState('');
  const [setupError, setSetupError] = useState('');
  const [masterModalOpen, setMasterModalOpen] = useState(false);
  const [masterPassword, setMasterPassword] = useState('');
  const [masterCopied, setMasterCopied] = useState(false);

  const handleToggle = () => {
    setLockScreen({ enabled: !lockScreen.enabled });
  };

  const handleMethodChange = (method: AuthMethod) => {
    setLockScreen({ method });
  };

  const handleTimeoutChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setLockScreen({ autoLockMinutes: Number(e.target.value) });
  };

  const handleSetup = () => {
    setCredential('');
    setConfirmCredential('');
    setSetupError('');
    setSetupModalOpen(true);
  };

  const handleSaveSetup = async () => {
    if (credential !== confirmCredential) {
      setSetupError(t('lock.mismatch'));
      return;
    }
    if (!credential.trim()) return;

    const master = generateMasterPassword();
    const [credHash, masterHash] = await Promise.all([
      hashCredential(credential),
      hashCredential(master),
    ]);

    setLockScreen({ credentialHash: credHash, masterPasswordHash: masterHash });
    setSetupModalOpen(false);
    setCredential('');
    setConfirmCredential('');
    setSetupError('');

    setMasterPassword(master);
    setMasterCopied(false);
    setMasterModalOpen(true);
  };

  const handleCopyMaster = useCallback(() => {
    const textarea = document.createElement('textarea');
    textarea.value = masterPassword;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    document.execCommand('copy');
    document.body.removeChild(textarea);
    setMasterCopied(true);
  }, [masterPassword]);

  const handleCloseMasterModal = () => {
    setMasterModalOpen(false);
    setMasterPassword('');
  };

  const isPin = lockScreen.method === 'pin';
  const isBiometric = lockScreen.method === 'biometric';

  return (
    <Section>
      <Row>
        <Label>{t('settings.lockEnabled')}</Label>
        <Toggle
          $active={lockScreen.enabled}
          onClick={handleToggle}
          role="switch"
          aria-checked={lockScreen.enabled}
          aria-label={t('settings.lockEnabled')}
        />
      </Row>

      {lockScreen.enabled && (
        <>
          <div>
            <Label as="span">{t('settings.lockMethod')}</Label>
            <RadioGroup>
              <RadioButton $selected={lockScreen.method === 'pin'}>
                <input
                  type="radio"
                  name="lockMethod"
                  value="pin"
                  checked={lockScreen.method === 'pin'}
                  onChange={() => handleMethodChange('pin')}
                />
                {t('settings.lockPin')}
              </RadioButton>
              <RadioButton $selected={lockScreen.method === 'password'}>
                <input
                  type="radio"
                  name="lockMethod"
                  value="password"
                  checked={lockScreen.method === 'password'}
                  onChange={() => handleMethodChange('password')}
                />
                {t('settings.lockPassword')}
              </RadioButton>
              <RadioButton $selected={lockScreen.method === 'biometric'}>
                <input
                  type="radio"
                  name="lockMethod"
                  value="biometric"
                  checked={lockScreen.method === 'biometric'}
                  onChange={() => handleMethodChange('biometric')}
                />
                {t('settings.lockBiometric')}
              </RadioButton>
            </RadioGroup>
          </div>

          <SliderContainer>
            <Label htmlFor="lock-timeout">{t('settings.lockTimeout')}</Label>
            <SliderRow>
              <StyledSlider
                id="lock-timeout"
                type="range"
                min={1}
                max={60}
                value={lockScreen.autoLockMinutes}
                onChange={handleTimeoutChange}
              />
              <SliderValue>
                {t('settings.lockTimeoutMinutes', { minutes: lockScreen.autoLockMinutes })}
              </SliderValue>
            </SliderRow>
          </SliderContainer>

          {!isBiometric && (
            <GlassButton onClick={handleSetup}>
              {t('lock.setup')}
            </GlassButton>
          )}
        </>
      )}

      {/* Setup Modal */}
      <GlassModal
        open={setupModalOpen}
        onClose={() => setSetupModalOpen(false)}
        title={isPin ? t('lock.setPin') : t('lock.setPassword')}
      >
        <GlassInput
          id="setup-credential"
          label={isPin ? t('lock.setPin') : t('lock.setPassword')}
          type={isPin ? 'tel' : 'password'}
          value={credential}
          onChange={(e) => setCredential(e.target.value)}
          placeholder={isPin ? '1234' : ''}
        />
        <div style={{ marginTop: '12px' }}>
          <GlassInput
            id="setup-confirm-credential"
            label={isPin ? t('lock.confirmPin') : t('lock.confirmPassword')}
            type={isPin ? 'tel' : 'password'}
            value={confirmCredential}
            onChange={(e) => setConfirmCredential(e.target.value)}
            error={setupError}
          />
        </div>
        <ModalActions>
          <GlassButton onClick={() => setSetupModalOpen(false)}>
            {t('app.cancel')}
          </GlassButton>
          <GlassButton variant="primary" onClick={handleSaveSetup}>
            {t('app.save')}
          </GlassButton>
        </ModalActions>
      </GlassModal>

      {/* Master Password Modal */}
      <GlassModal
        open={masterModalOpen}
        onClose={handleCloseMasterModal}
        title={t('lock.masterPassword')}
      >
        <MasterPasswordDisplay>
          {masterPassword}
        </MasterPasswordDisplay>
        <WarningText>{t('lock.masterPasswordInfo')}</WarningText>
        <ModalActions>
          <GlassButton onClick={handleCopyMaster}>
            {masterCopied ? t('lock.masterPasswordCopied') : t('chat.copy')}
          </GlassButton>
          <GlassButton variant="primary" onClick={handleCloseMasterModal}>
            {t('lock.masterPasswordUnderstood')}
          </GlassButton>
        </ModalActions>
      </GlassModal>
    </Section>
  );
};

LockSettings.displayName = 'LockSettings';
