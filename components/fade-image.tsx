'use client';

import Image, { type ImageProps } from 'next/image';
import { useCallback, useState } from 'react';
import { cn } from 'cn';

const PLACEHOLDER_BLUR_DATA_URL =
  'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTIwMCIgaGVpZ2h0PSI4MDAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PHJlY3Qgd2lkdGg9IjEyMDAiIGhlaWdodD0iODAwIiBmaWxsPSIjZTlkZmQyIi8+PC9zdmc+';

type FadeImageProps = Omit<ImageProps, 'onLoad'> & {
  skeletonClassName?: string;
};

export default function FadeImage({
  alt,
  className = '',
  skeletonClassName,
  decoding = 'async',
  onError,
  ...props
}: FadeImageProps) {
  const isEager = Boolean(props.preload || props.loading === 'eager');
  const [loaded, setLoaded] = useState(isEager);

  const imgRef = useCallback((node: HTMLImageElement | null) => {
    if (node && node.complete && node.naturalWidth > 0) {
      setLoaded(true);
    }
  }, []);

  const canUseBlurPlaceholder =
    !props.placeholder &&
    !props.unoptimized &&
    typeof props.src === 'string' &&
    !props.src.startsWith('blob:') &&
    !props.src.startsWith('data:');

  return (
    <>
      {props.fill && !isEager && (
        <span
          aria-hidden="true"
          className={cn(
            'pointer-events-none absolute inset-0 block animate-pulse bg-[#e9dfd2] transition-opacity duration-500 motion-reduce:transition-none',
            loaded ? 'opacity-0' : 'opacity-100',
            skeletonClassName,
          )}
        />
      )}
      <Image
        ref={imgRef}
        alt={alt}
        decoding={decoding}
        {...(canUseBlurPlaceholder
          ? {
              placeholder: 'blur' as const,
              blurDataURL: props.blurDataURL ?? PLACEHOLDER_BLUR_DATA_URL,
            }
          : {})}
        {...props}
        onLoad={() => setLoaded(true)}
        onError={(event) => {
          setLoaded(true);
          onError?.(event);
        }}
        className={cn(
          'transition-opacity duration-500 ease-out motion-reduce:transition-none',
          loaded ? 'opacity-100' : 'opacity-0',
          className,
        )}
      />
    </>
  );
}
