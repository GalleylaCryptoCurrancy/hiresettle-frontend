import { describe, expect, it, vi } from 'vitest';
import { apiClient } from './client';
import { authApi } from './services';

vi.mock('./client', () => ({
  apiClient: { get: vi.fn(), post: vi.fn() },
}));

describe('authApi.getNonce', () => {
  it('passes the address via axios params so it is encoded', async () => {
    const get = vi.mocked(apiClient.get);
    get.mockResolvedValue({ data: { data: { nonce: 'n-1' } } });

    await expect(authApi.getNonce('GABC+DEF/GHI=')).resolves.toBe('n-1');
    expect(get).toHaveBeenCalledWith('/auth/nonce', {
      params: { address: 'GABC+DEF/GHI=' },
    });
  });
});
