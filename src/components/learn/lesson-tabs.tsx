'use client';

import type { LessonDetailDto } from '@/api/lessons';
import { Button } from '@/ui/components/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/ui/components/tabs';
import { Download, Play } from 'lucide-react';
import { useFormatter, useLocale, useTranslations } from 'next-intl';
import { cn } from '@/ui/lib/utils';
import type { ReactNode } from 'react';
import { ZoomableImage } from '@/components/common/zoomable-image';
import { currentQuestion } from '@/lib/player';
import { syllabusTitle } from '@/shared/lib/format';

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
      <p className="text-ui text-text-muted">
        {lesson.questionDocument ? t('seeDocument') : t('noQuestions')}
      </p>
    );
  }
  const heading = t('questionHeading', {
    year: question.paperYear,
    number: question.questionNumber,
  });

  return (
    <article aria-live="polite" aria-label={heading} className="flex flex-col gap-4">
      <h3 className="text-sm font-normal text-text-muted">{heading}</h3>
      {question.questionText ? (
        <p className="text-ui leading-relaxed whitespace-pre-line">{question.questionText}</p>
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
          variant="outline"
          className="self-start"
          onClick={() => {
            onSeek(question.chapterStartSeconds ?? 0);
          }}
        >
          <Play aria-hidden="true" className="size-4" />
          {t('jumpToExplanation')}
        </Button>
      ) : null}
      {lesson.pastPaperQuestions.length > 1 ? (
        <p className="text-sm text-text-muted">{t('questionFollows')}</p>
      ) : null}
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
  if (files.length === 0) return <p className="text-ui text-text-muted">{t('filesEmpty')}</p>;
  return (
    <ul className="-my-3 divide-y divide-border">
      {files.map((file) => (
        <li key={file.id} className="flex items-center gap-3 py-3">
          <div className="flex min-w-0 flex-1 flex-col">
            <span className="text-ui font-medium break-words">{file.name}</span>
            <span className="text-sm text-text-muted">
              {file.kind}
              {file.size
                ? `, ${t('fileSize', {
                    size: format.number(file.size / 1_048_576, { maximumFractionDigits: 1 }),
                  })}`
                : ''}
            </span>
          </div>
          <Button asChild variant="outline" size="icon">
            <a href={file.url} aria-label={t('download', { name: file.name })} rel="noopener">
              <Download aria-hidden="true" className="size-4" />
            </a>
          </Button>
        </li>
      ))}
    </ul>
  );
}

function AboutPanel({ lesson }: { lesson: LessonDetailDto }) {
  const locale = useLocale();
  const place =
    lesson.syllabusLabels.length > 0
      ? lesson.syllabusLabels.map((label) => `${label.code} ${syllabusTitle(label, locale)}`)
      : [lesson.unit.title, lesson.subunit.title];
  return (
    <div className="flex flex-col gap-3 text-ui">
      {lesson.description ? (
        <p className="leading-relaxed whitespace-pre-line">{lesson.description}</p>
      ) : null}
      <p className="text-sm text-text-muted">{[...new Set(place)].join(', ')}</p>
    </div>
  );
}

/**
 * Question / Notes / Files / About beside the video (S-PLY-04, 12, 14, S-PPQ-01..03).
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
  // Yellow is taken by the open lesson and the video, so the tab line is black.
  const trigger =
    'min-h-12 px-3.5 xl:flex-1 xl:justify-center xl:px-1.5 data-[state=active]:border-text';
  const panel = 'px-5 py-5 md:px-8 xl:px-5';
  const showQuestion = lessonShowsQuestion(lesson);
  const fileCount = lesson.attachments.length + (lesson.questionDocument ? 1 : 0);
  const count = (value: number) =>
    value > 0 ? <span className="text-xs font-normal text-text-muted">{value}</span> : null;
  return (
    <Tabs value={tab} onValueChange={onTabChange}>
      <TabsList
        aria-label={t('tabsLabel')}
        className="[scrollbar-width:none] gap-0 px-1.5 md:px-5 xl:px-1.5"
      >
        {showQuestion ? (
          <TabsTrigger value="question" className={trigger}>
            {t('tabQuestion')}
          </TabsTrigger>
        ) : null}
        <TabsTrigger value="notes" className={trigger}>
          {t('tabNotes')}
          {count(noteCount)}
        </TabsTrigger>
        <TabsTrigger value="files" className={trigger}>
          {t('tabFiles')}
          {count(fileCount)}
        </TabsTrigger>
        <TabsTrigger value="about" className={trigger}>
          {t('tabAbout')}
        </TabsTrigger>
      </TabsList>
      {showQuestion ? (
        <TabsContent value="question" className={panel}>
          <QuestionPanel lesson={lesson} seconds={seconds} onSeek={onSeek} />
        </TabsContent>
      ) : null}
      <TabsContent value="notes" forceMount className={cn(panel, 'data-[state=inactive]:hidden')}>
        {notes}
      </TabsContent>
      <TabsContent value="files" className={panel}>
        <FilesPanel lesson={lesson} />
      </TabsContent>
      <TabsContent value="about" className={panel}>
        <AboutPanel lesson={lesson} />
      </TabsContent>
    </Tabs>
  );
}

/** Lessons whose questions are only in the PDF have no Question tab. */
export function lessonShowsQuestion(lesson: LessonDetailDto): boolean {
  return lesson.ppqDisplayMode !== 'DOCUMENT' || lesson.pastPaperQuestions.length > 0;
}
