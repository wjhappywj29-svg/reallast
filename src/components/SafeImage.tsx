import React, { useEffect, useState } from 'react';
import fallbackCover from '../assets/images/cute_yellow_butterfly_1786369681617.jpg';

type SafeImageProps = React.ImgHTMLAttributes<HTMLImageElement> & {
  fallbackSrc?: string;
};

export const SafeImage: React.FC<SafeImageProps> = ({
  src,
  fallbackSrc = fallbackCover,
  onError,
  ...props
}) => {
  const [resolvedSrc, setResolvedSrc] = useState(src || fallbackSrc);

  useEffect(() => {
    setResolvedSrc(src || fallbackSrc);
  }, [src, fallbackSrc]);

  return (
    <img
      {...props}
      src={resolvedSrc}
      onError={(event) => {
        onError?.(event);
        if (resolvedSrc !== fallbackSrc) setResolvedSrc(fallbackSrc);
      }}
    />
  );
};
