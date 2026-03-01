import { describe, it, expect } from 'vitest';
import { render, screen } from '../../../test/test-utils';
import { GlassInput } from '../GlassInput';

describe('GlassInput', () => {
  it('renders with label', () => {
    render(<GlassInput label="Email" id="email" />);
    expect(screen.getByLabelText('Email')).toBeInTheDocument();
  });

  it('shows error message', () => {
    render(<GlassInput label="Email" id="email" error="Required field" />);
    expect(screen.getByText('Required field')).toBeInTheDocument();
  });

  it('links error to input via aria-describedby', () => {
    render(<GlassInput label="Email" id="email" error="Required field" />);
    const input = screen.getByLabelText('Email');
    expect(input).toHaveAttribute('aria-describedby', 'email-error');
    expect(input).toHaveAttribute('aria-invalid', 'true');
  });

  it('supports password type', () => {
    render(<GlassInput label="Password" id="pw" type="password" />);
    expect(screen.getByLabelText('Password')).toHaveAttribute('type', 'password');
  });
});
