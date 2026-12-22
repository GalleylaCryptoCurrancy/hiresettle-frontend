'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';

type EngagementTags = Record<string, string[]>;

function storageKey(address: string): string {
  return `hiresettle:engagement-tags:${address.toLowerCase()}`;
}

function parseTags(raw: string | null): EngagementTags {
  if (!raw) return {};
  const parsed: unknown = JSON.parse(raw);
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('Stored engagement tags have an invalid format.');
  }

  return Object.fromEntries(
    Object.entries(parsed).map(([id, tags]) => {
      if (!Array.isArray(tags) || !tags.every((tag) => typeof tag === 'string')) {
        throw new Error('Stored engagement tags have an invalid format.');
      }
      return [id, tags];
    }),
  );
}

export function useEngagementTags(address: string | null) {
  const [storedAddress, setStoredAddress] = useState<string | null>(null);
  const [tagsByEngagement, setTagsByEngagement] = useState<EngagementTags>({});

  useEffect(() => {
    if (!address) {
      setStoredAddress(null);
      setTagsByEngagement({});
      return;
    }

    try {
      setTagsByEngagement(
        parseTags(window.localStorage.getItem(storageKey(address))),
      );
      setStoredAddress(address);
    } catch (error) {
      setTagsByEngagement({});
      setStoredAddress(address);
      toast.error(
        error instanceof Error
          ? `Unable to load engagement tags: ${error.message}`
          : 'Unable to load engagement tags.',
      );
    }
  }, [address]);

  const tags = useMemo(
    () => (storedAddress === address ? tagsByEngagement : {}),
    [address, storedAddress, tagsByEngagement],
  );

  const save = useCallback(
    (next: EngagementTags) => {
      if (!address || storedAddress !== address) return;
      try {
        window.localStorage.setItem(storageKey(address), JSON.stringify(next));
        setTagsByEngagement(next);
      } catch (error) {
        toast.error(
          error instanceof Error
            ? `Unable to save engagement tags: ${error.message}`
            : 'Unable to save engagement tags.',
        );
      }
    },
    [address, storedAddress],
  );

  const addTag = useCallback(
    (engagementId: string, value: string) => {
      const tag = value.trim();
      if (!tag || storedAddress !== address) return;
      const current = tagsByEngagement[engagementId] ?? [];
      if (current.some((existing) => existing.toLocaleLowerCase() === tag.toLocaleLowerCase())) {
        return;
      }
      save({ ...tagsByEngagement, [engagementId]: [...current, tag] });
    },
    [address, save, storedAddress, tagsByEngagement],
  );

  const removeTag = useCallback(
    (engagementId: string, tag: string) => {
      if (storedAddress !== address) return;
      const remaining = (tagsByEngagement[engagementId] ?? []).filter(
        (existing) => existing !== tag,
      );
      const next = { ...tagsByEngagement };
      if (remaining.length) next[engagementId] = remaining;
      else delete next[engagementId];
      save(next);
    },
    [address, save, storedAddress, tagsByEngagement],
  );

  const suggestions = useMemo(() => {
    const unique = new Map<string, string>();
    Object.values(tags).flat().forEach((tag) => {
      const key = tag.toLocaleLowerCase();
      if (!unique.has(key)) unique.set(key, tag);
    });
    return [...unique.values()].sort((a, b) => a.localeCompare(b));
  }, [tags]);

  return {
    tags,
    suggestions,
    addTag,
    removeTag,
    ready: !address || storedAddress === address,
  };
}
