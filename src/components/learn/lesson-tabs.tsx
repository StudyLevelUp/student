'use client';

import type { LessonDetailDto } from '@/api/lessons';
import { Button } from '@/ui/components/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/ui/components/tabs';
import { Download, FileText, PlayCircle } from 'lucide-react';
import { useFormatter, useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { ZoomableImage } from '@/components/common/zoomable-image';
import { clockTime, currentQuestion } from '@/lib/player';

function QuestionPanel({
  lesson,
  seconds,
  onSeek,
}: {
  lesson: LessonDetailDto;
  seconds: number;
  onSeek: (seconds: number) => void;
}) {
  const t = useTranslations('player');
  const question = currentQuestion(lesson.pastPaperQuestions, seconds);

  if (!question) {
    return (
      <p className="text-text-muted">
        {lesson.questionDocument ? t('seeDocument') : t('noQuestions')}
      </p>
    );
  }
  const heading = t('questionHeading', {
    year: question.paperYear,
    number: question.questionNumber,
  });

  return (
    <article
      aria-live="polite"
      aria-label={heading}
      className="overflow-hidden rounded-card border border-border bg-surface"
    >
      <header className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-border bg-background px-4 py-3 md:px-5">
        <span className="rounded-sm bg-accent-soft px-1.5 py-px text-xs font-bold tracking-wide text-accent-dark">
          {t('questionYear', { year: question.paperYear })}
        </span>
        <h3 className="flex-1 font-semibold">
          {t('questionNumber', { number: question.questionNumber })}
        </h3>
        {question.chapterStartSeconds !== null ? (
          <span className="flex items-center gap-1.5 text-xs text-text-muted">
            <span aria-hidden="true" className="size-1.5 rounded-full bg-accent" />
            {t('explainedAt', { time: clockTime(question.chapterStartSeconds) })}
          </span>
        ) : null}
      </header>
      <div className="flex flex-col gap-4 p-4 md:p-5">
        {question.questionText ? (
          <p className="leading-relaxed whitespace-pre-line">{question.questionText}</p>
        ) : null}
        {question.imageUrl ? (
          <ZoomableImage
            src={question.imageUrl}
            alt={question.questionText ?? heading}
            title={heading}
            zoomLabel={t('zoomImage')}
          />
        ) : null}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          {question.chapterStartSeconds !== null ? (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                onSeek(question.chapterStartSeconds ?? 0);
              }}
            >
              <PlayCircle aria-hidden="true" className="size-4" />
              {t('jumpToExplanation')} · {clockTime(question.chapterStartSeconds)}
            </Button>
          ) : null}
          {lesson.pastPaperQuestions.length > 1 ? (
            <p className="text-sm text-text-muted">{t('questionFollows')}</p>
          ) : null}
        </div>
      </div>
    </article>
  );
}

function FilesPanel({ lesson }: { lesson: LessonDetailDto }) {
  const t = useTranslations('player');
  const format = useFormatter();
  const files = [
    ...(lesson.questionDocument
      ? [
          {
            id: 'question-document',
            name: lesson.questionDocument.fileName,
            kind: t('questionDocument'),
            size: null,
            url: lesson.questionDocument.downloadUrl,
          },
        ]
      : []),
    ...lesson.attachments.map((file) => ({
      id: file.id,
      name: file.displayName,
      kind: t(`fileKind.${file.kind}`),
      size: file.sizeBytes,
      url: file.downloadUrl,
    })),
  ];
  if (files.length === 0) return <p className="text-text-muted">{t('filesEmpty')}</p>;
  return (
    <ul className="flex flex-col gap-2">
      {files.map((file) => (
        <li
          key={file.id}
          className="flex items-center gap-3 rounded-card border border-border bg-surface px-4 py-3"
        >
          <FileText aria-hidden="true" className="size-6 shrink-0 text-primary" />
          <div className="flex min-w-0 flex-1 flex-col">
            <span className="truncate font-medium">{file.name}</span>
            <span className="text-sm text-text-muted">
              {file.kind}
              {file.size
                ? ` · ${t('fileSize', {
                    size: format.number(file.size / 1_048_576, { maximumFractionDigits: 1 }),
                  })}`
                : ''}
            </span>
          </div>
          <Button asChild variant="outline" size="sm">
            <a href={file.url} aria-label={t('download', { name: file.name })} rel="noopener">
              <Download aria-hidden="true" className="size-4" />
            </a>
          </Button>
        </li>
      ))}
    </ul>
  );
}

/**
 * Question / Notes / Files / About under the video (S-PLY-04, 12, 14, S-PPQ-01..03).
 * Chapters are in the cards above, the outline and the seek bar.
 */
export function LessonTabs({
  lesson,
  seconds,
  onSeek,
  tab,
  onTabChange,
  notes,
  noteCount,
}: {
  lesson: LessonDetailDto;
  seconds: number;
  onSeek: (seconds: number) => void;
  tab: string;
  onTabChange: (tab: string) => void;
  /** The notes panel; kept mounted so "Add a note" can reach it. */
  notes: ReactNode;
  noteCount: number;
}) {
  const t = useTranslations('player');
  const showQuestion = lessonShowsQuestion(lesson);
  const fileCount = lesson.attachments.length + (lesson.questionDocument ? 1 : 0);
  const count = (value: number) =>
    value > 0 ? (
      <span className="rounded-full bg-surface-muted px-1.5 text-xs font-semibold text-text-muted tabular-nums">
        {value}
      </span>
    ) : null;
  return (
    <Tabs value={tab} onValueChange={onTabChange}>
      <TabsList aria-label={t('tabsLabel')}>
        {showQuestion ? (
          <TabsTrigger value="question">
            <span aria-hidden="true" className="size-1.5 rounded-full bg-accent" />
            {t('tabQuestion')}
          </TabsTrigger>
        ) : null}
        <TabsTrigger value="notes">
          {t('tabNotes')}
          {count(noteCount)}
        </TabsTrigger>
        <TabsTrigger value="files">
          {t('tabFiles')}
          {count(fileCount)}
        </TabsTrigger>
        {lesson.description ? <TabsTrigger value="about">{t('tabAbout')}</TabsTrigger> : null}
      </TabsList>
      {showQuestion ? (
        <TabsContent value="question">
          <QuestionPanel lesson={lesson} seconds={seconds} onSeek={onSeek} />
        </TabsContent>
      ) : null}
      <TabsContent value="notes" forceMount className="data-[state=inactive]:hidden">
        {notes}
      </TabsContent>
      <TabsContent value="files">
        <FilesPanel lesson={lesson} />
      </TabsContent>
      {lesson.description ? (
        <TabsContent value="about">
          <p className="leading-relaxed whitespace-pre-line">{lesson.description}</p>
        </TabsContent>
      ) : null}
    </Tabs>
  );
}

/** Lessons whose questions are only in the PDF have no Question tab. */
export function lessonShowsQuestion(lesson: LessonDetailDto): boolean {
  return lesson.ppqDisplayMode !== 'DOCUMENT' || lesson.pastPaperQuestions.length > 0;
}
