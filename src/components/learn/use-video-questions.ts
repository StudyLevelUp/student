'use client';

import {
  useLessonsApi,
  type LessonDetailDto,
  type VideoQuestionDto,
  type VideoQuestionResultDto,
} from '@/api/lessons';
import { queryKeys } from '@/api/query-keys';
import { questionToAsk, QUESTION_REWIND_SECONDS } from '@/lib/player';
import { useErrorMessage } from '@/shared/lib/use-error-message';
import { toast } from '@/ui/components/toaster';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';

/** How often the video's time is looked at. */
const POLL_MS = 200;
/** After a right answer the video goes on by itself. */
const CONTINUE_AFTER_SECONDS = 5;
/** The video moved this far from the question: the student left it. */
const LEFT_SECONDS = 1;

interface OpenQuestion {
  id: string;
  selected: string | null;
  /** Seconds until the video goes on; null when it waits for the student. */
  left: number | null;
}

/** On iPhone only the video element itself is full screen, and nothing can be drawn over it. */
interface IosVideo extends HTMLVideoElement {
  webkitDisplayingFullscreen?: boolean;
  webkitExitFullscreen?: () => void;
}

export interface VideoQuestionState {
  question: VideoQuestionDto;
  /** 1, 2, 3... in the order of the video. */
  number: number;
  total: number;
  selected: string | null;
  checking: boolean;
  /** Seconds until the video goes on by itself. */
  left: number | null;
  select: (optionId: string) => void;
  check: () => void;
  /** Goes on with the video; before answering, this skips the question. */
  proceed: () => void;
  watchAgain: () => void;
}

/**
 * Questions inside the video: stops it when playing reaches one, sends the
 * answer, then goes on. A question is asked once: not again after an answer,
 * and not again in this visit after Skip. Jumping past one does not stop.
 */
export function useVideoQuestions({
  lessonId,
  questions,
  videoRef,
}: {
  lessonId: string;
  questions: VideoQuestionDto[];
  videoRef: RefObject<HTMLVideoElement | null>;
}): { current: VideoQuestionState | null; show: (questionId: string) => void } {
  const lessons = useLessonsApi();
  const queryClient = useQueryClient();
  const errorMessage = useErrorMessage();
  const [open, setOpen] = useState<OpenQuestion | null>(null);
  const skipped = useRef(new Set<string>());
  /** The video's time at the last look; null right after a jump. */
  const lastTime = useRef<number | null>(null);
  const question = open ? (questions.find((item) => item.id === open.id) ?? null) : null;

  const show = useCallback(
    (questionId: string) => {
      const target = questions.find((item) => item.id === questionId);
      const video: IosVideo | null = videoRef.current;
      if (!target || !video) return;
      video.pause();
      video.currentTime = target.startSeconds;
      if (video.webkitDisplayingFullscreen) video.webkitExitFullscreen?.();
      setOpen({ id: questionId, selected: null, left: null });
    },
    [questions, videoRef],
  );

  // Watch the time. The <video> element is replaced when its URL is renewed,
  // so the current one is read each time.
  const askedAt = question?.startSeconds ?? null;
  useEffect(() => {
    if (questions.length === 0) return;
    const timer = window.setInterval(() => {
      const video = videoRef.current;
      if (!video || video.seeking) {
        lastTime.current = null;
        return;
      }
      const now = video.currentTime;
      if (askedAt !== null) {
        // Played or moved with the video's own controls: that leaves the question.
        if (!video.paused || Math.abs(now - askedAt) > LEFT_SECONDS) {
          if (open) skipped.current.add(open.id);
          setOpen(null);
        }
      } else if (!video.paused && lastTime.current !== null) {
        const due = questionToAsk(questions, lastTime.current, now, skipped.current);
        if (due) show(due.id);
      }
      lastTime.current = now;
    }, POLL_MS);
    return () => {
      window.clearInterval(timer);
    };
  }, [questions, videoRef, askedAt, open, show]);

  const proceed = useCallback(() => {
    if (open) skipped.current.add(open.id);
    setOpen(null);
    void videoRef.current?.play().catch(() => undefined);
  }, [open, videoRef]);

  const watchAgain = () => {
    const video = videoRef.current;
    if (video && question) {
      video.currentTime = Math.max(0, question.startSeconds - QUESTION_REWIND_SECONDS);
    }
    proceed();
  };

  // The countdown after a right answer.
  const left = open?.left ?? null;
  useEffect(() => {
    if (left === null) return;
    const timer = window.setTimeout(() => {
      if (left <= 1) proceed();
      else setOpen((now) => (now ? { ...now, left: left - 1 } : now));
    }, 1000);
    return () => {
      window.clearTimeout(timer);
    };
  }, [left, proceed]);

  const answer = useMutation({
    mutationFn: ({ questionId, optionId }: { questionId: string; optionId: string }) =>
      lessons.answerVideoQuestion(lessonId, questionId, optionId),
    onSuccess: (result: VideoQuestionResultDto) => {
      queryClient.setQueryData<LessonDetailDto>(queryKeys.lesson(lessonId), (old) =>
        old
          ? {
              ...old,
              videoQuestions: old.videoQuestions.map((item) =>
                item.id === result.questionId ? { ...item, result } : item,
              ),
            }
          : old,
      );
      if (result.isCorrect) {
        setOpen((now) =>
          now?.id === result.questionId ? { ...now, left: CONTINUE_AFTER_SECONDS } : now,
        );
      }
    },
    onError: (error) => {
      toast.error(errorMessage(error));
    },
  });

  const current: VideoQuestionState | null =
    open && question
      ? {
          question,
          number: questions.indexOf(question) + 1,
          total: questions.length,
          selected: open.selected,
          checking: answer.isPending,
          left: open.left,
          select: (optionId) => {
            setOpen({ ...open, selected: optionId });
          },
          check: () => {
            if (open.selected) answer.mutate({ questionId: open.id, optionId: open.selected });
          },
          proceed,
          watchAgain,
        }
      : null;
  return { current, show };
}
