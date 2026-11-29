import React from 'react';

export interface BrandLogoProps {
  variant?: 'horizontal' | 'compact' | 'symbol' | 'badge' | 'light' | 'dark' | 'monochrome' | 'merchant';
  size?: 'small' | 'medium' | 'large' | number;
  showTagline?: boolean;
  className?: string;
  linkToHome?: boolean;
  onClick?: () => void;
  alt?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  variant = 'horizontal',
  size = 'medium',
  showTagline = true,
  className = '',
  linkToHome = false,
  onClick,
  alt = 'EveryBazaar — Shop more. Save more. Live better.'
}) => {
  // Determine asset source based on variant
  let src = '/brand/EveryBazaar-Primary-Logo.png';

  if (variant === 'badge' || variant === 'symbol') {
    src = '/brand/EveryBazaar-Favicon.png';
  } else if (variant === 'compact') {
    src = '/brand/EveryBazaar-Primary-Logo.png';
  } else if (variant === 'dark') {
    src = '/brand/EveryBazaar-Primary-Logo.png';
  } else if (variant === 'light' || variant === 'horizontal') {
    src = '/brand/EveryBazaar-Primary-Logo.png';
  } else if (variant === 'monochrome') {
    src = '/brand/EveryBazaar-Primary-Logo.png';
  } else if (variant === 'merchant') {
    src = '/brand/apps/EveryBazaar-Seller-App.png';
  }

  // Dimension mapping
  let heightClass = 'h-10';
  let inlineHeight = typeof size === 'number' ? size : undefined;

  if (typeof size === 'string') {
    if (variant === 'symbol' || variant === 'badge') {
      switch (size) {
        case 'small':
          heightClass = 'h-8 w-8';
          break;
        case 'medium':
          heightClass = 'h-10 w-10';
          break;
        case 'large':
          heightClass = 'h-14 w-14';
          break;
      }
    } else if (variant === 'compact') {
      switch (size) {
        case 'small':
          heightClass = 'h-8 w-auto';
          break;
        case 'medium':
          heightClass = 'h-10 w-auto';
          break;
        case 'large':
          heightClass = 'h-12 w-auto';
          break;
      }
    } else {
      switch (size) {
        case 'small':
          heightClass = 'h-9 w-auto';
          break;
        case 'medium':
          heightClass = 'h-12 w-auto';
          break;
        case 'large':
          heightClass = 'h-16 w-auto';
          break;
      }
    }
  }

  const isSquare = variant === 'symbol' || variant === 'badge';

  const imageElement = (
    <img
      src={src}
      alt={alt}
      style={inlineHeight ? { height: `${inlineHeight}px`, width: isSquare ? `${inlineHeight}px` : 'auto' } : undefined}
      className={`shrink-0 object-contain select-none transition-transform duration-200 ${heightClass} ${className}`}
      loading="eager"
    />
  );

  if (linkToHome) {
    return (
      <a
        href="/"
        onClick={(e) => {
          if (onClick) {
            e.preventDefault();
            onClick();
          }
        }}
        className="inline-flex items-center shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 rounded-lg group"
        title="EveryBazaar — Home"
      >
        {imageElement}
      </a>
    );
  }

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className="inline-flex items-center shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 rounded-lg border-0 bg-transparent p-0"
        title="EveryBazaar"
      >
        {imageElement}
      </button>
    );
  }

  return imageElement;
};

export default BrandLogo;
