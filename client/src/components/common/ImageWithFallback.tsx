import React, { useState } from 'react';
import { Package } from 'lucide-react';
import { resolveProductImage } from '../../data/productImages';

export interface ImageWithFallbackProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  src?: string | null;
  alt: string;
  category?: string;
  fallbackSrc?: string;
  aspectRatio?: 'square' | 'video' | 'portrait' | 'auto';
  objectFit?: 'contain' | 'cover' | 'fill';
  className?: string;
  containerClassName?: string;
}

/**
 * Resolves appropriate realistic photographic image based on product name and category.
 * Prevents incorrect product cross-mapping or blanket category banner substitution.
 */
export function getCategoryFallbackAsset(category?: string, name?: string): string {
  if (name) {
    const resolved = resolveProductImage(name, null, category);
    if (resolved && resolved !== '/category-images/paan-corner.webp') return resolved;
  }

  const cat = (category || '').toLowerCase().trim();
  if (cat.includes('fruit') || cat.includes('veg')) {
    return '/category-images/fruits-vegetables.webp';
  }
  if (cat.includes('dairy') || cat.includes('bread') || cat.includes('milk') || cat.includes('bakery')) {
    return '/product-images/dairy-bakery/fresh-whole-wheat-bread.webp';
  }
  if (cat.includes('oil') || cat.includes('ghee')) {
    return '/product-images/groceries/cow-ghee.webp';
  }
  if (cat.includes('atta') || cat.includes('rice') || cat.includes('dal') || cat.includes('flour') || cat.includes('grain')) {
    return '/product-images/groceries/sharbati-wheat-atta.webp';
  }
  if (cat.includes('snack') || cat.includes('cold drink') || cat.includes('biscuit')) {
    return '/category-images/bakery-biscuits.webp';
  }
  if (cat.includes('personal') || cat.includes('hygiene') || cat.includes('beauty')) {
    return '/category-images/beauty-personal-care.webp';
  }
  if (cat.includes('clean') || cat.includes('household') && !cat.includes('general')) {
    return '/category-images/cleaning-essentials.webp';
  }
  if (cat.includes('med') || cat.includes('pharma') || cat.includes('health')) {
    return '/category-images/pharmacy-wellness.webp';
  }
  if (cat.includes('elect') || cat.includes('appliance')) {
    return '/category-images/home-office.webp';
  }

  return '/brand/everybazaar-badge.webp';
}

export const ImageWithFallback: React.FC<ImageWithFallbackProps> = ({
  src,
  alt,
  category = 'General',
  fallbackSrc,
  aspectRatio = 'square',
  objectFit = 'contain',
  className = '',
  containerClassName = '',
  ...rest
}) => {
  const [hasError, setHasError] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  // 1. Resolve authentic product-specific image via lookup table
  const resolvedSpecificSrc = resolveProductImage(alt, src, category);
  const activeSrc = !hasError && resolvedSpecificSrc && resolvedSpecificSrc.trim() !== ''
    ? resolvedSpecificSrc
    : fallbackSrc || null;

  const ratioClasses = {
    square: 'aspect-square',
    video: 'aspect-video',
    portrait: 'aspect-[3/4]',
    auto: ''
  }[aspectRatio];

  const fitClass = {
    contain: 'object-contain',
    cover: 'object-cover',
    fill: 'object-fill'
  }[objectFit];

  return (
    <div
      className={`relative overflow-hidden w-full bg-slate-50 flex items-center justify-center ${ratioClasses} ${containerClassName}`}
    >
      {/* Fallback Neutral Placeholder if image is missing or failed to load */}
      {hasError || !activeSrc ? (
        <div className="w-full h-full flex flex-col items-center justify-center p-3 text-center bg-slate-50 text-slate-500 select-none">
          <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center text-slate-400 mb-1.5 border border-slate-200/80 shadow-2xs">
            <Package className="w-5 h-5 text-slate-400" />
          </div>
          <span className="text-[9px] font-black uppercase tracking-wider text-slate-400 truncate max-w-[90%]">
            {category || 'EveryBazaar'}
          </span>
          <span className="text-xs font-bold text-slate-700 line-clamp-2 mt-0.5 max-w-[95%]">
            {alt}
          </span>
        </div>
      ) : (
        <>
          {/* Skeleton Indicator */}
          {isLoading && (
            <div className="absolute inset-0 bg-gradient-to-r from-slate-100 via-slate-200/60 to-slate-100 animate-pulse" />
          )}

          {/* Rendered Product Image */}
          <img
            src={activeSrc}
            alt={alt || `${category} product`}
            loading="lazy"
            onLoad={() => setIsLoading(false)}
            onError={() => {
              if (!hasError) {
                setHasError(true);
                setIsLoading(false);
              }
            }}
            className={`w-full h-full transition-all duration-300 ${fitClass} ${
              isLoading ? 'opacity-0 scale-95' : 'opacity-100 scale-100'
            } ${className}`}
            {...rest}
          />
        </>
      )}
    </div>
  );
};
