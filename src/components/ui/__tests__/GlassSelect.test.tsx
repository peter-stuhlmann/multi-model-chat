import { describe, it, expect, vi } from 'vitest';
import React from 'react';
import { render, screen } from '../../../test/test-utils';
import { GlassSelect } from '../GlassSelect';
import type { GlassSelectOption, GlassSelectGroup } from '../GlassSelect';

const options: GlassSelectOption[] = [
  { value: 'apple', label: 'Apple' },
  { value: 'banana', label: 'Banana' },
  { value: 'cherry', label: 'Cherry', disabled: true },
];

const groups: GlassSelectGroup[] = [
  {
    label: 'Fruits',
    options: [
      { value: 'apple', label: 'Apple' },
      { value: 'banana', label: 'Banana' },
    ],
  },
  {
    label: 'Vegetables',
    options: [
      { value: 'carrot', label: 'Carrot' },
      { value: 'daikon', label: 'Daikon' },
    ],
  },
];

describe('GlassSelect', () => {
  it('renders trigger with selected value label', () => {
    render(
      <GlassSelect value="banana" onChange={vi.fn()} options={options} aria-label="Fruit picker" />
    );
    const trigger = screen.getByRole('combobox', { name: 'Fruit picker' });
    expect(trigger).toBeInTheDocument();
    expect(trigger).toHaveTextContent('Banana');
  });

  it('opens dropdown on click', async () => {
    const { user } = render(
      <GlassSelect value="apple" onChange={vi.fn()} options={options} aria-label="Fruit picker" />
    );
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();

    await user.click(screen.getByRole('combobox'));
    expect(screen.getByRole('listbox')).toBeInTheDocument();
  });

  it('selects option on click', async () => {
    const onChange = vi.fn();
    const { user } = render(
      <GlassSelect value="apple" onChange={onChange} options={options} aria-label="Fruit picker" />
    );
    await user.click(screen.getByRole('combobox'));
    await user.click(screen.getByRole('option', { name: 'Banana' }));

    expect(onChange).toHaveBeenCalledWith('banana');
    // dropdown should close after selection
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });

  it('does not select disabled option', async () => {
    const onChange = vi.fn();
    const { user } = render(
      <GlassSelect value="apple" onChange={onChange} options={options} aria-label="Fruit picker" />
    );
    await user.click(screen.getByRole('combobox'));
    await user.click(screen.getByRole('option', { name: 'Cherry' }));

    expect(onChange).not.toHaveBeenCalled();
    // dropdown should remain open
    expect(screen.getByRole('listbox')).toBeInTheDocument();
  });

  it('navigates with keyboard ArrowDown + Enter', async () => {
    const onChange = vi.fn();
    const { user } = render(
      <GlassSelect value="apple" onChange={onChange} options={options} aria-label="Fruit picker" />
    );
    const trigger = screen.getByRole('combobox');

    // Focus the trigger and open with Enter
    trigger.focus();
    await user.keyboard('{Enter}');
    expect(screen.getByRole('listbox')).toBeInTheDocument();

    // ArrowDown to move to first option (Apple), then down to Banana
    await user.keyboard('{ArrowDown}');
    await user.keyboard('{ArrowDown}');
    await user.keyboard('{Enter}');

    expect(onChange).toHaveBeenCalledWith('banana');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });

  it('closes on Escape', async () => {
    const { user } = render(
      <GlassSelect value="apple" onChange={vi.fn()} options={options} aria-label="Fruit picker" />
    );
    await user.click(screen.getByRole('combobox'));
    expect(screen.getByRole('listbox')).toBeInTheDocument();

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });

  it('renders groups with group labels', async () => {
    const { user } = render(
      <GlassSelect value="apple" onChange={vi.fn()} groups={groups} aria-label="Produce picker" />
    );
    await user.click(screen.getByRole('combobox'));

    expect(screen.getByText('Fruits')).toBeInTheDocument();
    expect(screen.getByText('Vegetables')).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Carrot' })).toBeInTheDocument();
  });

  it('renders icon within option', async () => {
    const iconOptions: GlassSelectOption[] = [
      {
        value: 'online',
        label: 'Online',
        icon: <span data-testid="status-icon" style={{ color: 'green' }}>●</span>,
      },
      { value: 'offline', label: 'Offline' },
    ];
    const { user } = render(
      <GlassSelect value="online" onChange={vi.fn()} options={iconOptions} aria-label="Status" />
    );
    await user.click(screen.getByRole('combobox'));

    const icons = screen.getAllByTestId('status-icon');
    expect(icons.length).toBeGreaterThanOrEqual(1);
  });

  it('has correct ARIA attributes', async () => {
    const { user } = render(
      <GlassSelect value="apple" onChange={vi.fn()} options={options} aria-label="Fruit picker" />
    );
    const trigger = screen.getByRole('combobox');

    // Closed state
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(trigger).toHaveAttribute('aria-haspopup', 'listbox');
    expect(trigger).toHaveAttribute('aria-label', 'Fruit picker');

    // Open state
    await user.click(trigger);
    expect(trigger).toHaveAttribute('aria-expanded', 'true');

    const listbox = screen.getByRole('listbox');
    expect(listbox).toBeInTheDocument();

    const selectedOption = screen.getByRole('option', { name: 'Apple' });
    expect(selectedOption).toHaveAttribute('aria-selected', 'true');

    const disabledOption = screen.getByRole('option', { name: 'Cherry' });
    expect(disabledOption).toHaveAttribute('aria-disabled', 'true');
  });
});
