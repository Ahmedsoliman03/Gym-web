'use client';

import { useEffect, useState } from 'react';
import { Package } from 'lucide-react';

interface SupplementImageProps {
  src?: string | null;
  alt: string;
  className?: string;
  fallbackClassName?: string;
  loading?: 'lazy' | 'eager';
}

/**
 * Renders an external supplement image without sending a Referer header
 * (avoids hotlink 403s from store CDNs) and falls back to an icon on load error.
 */
export function SupplementImage({
  src,
  alt,
  className,
  fallbackClassName = 'h-12 w-12 text-foreground/25',
  loading = 'lazy',
}: SupplementImageProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || failed) {
    return <Package className={fallbackClassName} />;
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      loading={loading}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
