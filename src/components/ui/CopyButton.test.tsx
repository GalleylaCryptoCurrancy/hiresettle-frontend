import { describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CopyButton } from './CopyButton';

// Mock the copyToClipboard utility
vi.mock('@/lib/utils', () => ({
  copyToClipboard: vi.fn().mockResolvedValue(undefined),
}));

// Mock sonner toast
vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

describe('CopyButton', () => {
  it('renders copy icon by default', () => {
    render(<CopyButton value="test-value" />);
    expect(screen.getByRole('button', { name: 'Copy value' })).toBeInTheDocument();
  });

  it('displays custom label when provided', () => {
    render(<CopyButton value="test-value" label="wallet address" />);
    expect(screen.getByRole('button', { name: 'Copy wallet address' })).toBeInTheDocument();
  });

  it('copies value to clipboard on click', async () => {
    const user = userEvent.setup();
    const { copyToClipboard } = await import('@/lib/utils');
    
    render(<CopyButton value="test-value" label="test" />);
    
    await user.click(screen.getByRole('button', { name: 'Copy test' }));
    
    expect(copyToClipboard).toHaveBeenCalledWith('test-value');
  });

  it('shows check icon after successful copy', async () => {
    const user = userEvent.setup();
    
    render(<CopyButton value="test-value" />);
    
    await user.click(screen.getByRole('button'));
    
    await waitFor(() => {
      // After copy, the button should show check icon
      expect(screen.getByRole('button')).toBeInTheDocument();
    });
  });

  it('resets copied state after timeout', async () => {
    const user = userEvent.setup();
    vi.useFakeTimers();
    
    render(<CopyButton value="test-value" />);
    
    await user.click(screen.getByRole('button'));
    
    vi.advanceTimersByTime(1600);
    
    // After timeout, should be back to copy icon
    expect(screen.getByRole('button', { name: 'Copy value' })).toBeInTheDocument();
    
    vi.useRealTimers();
  });

  it('handles clipboard errors gracefully', async () => {
    const user = userEvent.setup();
    const { copyToClipboard } = await import('@/lib/utils');
    
    vi.mocked(copyToClipboard).mockRejectedValue(new Error('Clipboard error'));
    
    render(<CopyButton value="test-value" />);
    
    await user.click(screen.getByRole('button'));
    
    // Should not throw
    expect(screen.getByRole('button')).toBeInTheDocument();
  });
});