'use client';

import type { NoteDto } from '@/api/notes';
import { useNotesApi } from '@/api/notes';
import { queryKeys } from '@/api/query-keys';
import { Button } from '@/ui/components/button';
import { ConfirmDialog } from '@/ui/components/confirm-dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/ui/components/dropdown-menu';
import { Textarea } from '@/ui/components/form-controls';
import { Skeleton } from '@/ui/components/skeleton';
import { toast } from '@/ui/components/toaster';
import { cn } from '@/ui/lib/utils';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Ellipsis, Pencil, Trash2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useImperativeHandle, useRef, useState, type Ref } from 'react';
import { clockTime, noteBody, parseNote } from '@/lib/player';
import { useErrorMessage } from '@/shared/lib/use-error-message';
import { useDateFormat } from '@/lib/use-date-format';

/** The API keeps up to 5,000 characters; the time in front takes a few. */
const MAX_TEXT = 4980;

export interface LessonNotesHandle {
  /** Starts a note at this video time and puts the cursor in it. */
  open: (seconds: number | null) => void;
}

/** Notes the student writes while watching, each with its video time (S-PLY-14). */
export function useLessonNotes(lessonId: string) {
  const notesApi = useNotesApi();
  return useQuery({
    queryKey: queryKeys.notes(lessonId),
    queryFn: () => notesApi.list(lessonId),
  });
}

function sortNotes(notes: readonly NoteDto[]) {
  return notes
    .map((note) => ({ note, ...parseNote(note.body) }))
    .sort((a, b) => {
      if (a.seconds !== b.seconds) {
        if (a.seconds === null) return 1;
        if (b.seconds === null) return -1;
        return a.seconds - b.seconds;
      }
      return a.note.createdAt.localeCompare(b.note.createdAt);
    });
}

export function LessonNotes({
  lessonId,
  hasVideo,
  currentSeconds,
  onSeek,
  ref,
}: {
  lessonId: string;
  hasVideo: boolean;
  currentSeconds: () => number;
  onSeek: (seconds: number) => void;
  ref?: Ref<LessonNotesHandle>;
}) {
  const t = useTranslations('player.notes');
  const notesApi = useNotesApi();
  const queryClient = useQueryClient();
  const errorMessage = useErrorMessage();
  const notes = useLessonNotes(lessonId);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [draft, setDraft] = useState('');
  const [at, setAt] = useState<number | null>(null);
  const [deleting, setDeleting] = useState<NoteDto | null>(null);
  const key = queryKeys.notes(lessonId);

  const nowSeconds = () => (hasVideo ? Math.floor(currentSeconds()) : null);

  useImperativeHandle(ref, () => ({
    open: (seconds) => {
      setAt(seconds);
      textareaRef.current?.focus({ preventScroll: true });
      textareaRef.current?.scrollIntoView({ block: 'center', behavior: 'smooth' });
    },
  }));

  const create = useMutation({
    mutationFn: (body: string) => notesApi.create(lessonId, body),
    onSuccess: (note) => {
      queryClient.setQueryData<NoteDto[]>(key, (old) => [...(old ?? []), note]);
      setDraft('');
      setAt(null);
      toast.success(t('saved'));
    },
    onError: (error) => {
      toast.error(errorMessage(error));
    },
  });

  const remove = useMutation({
    mutationFn: (note: NoteDto) => notesApi.remove(note.id),
    onSuccess: (_data, note) => {
      queryClient.setQueryData<NoteDto[]>(key, (old) => old?.filter((item) => item.id !== note.id));
      setDeleting(null);
      toast.success(t('deleted'));
    },
    onError: (error) => {
      toast.error(errorMessage(error));
    },
  });

  const save = () => {
    if (!draft.trim() || create.isPending) return;
    create.mutate(noteBody(at ?? nowSeconds(), draft));
  };

  return (
    <section className="flex flex-col gap-4">
      <div className="overflow-hidden rounded-control border border-border-strong focus-within:border-text">
        <label htmlFor="lesson-note" className="sr-only">
          {t('label')}
        </label>
        <Textarea
          ref={textareaRef}
          id="lesson-note"
          value={draft}
          maxLength={MAX_TEXT}
          placeholder={t('placeholder')}
          onFocus={() => {
            if (!draft) setAt(nowSeconds());
          }}
          onChange={(event) => {
            setDraft(event.target.value);
          }}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
              event.preventDefault();
              save();
            }
          }}
          className="min-h-20 resize-y rounded-none border-0 focus-visible:outline-none"
        />
        <div className="flex flex-wrap items-center gap-2 px-3 pb-3">
          {hasVideo ? (
            <span className="flex items-center gap-1.5 text-sm text-text-muted">
              {t.rich('at', {
                time: clockTime(at ?? 0),
                b: (chunks) => <b className="font-mono font-normal text-text">{chunks}</b>,
              })}
            </span>
          ) : null}
          <span className="flex-1" />
          {draft ? (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setDraft('');
                setAt(null);
              }}
            >
              {t('cancel')}
            </Button>
          ) : null}
          <Button size="sm" disabled={!draft.trim()} loading={create.isPending} onClick={save}>
            {t('save')}
          </Button>
        </div>
      </div>

      {notes.isPending ? (
        <div className="flex flex-col gap-3">
          <Skeleton className="h-12" />
          <Skeleton className="h-12" />
        </div>
      ) : notes.isError ? (
        <p role="alert" className="text-sm text-danger">
          {t('loadError')}
        </p>
      ) : notes.data.length === 0 ? (
        <p className="text-ui text-text-muted">{t('empty')}</p>
      ) : (
        <ul className="flex flex-col">
          {sortNotes(notes.data).map(({ note, seconds, text }) => (
            <NoteItem
              key={note.id}
              note={note}
              seconds={seconds}
              text={text}
              onSeek={onSeek}
              onDelete={() => {
                setDeleting(note);
              }}
            />
          ))}
        </ul>
      )}
      {notes.data && notes.data.length > 0 ? (
        <p className="text-xs text-text-muted">{t('private')}</p>
      ) : null}

      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => {
          if (!open) setDeleting(null);
        }}
        title={t('deleteTitle')}
        description={t('deleteText')}
        confirmLabel={t('delete')}
        cancelLabel={t('cancel')}
        tone="danger"
        loading={remove.isPending}
        onConfirm={() => {
          if (deleting) remove.mutate(deleting);
        }}
      />
    </section>
  );
}

