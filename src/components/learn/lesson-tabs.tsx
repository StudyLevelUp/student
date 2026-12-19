'use client';

import type { LessonDetailDto } from '@/api/lessons';
import { Button } from '@/ui/components/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/ui/components/tabs';
import { cn } from '@/ui/lib/utils';
import { Download, FileText, PlayCircle } from 'lucide-react';
import { useFormatter, useTranslations } from 'next-intl';
import { ZoomableImage } from '@/components/common/zoomable-image';
import { splitClock } from '@/shared/lib/format';
import { currentQuestion } from '@/lib/player';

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
    <article aria-live="polite" className="flex flex-col gap-3">
      <h3 className="font-semibold">{heading}</h3>
      {question.questionText ? (
        <p className="whitespace-pre-line">{question.questionText}</p>
      ) : null}
      {question.imageUrl ? (
        <ZoomableImage
          src={question.imageUrl}
          alt={question.questionText ?? heading}
          title={heading}
          zoomLabel={t('zoomImage')}
        />
      ) : null}
      {question.chapterStartSeconds !== null ? (
        <Button
          variant="secondary"
          size="sm"
          className="self-start"
          onClick={() => {
            onSeek(question.chapterStartSeconds ?? 0);
          }}
        >
          <PlayCircle aria-hidden="true" className="size-4" />
          {t('jumpToExplanation')}
        </Button>
      ) : null}
      {lesson.pastPaperQuestions.length > 1 ? (
        <p className="text-sm text-text-muted">{t('questionFollows')}</p>
      ) : null}
    </article>
  );
}

function ChaptersPanel({
  lesson,
  seconds,
  onSeek,
}: {
  lesson: LessonDetailDto;
  seconds: number;
  onSeek: (seconds: number) => void;
}) {
  const t = useTranslations('player');
  const td = useTranslations('duration');
  if (lesson.chapters.length === 0) return <p className="text-text-muted">{t('noChapters')}</p>;
  const active = lesson.chapters.findLast((chapter) => chapter.startSeconds <= seconds)?.id;
  return (
    <ol className="flex flex-col divide-y divide-border">
      {lesson.chapters.map((chapter) => {
        const time = td('clock', splitClock(chapter.startSeconds));
        const isActive = chapter.id === active;
        return (
          <li key={chapter.id}>
            <button
              type="button"
              onClick={() => {
                onSeek(chapter.startSeconds);
              }}
              aria-label={t('chapterAt', { time, title: chapter.title })}
              aria-current={isActive ? 'true' : undefined}
              className={cn(
                'flex min-h-12 w-full items-center gap-3 px-2 text-left transition-colors hover:bg-surface-muted',
                isActive && 'bg-primary-soft text-primary-hover',
              )}
            >
              <span className="w-14 text-sm text-text-muted tabular-nums">{time}</span>
              <span className={cn(isActive && 'font-semibold')}>{chapter.title}</span>
            </button>
          </li>
        );
      })}
    </ol>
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

/** Question / Chapters / Files / About under the video (S-PLY-04, 08, 12, S-PPQ-01..03). */
export function LessonTabs({
  lesson,
  seconds,
  onSeek,
}: {
  lesson: LessonDetailDto;
  seconds: number;
  onSeek: (seconds: number) => void;
}) {
  const t = useTranslations('player');
  const showQuestion = lesson.ppqDisplayMode !== 'DOCUMENT' || lesson.pastPaperQuestions.length > 0;
  const fileCount = lesson.attachments.length + (lesson.questionDocument ? 1 : 0);
  return (
    <Tabs defaultValue={showQuestion ? 'question' : 'chapters'}>
      <TabsList aria-label={t('tabsLabel')}>
        {showQuestion ? <TabsTrigger value="question">{t('tabQuestion')}</TabsTrigger> : null}
        <TabsTrigger value="chapters">{t('tabChapters')}</TabsTrigger>
        <TabsTrigger value="files">
          {t('tabFiles')}
          {fileCount > 0 ? (
            <span className="rounded-full bg-surface-muted px-2 text-xs">{fileCount}</span>
          ) : null}
        </TabsTrigger>
        {lesson.description ? <TabsTrigger value="about">{t('tabAbout')}</TabsTrigger> : null}
      </TabsList>
      {showQuestion ? (
        <TabsContent value="question">
          <QuestionPanel lesson={lesson} seconds={seconds} onSeek={onSeek} />
        </TabsContent>
      ) : null}
      <TabsContent value="chapters">
        <ChaptersPanel lesson={lesson} seconds={seconds} onSeek={onSeek} />
      </TabsContent>
      <TabsContent value="files">
        <FilesPanel lesson={lesson} />
      </TabsContent>
      {lesson.description ? (
        <TabsContent value="about">
          <p className="whitespace-pre-line">{lesson.description}</p>
        </TabsContent>
      ) : null}
    </Tabs>
  );
}
