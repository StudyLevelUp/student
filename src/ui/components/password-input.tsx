'use client';

import { useState, type ComponentProps } from 'react';
import { cn } from '../lib/utils';
import { Input } from './form-controls';

/** Password field with a Show / Hide button. Labels are passed in translated. */
export function PasswordInput({
  className,
  showLabel,
  hideLabel,
  ...props
}: Omit<ComponentProps<'input'>, 'type'> & { showLabel: string; hideLabel: string }) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="relative">
      <Input type={visible ? 'text' : 'password'} className={cn('pr-24', className)} {...props} />
      <button
        type="button"
        onClick={() => {
          setVisible((value) => !value);
        }}
        className="absolute inset-y-0 right-0 inline-flex min-w-11 items-center justify-center rounded-r-control px-3.5 text-sm font-medium hover:underline"
      >
        {visible ? hideLabel : showLabel}
      </button>
    </div>
  );
}