function NoteItem({
  note,
  seconds,
  text,
  onSeek,
  onDelete,
}: {
  note: NoteDto;
  seconds: number | null;
  text: string;
  onSeek: (seconds: number) => void;
  onDelete: () => void;
}) {
  const t = useTranslations('player.notes');
  const formatDate = useDateFormat();
  const notesApi = useNotesApi();
  const queryClient = useQueryClient();
  const errorMessage = useErrorMessage();
  const [editing, setEditing] = useState<string | null>(null);
  const edited = new Date(note.updatedAt).getTime() - new Date(note.createdAt).getTime() > 1000;

  const update = useMutation({
    mutationFn: (body: string) => notesApi.update(note.id, body),
    onSuccess: (saved) => {
      queryClient.setQueryData<NoteDto[]>(queryKeys.notes(note.lessonId), (old) =>
        old?.map((item) => (item.id === saved.id ? saved : item)),
      );
      setEditing(null);
    },
    onError: (error) => {
      toast.error(errorMessage(error));
    },
  });

  const saveEdit = () => {
    if (!editing?.trim()) return;
    update.mutate(noteBody(seconds, editing));
  };

  return (
    <li className="flex gap-3 border-t border-border py-3 first:border-t-0 first:pt-0">
      {seconds !== null ? (
        <button
          type="button"
          onClick={() => {
            onSeek(seconds);
          }}
          aria-label={t('jump', { time: clockTime(seconds) })}
          className="-my-2.5 inline-flex min-h-11 shrink-0 items-center font-mono text-[0.8125rem] underline underline-offset-4 hover:no-underline"
        >
          {clockTime(seconds)}
        </button>
      ) : null}
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        {editing !== null ? (
          <div className="flex flex-col gap-2">
            <Textarea
              value={editing}
              maxLength={MAX_TEXT}
              aria-label={t('label')}
              autoFocus
              onChange={(event) => {
                setEditing(event.target.value);
              }}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
                  event.preventDefault();
                  saveEdit();
                }
                if (event.key === 'Escape') {
                  event.stopPropagation();
                  setEditing(null);
                }
              }}
              className="min-h-20"
            />
            <div className="flex justify-end gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setEditing(null);
                }}
              >
                {t('cancel')}
              </Button>
              <Button
                size="sm"
                disabled={!editing.trim()}
                loading={update.isPending}
                onClick={saveEdit}
              >
                {t('save')}
              </Button>
            </div>
          </div>
        ) : (
          <p className="text-ui leading-relaxed break-words whitespace-pre-line">{text}</p>
        )}
        <span className="text-xs text-text-muted">
          {formatDate(note.createdAt, { day: 'numeric', month: 'short' })}
          {edited ? `, ${t('edited')}` : ''}
        </span>
      </div>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            aria-label={t('options')}
            className={cn('-my-2.5 -mr-3 shrink-0', editing !== null && 'invisible')}
          >
            <Ellipsis aria-hidden="true" className="size-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem
            onSelect={() => {
              setEditing(text);
            }}
          >
            <Pencil aria-hidden="true" className="size-4" />
            {t('edit')}
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={onDelete}>
            <Trash2 aria-hidden="true" className="size-4" />
            {t('delete')}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </li>
  );
}
