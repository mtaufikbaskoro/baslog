'use client';

import { useEffect, useState } from 'react';

export function LocalDate({ value }: { value: string | Date }) {
  const [label, setLabel] = useState('');

  useEffect(() => {
    setLabel(new Date(value).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }));
  }, [value]);

  return <time dateTime={typeof value === 'string' ? value : value.toISOString()}>{label || '—'}</time>;
}
