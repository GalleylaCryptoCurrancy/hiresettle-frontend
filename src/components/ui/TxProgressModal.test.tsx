import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { TxProgressModal } from './TxProgressModal';
import type { TxStep, TxStepId } from '@/lib/stellar/contract';

const makeSteps = (stepOverrides: Partial<TxStep>[]): TxStep[] => [
  { id: 'simulating', label: 'Simulating', status: 'idle', ...stepOverrides[0] },
  { id: 'awaiting_signature', label: 'Awaiting signature', status: 'idle', ...stepOverrides[1] },
  { id: 'submitting', label: 'Submitting', status: 'idle', ...stepOverrides[2] },
  { id: 'confirming', label: 'Confirming', status: 'idle', ...stepOverrides[3] },
  { id: 'done', label: 'Done', status: 'idle', ...stepOverrides[4] },
];

describe('TxProgressModal', () => {
  const defaultProps = {
    isOpen: true,
    steps: makeSteps([]),
    txHash: null,
    error: null,
    failedStep: null,
    onClose: vi.fn(),
  };

  it('renders nothing when isOpen is false', () => {
    const { container } = render(<TxProgressModal {...defaultProps} isOpen={false} />);
    expect(container.firstChild).toBeNull();
  });

  it('renders all five steps', () => {
    render(<TxProgressModal {...defaultProps} />);
    expect(screen.getByText('Simulating')).toBeInTheDocument();
    expect(screen.getByText('Awaiting signature')).toBeInTheDocument();
    expect(screen.getByText('Submitting')).toBeInTheDocument();
    expect(screen.getByText('Confirming')).toBeInTheDocument();
    expect(screen.getByText('Done')).toBeInTheDocument();
  });

  it('shows "Processing transaction…" header when active', () => {
    render(
      <TxProgressModal
        {...defaultProps}
        steps={makeSteps([{ status: 'active' }])}
      />
    );
    expect(screen.getByText('Processing transaction…')).toBeInTheDocument();
  });

  it('shows "Transaction confirmed" header when done', () => {
    render(
      <TxProgressModal
        {...defaultProps}
        steps={makeSteps([{}, {}, {}, {}, { status: 'done' }])}
      />
    );
    expect(screen.getByText('Transaction confirmed')).toBeInTheDocument();
  });

  it('shows tx hash when available', () => {
    render(
      <TxProgressModal
        {...defaultProps}
        txHash="abc123def456"
        steps={makeSteps([{}, {}, {}, {}, { status: 'done' }])}
      />
    );
    expect(screen.getByText('abc123def456')).toBeInTheDocument();
  });

  it('shows error message when failed', () => {
    render(
      <TxProgressModal
        {...defaultProps}
        steps={makeSteps([{ status: 'done' }, { status: 'done' }, { status: 'error' }, {}, {}])}
        failedStep="submitting"
        error="Transaction failed: insufficient funds"
      />
    );
    expect(screen.getByText('Transaction failed')).toBeInTheDocument();
    expect(screen.getByText('Transaction failed: insufficient funds')).toBeInTheDocument();
  });

  it('shows "still pending" notice when confirming is pending', () => {
    render(
      <TxProgressModal
        {...defaultProps}
        steps={makeSteps([{ status: 'done' }, { status: 'done' }, { status: 'done' }, { status: 'pending' }, {}])}
        txHash="pending123"
      />
    );
    expect(screen.getByText('Transaction still pending')).toBeInTheDocument();
    expect(screen.getByText('Network congestion detected')).toBeInTheDocument();
  });

  it('shows retry button on failure', () => {
    const onRetry = vi.fn();
    render(
      <TxProgressModal
        {...defaultProps}
        steps={makeSteps([{ status: 'error' as const }, {}, {}, {}, {}])}
        failedStep="simulating"
        error="Error"
        onRetry={onRetry}
      />
    );
    expect(screen.getByRole('button', { name: 'Retry' })).toBeInTheDocument();
  });

  it('calls onClose when Done button is clicked', async () => {
    const onClose = vi.fn();
    render(
      <TxProgressModal
        {...defaultProps}
        steps={makeSteps([{}, {}, {}, {}, { status: 'done' }])}
        onClose={onClose}
      />
    );
    await screen.getByRole('button', { name: 'Done' }).click();
    expect(onClose).toHaveBeenCalled();
  });

  it('shows resume checking button for pending transactions', () => {
    const onResumeCheck = vi.fn();
    render(
      <TxProgressModal
        {...defaultProps}
        steps={makeSteps([{ status: 'done' }, { status: 'done' }, { status: 'done' }, { status: 'pending' }, {}])}
        txHash="abc123"
        onResumeCheck={onResumeCheck}
      />
    );
    expect(screen.getByRole('button', { name: /Resume checking/i })).toBeInTheDocument();
  });
});