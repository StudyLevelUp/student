'use client';

import type { SubjectDto } from '@/api/catalog';
import { subjectName } from '@/shared/lib/format';
import { Check, ChevronDown } from 'lucide-react';
import { useLocale } from 'next-intl';
import { Select } from 'radix-ui';
import { useState } from 'react';

const ALL = 'all';

/**
 * "All subjects ▾" inside the landing search box: narrows the search to one
 * subject. A plain, compact list with a tick on the chosen one. Sends
 * `subject` with the form only when one is chosen, so "all" leaves the URL
 * clean.
 */
export function SubjectPicker({
  subjects,
  label,
  allLabel,
}: {
  subjects: readonly SubjectDto[];
  /** Accessible name ("Subject"). */
  label: string;
  allLabel: string;
}) {
  const locale = useLocale();
  const [value, setValue] = useState(ALL);

  return (
    <>
      <Select.Root value={value} onValueChange={setValue}>
        <Select.Trigger
          aria-label={label}
          className="group inline-flex h-full max-w-44 min-w-0 cursor-pointer items-center gap-2 rounded-l-control pr-3 pl-3.5 text-[0.9375rem] font-medium text-text outline-none hover:bg-surface-muted/70 focus-visible:bg-primary-soft data-[state=open]:bg-primary-soft"
        >
          <span className="truncate">
            <Select.Value />
          </span>
          <Select.Icon asChild>
            <ChevronDown
              aria-hidden="true"
              className="size-4 shrink-0 text-text-muted transition-transform duration-150 group-data-[state=open]:rotate-180"
            />
          </Select.Icon>
        </Select.Trigger>

        <Select.Portal>
          <Select.Content
            position="popper"
            side="bottom"
            align="start"
            sideOffset={8}
            className="z-50 min-w-[var(--radix-select-trigger-width)] rounded-control border border-border bg-surface p-1 text-left shadow-raised data-[state=open]:animate-in data-[state=open]:fade-in-0"
          >
            <Select.Viewport>
              <SubjectOption value={ALL} name={allLabel} />
              {subjects.map((subject) => (
                <SubjectOption
                  key={subject.id}
                  value={String(subject.id)}
                  name={subjectName(subject, locale)}
                />
              ))}
            </Select.Viewport>
          </Select.Content>
        </Select.Portal>
      </Select.Root>
      {value === ALL ? null : <input type="hidden" name="subject" value={value} />}
    </>
  );
}

function SubjectOption({ value, name }: { value: string; name: string }) {
  return (
    <Select.Item
      value={value}
      className="relative flex min-h-10 cursor-pointer items-center rounded-[6px] pr-8 pl-3 text-[0.9375rem] text-text outline-none select-none data-[highlighted]:bg-surface-muted data-[state=checked]:font-medium"
    >
      <Select.ItemText>{name}</Select.ItemText>
      <Select.ItemIndicator className="absolute right-2.5">
        <Check aria-hidden="true" className="size-4 text-primary" strokeWidth={2.5} />
      </Select.ItemIndicator>
    </Select.Item>
  );
}
