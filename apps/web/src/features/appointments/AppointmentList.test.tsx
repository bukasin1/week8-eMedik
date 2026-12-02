import { describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import { QueryClientProvider } from '@tanstack/react-query';
import type { Appointment } from '@emedik/shared';
import { createQueryClient } from '@/lib/query-client';
import { AppointmentList } from './AppointmentList';

const appointment = (overrides: Partial<Appointment> = {}): Appointment => ({
  id: crypto.randomUUID(),
  reason: 'Check-up',
  startsAt: new Date(Date.now() + 86_400_000).toISOString(),
  endsAt: new Date(Date.now() + 90_000_000).toISOString(),
  status: 'PENDING',
  createdAt: new Date().toISOString(),
  patient: { id: 'p1', name: 'Ada Obi', referenceId: 'LGH-1' },
  hospital: { id: 'h1', name: 'Lagos General', address: 'x' },
  ...overrides,
});

const renderList = (items: Appointment[], viewer: 'PATIENT' | 'HOSPITAL') =>
  render(
    <QueryClientProvider client={createQueryClient()}>
      <AppointmentList appointments={items} viewer={viewer} />
    </QueryClientProvider>,
  );

describe('AppointmentList', () => {
  it('offers confirm/decline to hospitals for pending requests', () => {
    renderList([appointment()], 'HOSPITAL');
    const row = screen.getByTestId('appointment-row');
    expect(within(row).getByText('Ada Obi · LGH-1')).toBeInTheDocument();
    expect(within(row).getByRole('button', { name: 'Confirm' })).toBeInTheDocument();
    expect(within(row).getByRole('button', { name: 'Decline' })).toBeInTheDocument();
  });

  it('only lets patients cancel', () => {
    renderList([appointment()], 'PATIENT');
    const row = screen.getByTestId('appointment-row');
    expect(within(row).getByText('Lagos General')).toBeInTheDocument();
    expect(within(row).getByRole('button', { name: 'Cancel' })).toBeInTheDocument();
    expect(within(row).queryByRole('button', { name: 'Confirm' })).not.toBeInTheDocument();
  });

  it('shows no actions for finished appointments', () => {
    renderList([appointment({ status: 'COMPLETED' })], 'HOSPITAL');
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(screen.getByText('Completed')).toBeInTheDocument();
  });

  it('renders an empty state', () => {
    renderList([], 'PATIENT');
    expect(screen.getByText('No appointments')).toBeInTheDocument();
  });
});
