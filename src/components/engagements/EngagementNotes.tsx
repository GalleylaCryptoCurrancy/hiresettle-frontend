'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Loader2, MessageSquare, Send } from 'lucide-react';
import { toast } from 'sonner';
import { engagementsApi } from '@/lib/api/services';
import { engagementKeys } from '@/lib/query-keys';
import { timeAgo } from '@/lib/utils';
import { toReadableError } from '@/lib/utils/toast-error';
import { AddressAvatar } from '@/components/ui/AddressAvatar';
import type { Engagement, EngagementNoteRole } from '@/types';

const NOTE_MAX_LENGTH = 2000;

interface Props {
  engagement: Engagement;
  userRole: 'company' | 'recruiter' | 'arbiter' | 'observer';
  address: string | null;
}

function roleLabel(role?: EngagementNoteRole | 'COMPANY' | 'RECRUITER' | 'ARBITER'): string {
  if (!role) return 'Participant';
  return role.charAt(0).toUpperCase() + role.slice(1).toLowerCase();
}

function noteRole(
  note: { authorAddress?: string | null; authorRole?: EngagementNoteRole | 'COMPANY' | 'RECRUITER' | 'ARBITER' },
  engagement: Engagement,
): EngagementNoteRole | 'COMPANY' | 'RECRUITER' | 'ARBITER' | undefined {
  if (note.authorRole) return note.authorRole;
  if (note.authorAddress === engagement.companyAddress) return 'company';
  if (note.authorAddress === engagement.recruiterAddress) return 'recruiter';
  if (note.authorAddress === engagement.arbiterAddress) return 'arbiter';
  return undefined;
}

export function EngagementNotes({ engagement, userRole, address }: Props) {
  const [content, setContent] = useState('');
  const queryClient = useQueryClient();
  const participant = userRole !== 'observer';

  const notesQuery = useQuery({
    queryKey: engagementKeys.notes(engagement.id),
    queryFn: () => engagementsApi.getNotes(engagement.id),
    enabled: participant,
  });

  const addNote = useMutation({
    mutationFn: (text: string) => engagementsApi.addNote(engagement.id, text),
    onSuccess: async () => {
      setContent('');
      await queryClient.invalidateQueries({
        queryKey: engagementKeys.notes(engagement.id),
      });
    },
    onError: (error) => toast.error(toReadableError(error)),
  });

  if (!participant) return null;

  const notes = notesQuery.data ?? [];
  const trimmed = content.trim();

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!trimmed || addNote.isPending) return;
    addNote.mutate(trimmed);
  };

  return (
    <section className="mt-5 card p-5" aria-labelledby="engagement-notes-heading">
      <div className="flex items-center gap-2 mb-4">
        <MessageSquare className="w-4 h-4 text-gray-500" />
        <h2 id="engagement-notes-heading" className="text-sm font-semibold text-gray-900">
          Notes
        </h2>
      </div>

      {notesQuery.isLoading ? (
        <div className="flex justify-center py-8">
          <Loader2 className="w-5 h-5 animate-spin text-gray-300" />
        </div>
      ) : notesQuery.isError ? (
        <div className="rounded-lg border border-red-100 bg-red-50 p-3 text-sm text-red-700">
          Failed to load notes.
          <button
            type="button"
            className="ml-2 font-medium underline"
            onClick={() => notesQuery.refetch()}
          >
            Retry
          </button>
        </div>
      ) : notes.length === 0 ? (
        <p className="py-5 text-center text-sm text-gray-400">
          No notes yet. Start the conversation.
        </p>
      ) : (
        <div className="divide-y divide-gray-100 mb-4">
          {notes.map((note) => (
            <article key={note.id} className="flex gap-3 py-3 first:pt-0">
              <AddressAvatar address={note.authorAddress} size={36} />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-medium text-gray-900">
                    {note.authorName || note.authorAddress || 'Participant'}
                  </span>
                  <span className="badge badge-pending text-[10px]">
                    {roleLabel(noteRole(note, engagement))}
                  </span>
                  {note.authorAddress === address && (
                    <span className="text-[10px] text-gray-400">You</span>
                  )}
                  <time
                    dateTime={note.createdAt}
                    className="ml-auto text-[10px] text-gray-400"
                  >
                    {timeAgo(note.createdAt)}
                  </time>
                </div>
                <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-relaxed text-gray-700">
                  {note.content}
                </p>
              </div>
            </article>
          ))}
        </div>
      )}

      <form onSubmit={submit} className="flex items-end gap-2">
        <label htmlFor="engagement-note" className="sr-only">
          Add a note
        </label>
        <textarea
          id="engagement-note"
          value={content}
          onChange={(event) => setContent(event.target.value)}
          maxLength={NOTE_MAX_LENGTH}
          rows={3}
          placeholder="Add context for the participants..."
          className="input min-h-[76px] resize-y flex-1"
        />
        <button
          type="submit"
          disabled={!trimmed || addNote.isPending}
          className="btn-primary h-10 px-3"
          aria-label="Post note"
        >
          {addNote.isPending ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Send className="w-4 h-4" />
          )}
        </button>
      </form>
    </section>
  );
}
