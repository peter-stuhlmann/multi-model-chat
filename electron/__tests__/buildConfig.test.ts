import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'fs';
import path from 'path';

const ROOT = path.resolve(__dirname, '..', '..');

describe('Build Configuration', () => {
  describe('electron-builder.yml', () => {
    const yml = readFileSync(path.join(ROOT, 'electron-builder.yml'), 'utf-8');

    it('win section uses .ico icon', () => {
      // NSIS requires .ico format
      const winMatch = yml.match(/^win:[\s\S]*?icon:\s*(.+)/m);
      expect(winMatch).not.toBeNull();
      expect(winMatch![1].trim()).toMatch(/\.ico$/);
    });

    it('nsis installerIcon uses .ico', () => {
      const nsisMatch = yml.match(/installerIcon:\s*(.+)/);
      expect(nsisMatch).not.toBeNull();
      expect(nsisMatch![1].trim()).toMatch(/\.ico$/);
    });

    it('linux section uses .png icon', () => {
      // Linux requires .png format
      const linuxSection = yml.split(/^linux:/m)[1];
      expect(linuxSection).toBeDefined();
      const iconMatch = linuxSection.match(/icon:\s*(.+)/);
      expect(iconMatch).not.toBeNull();
      expect(iconMatch![1].trim()).toMatch(/\.png$/);
    });

    it('referenced icon files exist', () => {
      expect(existsSync(path.join(ROOT, 'resources', 'icon.ico'))).toBe(true);
      expect(existsSync(path.join(ROOT, 'resources', 'icon.png'))).toBe(true);
    });

    it('has GitHub publish config', () => {
      expect(yml).toContain('provider: github');
      expect(yml).toContain('owner:');
      expect(yml).toContain('repo:');
    });
  });

  describe('build-win.cjs', () => {
    const scriptPath = path.join(ROOT, 'scripts', 'build-win.cjs');

    it('script exists', () => {
      expect(existsSync(scriptPath)).toBe(true);
    });

    it('sets TEMP and TMP environment variables', () => {
      const content = readFileSync(scriptPath, 'utf-8');
      expect(content).toContain('process.env.TEMP');
      expect(content).toContain('process.env.TMP');
    });

    it('uses LOCALAPPDATA for user-level temp', () => {
      const content = readFileSync(scriptPath, 'utf-8');
      expect(content).toContain('LOCALAPPDATA');
    });

    it('runs electron-builder with --win flag', () => {
      const content = readFileSync(scriptPath, 'utf-8');
      expect(content).toContain('electron-builder --win');
    });
  });

  describe('package.json scripts', () => {
    const pkg = JSON.parse(readFileSync(path.join(ROOT, 'package.json'), 'utf-8'));

    it('has build:win script', () => {
      expect(pkg.scripts['build:win']).toBeDefined();
      expect(pkg.scripts['build:win']).toContain('build-win.cjs');
    });

    it('build:win runs tsc and vite build first', () => {
      expect(pkg.scripts['build:win']).toMatch(/^tsc && vite build/);
    });

    it('generic build script is unchanged (for CI/Linux)', () => {
      expect(pkg.scripts.build).toBe('tsc && vite build && electron-builder');
    });
  });
});
