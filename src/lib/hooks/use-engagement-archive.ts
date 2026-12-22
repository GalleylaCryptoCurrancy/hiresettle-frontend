'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';

function storageKey(address: string): string {
  return `hiresettle:archived-engagements:${address.toLowerCase()}`;
}

function parseArchivedIds(raw: string | null): string[] {
  if (!raw) return [];
  const parsed: unknown = JSON.parse(raw);
  if (!Array.isArray(parsed) || !parsed.every((id) => typeof id === 'string')) {
    throw new Error('Stored archived engagements have an invalid format.');
  }
  return [...new Set(parsed)];
}

export function useEngagementArchive(address: string | null) {
  const [storedAddress, setStoredAddress] = useState<string | null>(null);
  const [storedIds, setStoredIds] = useState<string[]>([]);

  useEffect(() => {
    if (!address) {
      setStoredAddress(null);
      setStoredIds([]);
      return;
    }

    try {
      setStoredIds(parseArchivedIds(window.localStorage.getItem(storageKey(address))));
      setStoredAddress(address);
    } catch (error) {
      setStoredIds([]);
      setStoredAddress(address);
      toast.error(
        error instanceof Error
          ? `Unable to load archived engagements: ${error.message}`
          : 'Unable to load archived engagements.',
      );
    }
  }, [address]);

  const archivedIds = useMemo(
    () => new Set(storedAddress === address ? storedIds : []),
    [address, storedAddress, storedIds],
  );

  const save = useCallback(
    (ids: string[]): boolean => {
      if (!address || storedAddress !== address) return false;
      try {
        window.localStorage.setItem(storageKey(address), JSON.stringify(ids));
        setStoredIds(ids);
        return true;
      } catch (error) {
        toast.error(
          error instanceof Error
            ? `Unable to save archived engagements: ${error.message}`
            : 'Unable to save archived engagements.',
        );
        return false;
      }
    },
    [address, storedAddress],
  );

  const archive = useCallback(
    (engagementId: string) => {
      if (archivedIds.has(engagementId)) return;
      if (save([...archivedIds, engagementId])) {
        toast.success('Engagement archived.');
      }
    },
    [archivedIds, save],
  );

  const unarchive = useCallback(
    (engagementId: string) => {
      if (!archivedIds.has(engagementId)) return;
      if (save([...archivedIds].filter((id) => id !== engagementId))) {
        toast.success('Engagement unarchived.');
      }
    },
    [archivedIds, save],
  );

  return {
    archivedIds,
    archive,
    unarchive,
    ready: !address || storedAddress === address,
  };
}
