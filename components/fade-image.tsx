'use client';

import Image, { type ImageProps } from 'next/image';
import { useState } from 'react';

type FadeImageProps = Omit<ImageProps, 'onLoad'>;

export default function FadeImage({ className = '', ...props }: FadeImageProps) {
  const [loaded, setLoaded] = useState(false);

  return (
    <Image
      {...props}
      onLoad={() => setLoaded(true)}
      className={`transition-opacity duration-500 ease-out motion-reduce:transition-none ${loaded ? 'opacity-100' : 'opacity-0'} ${className}`}
    />
  );
}
