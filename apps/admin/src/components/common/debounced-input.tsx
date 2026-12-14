'use client';

import { Input } from '@shopvirge-ce/ui/components/input';
import { useEffect, useState, type ComponentProps } from 'react';

/** Text input that reports changes after the user stops typing. */
export function DebouncedInput({
  value,
  onValueChange,
  delay = 300,
  ...props
}: Omit<ComponentProps<typeof Input>, 'value' | 'onChange'> & {
  value: string;
  onValueChange: (value: string) => void;
  delay?: number;
}) {
  const [draft, setDraft] = useState(value);
  const [synced, setSynced] = useState(value);
  if (value !== synced) {
    // External change (e.g. "clear filters"): adopt it.
    setSynced(value);
    setDraft(value);
  }
  useEffect(() => {
    if (draft === value) return;
    const id = setTimeout(() => onValueChange(draft), delay);
    return () => clearTimeout(id);
  }, [draft, value, delay, onValueChange]);
  return <Input {...props} value={draft} onChange={(e) => setDraft(e.target.value)} />;
}
