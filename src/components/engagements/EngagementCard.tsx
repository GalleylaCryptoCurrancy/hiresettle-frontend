// components/engagements/EngagementCard.tsx
'use client';

import Link from 'next/link';
import { useId, useState } from 'react';
import type { FormEvent } from 'react';
import { ArrowRight, MapPin, DollarSign, X, Plus, Archive, ArchiveRestore } from 'lucide-react';
import {
  engagementStatusBadge, engagementStatusLabel,
  stroopsToUsdc, timeAgo, engagementProgress, shortAddress,
} from '@/lib/utils';
import { AddressAvatar } from '@/components/ui/AddressAvatar';
import type { Engagement } from '@/types';

interface Props {
  engagement: Engagement;
  tags?: string[];
  tagSuggestions?: string[];
  onAddTag?: (engagementId: string, tag: string) => void;
  onRemoveTag?: (engagementId: string, tag: string) => void;
  archived?: boolean;
  onArchive?: (engagementId: string) => void;
  onUnarchive?: (engagementId: string) => void;
}

export function EngagementCard({
  engagement: e,
  tags = [],
  tagSuggestions = [],
  onAddTag,
  onRemoveTag,
  archived = false,
  onArchive,
  onUnarchive,
}: Props) {
  const [tagInput, setTagInput] = useState('');
  const suggestionListId = useId();
  const progress     = engagementProgress(e.milestones);
  const totalUsdc    = stroopsToUsdc(e.totalAmount);
  const releasedUsdc = stroopsToUsdc(e.releasedAmount);

  const submitTag = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const tag = tagInput.trim();
    if (!tag) return;
    onAddTag?.(e.id, tag);
    setTagInput('');
  };

  return (
    <div className="card p-4 sm:p-5 hover:shadow-md hover:border-gray-200 transition-all group">
      <Link href={`/dashboard/engagements/${e.id}`} className="block">
        {/* Header row — stacks on very narrow screens */}
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap mb-1">
              <span className="text-sm font-semibold text-gray-900 break-words">{e.jobTitle}</span>
              <span className={engagementStatusBadge(e.status)}>
                {engagementStatusLabel(e.status)}
              </span>
            </div>
            {/* Meta — wrap naturally on narrow widths */}
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-gray-400">
              <span className="font-mono truncate max-w-[9rem]">{e.id}</span>
              {e.location && (
                <span className="flex items-center gap-1">
                  <MapPin className="w-3 h-3 flex-shrink-0" />
                  {e.location}
                </span>
              )}
              <span>{timeAgo(e.createdAt)}</span>
              {/* Parties — identicons make each address recognisable */}
              <span className="flex items-center gap-1">
                <span className="flex items-center gap-1" title={`Company: ${e.companyAddress}`}>
                  <AddressAvatar address={e.companyAddress} size={14} />
                  <span className="font-mono">{shortAddress(e.companyAddress, 3)}</span>
                </span>
                <ArrowRight className="w-3 h-3 text-gray-300 flex-shrink-0" aria-hidden="true" />
                <span className="flex items-center gap-1" title={`Recruiter: ${e.recruiterAddress}`}>
                  <AddressAvatar address={e.recruiterAddress} size={14} />
                  <span className="font-mono">{shortAddress(e.recruiterAddress, 3)}</span>
                </span>
              </span>
            </div>
          </div>

          {/* Amount — always right-aligned, never shrinks below content */}
          <div className="text-right flex-shrink-0">
            <p className="text-sm font-semibold text-gray-900 flex items-center gap-1 justify-end">
              <DollarSign className="w-3.5 h-3.5 text-brand-600" />
              {totalUsdc}
            </p>
            <p className="text-xs text-gray-400">${releasedUsdc} released</p>
          </div>
        </div>

        {/* Progress bar */}
        <div className="w-full bg-gray-100 rounded-full h-1.5 mb-2">
          <div
            className="bg-brand-600 h-1.5 rounded-full transition-all duration-500"
            style={{ width: `${progress}%` }}
          />
        </div>

        <div className="flex items-center justify-between">
          <p className="text-xs text-gray-400">
            {e.milestones.filter((m) => m.status === 'Confirmed' || m.status === 'Resolved').length}
            /{e.milestones.length} milestones complete
          </p>
          <ArrowRight className="w-3.5 h-3.5 text-gray-300 group-hover:text-brand-600 transition-colors" />
        </div>
      </Link>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        {tags.map((tag) => (
          <span
            key={tag}
            className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2.5 py-1 text-xs font-medium text-brand-700"
          >
            {tag}
            {onRemoveTag && (
              <button
                type="button"
                onClick={() => onRemoveTag(e.id, tag)}
                aria-label={`Remove ${tag} tag`}
                className="rounded-full hover:bg-brand-100"
              >
                <X className="h-3 w-3" />
              </button>
            )}
          </span>
        ))}
        {onAddTag && (
          <form onSubmit={submitTag} className="flex items-center gap-1">
            <label htmlFor={`tag-${suggestionListId}`} className="sr-only">
              Add a tag to {e.jobTitle}
            </label>
            <input
              id={`tag-${suggestionListId}`}
              list={suggestionListId}
              value={tagInput}
              onChange={(event) => setTagInput(event.target.value)}
              placeholder="Add tag"
              className="w-28 rounded-lg border border-gray-200 px-2 py-1 text-xs outline-none focus:border-brand-400"
            />
            <datalist id={suggestionListId}>
              {tagSuggestions.map((tag) => (
                <option key={tag} value={tag} />
              ))}
            </datalist>
            <button
              type="submit"
              disabled={!tagInput.trim()}
              aria-label="Add tag"
              className="rounded-lg p-1 text-gray-400 hover:bg-gray-100 hover:text-brand-600 disabled:opacity-40"
            >
              <Plus className="h-4 w-4" />
            </button>
          </form>
        )}
        {archived && onUnarchive ? (
          <button
            type="button"
            onClick={() => onUnarchive(e.id)}
            className="ml-auto inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-gray-500 hover:bg-gray-100 hover:text-gray-800"
          >
            <ArchiveRestore className="h-3.5 w-3.5" />
            Unarchive
          </button>
        ) : onArchive ? (
          <button
            type="button"
            onClick={() => onArchive(e.id)}
            className="ml-auto inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-gray-500 hover:bg-gray-100 hover:text-gray-800"
          >
            <Archive className="h-3.5 w-3.5" />
            Archive
          </button>
        ) : null}
      </div>
    </div>
  );
}
