import { useState } from 'react';
import { Leaf } from 'lucide-react';
import { getImageUrl } from '@/src/data/imageMap';

interface SmartImageProps {
  slug: string;
  alt: string;
  className?: string;
  imgClassName?: string;
  overlayGradient?: boolean;
  priority?: boolean;
  feathered?: boolean;
}

export default function SmartImage({
  slug,
  alt,
  className = '',
  imgClassName = '',
  overlayGradient = false,
  priority = false,
  feathered = false,
}: SmartImageProps) {
  const src = getImageUrl(slug);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);

  // Soft natural gradient placeholder (sage -> mint -> cream) with faint leaf pattern + serif title
  const renderPlaceholder = () => (
    <div
      className={`absolute inset-0 bg-gradient-to-br from-[#D9E5D2] via-[#E8F2E4] to-[#FBF9F4] flex flex-col items-center justify-center text-center p-4 overflow-hidden ${className}`}
    >
      <div
        className="pointer-events-none absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            'radial-gradient(rgba(74, 124, 89, 0.25) 1px, transparent 1px), radial-gradient(rgba(138, 177, 125, 0.25) 1px, transparent 1px)',
          backgroundSize: '22px 22px',
          backgroundPosition: '0 0, 11px 11px',
        }}
      />
      <Leaf className="relative z-10 w-5 h-5 text-[#4A7C59]/60 mb-1" />
      <span className="relative z-10 font-display text-xs sm:text-sm font-medium text-[#1D3124]/85 line-clamp-2">
        {alt}
      </span>
    </div>
  );

  if (failed) {
    return (
      <div className={`relative overflow-hidden rounded-2xl ${className}`}>
        {renderPlaceholder()}
      </div>
    );
  }

  return (
    <div
      className={`relative overflow-hidden rounded-2xl bg-[#E8EFE4] ${className}`}
      style={
        feathered
          ? {
              maskImage: 'radial-gradient(circle, black 64%, transparent 98%)',
              WebkitMaskImage: 'radial-gradient(circle, black 64%, transparent 98%)',
            }
          : undefined
      }
    >
      {!loaded && renderPlaceholder()}

      <img
        src={src}
        alt={alt}
        loading={priority ? 'eager' : 'lazy'}
        onLoad={() => setLoaded(true)}
        onError={() => setFailed(true)}
        style={{ filter: 'saturate(1.05) brightness(1.03)' }}
        className={`w-full h-full object-cover transition-all duration-700 ${
          loaded ? 'opacity-100 blur-0 scale-100' : 'opacity-0 blur-sm scale-[1.03]'
        } ${imgClassName}`}
      />

      {overlayGradient && (
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#1D3124]/30 via-transparent to-transparent" />
      )}
    </div>
  );
}
