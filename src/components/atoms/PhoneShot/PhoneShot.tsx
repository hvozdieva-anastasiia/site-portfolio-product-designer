import type { CSSProperties } from 'react';
import type { Screen } from '../../../content/types';
import './PhoneShot.css';

/** Tallest frame shown: about an iPhone screen. Longer screens are cut at the bottom. */
const MAX_RATIO = 2.17;

type PhoneShotProps = Screen & {
  /** The first screens on a page load at once; the rest wait for the scroll. */
  loading?: 'lazy' | 'eager';
};

/**
 * One app screen, always top-aligned. Phones sit in a rounded device frame.
 * Desktop screens keep their own proportions and open full size on click, since
 * their text is too small to read in a column.
 */
export function PhoneShot({
  src,
  alt,
  width,
  height,
  device,
  loading = 'lazy',
}: PhoneShotProps) {
  const desktop = device === 'desktop';
  const ratio = desktop ? height / width : Math.min(height / width, MAX_RATIO);
  const frame = (
    <div
      className={desktop ? 'phone-shot phone-shot--desktop' : 'phone-shot'}
      style={{ '--phone-shot-ratio': `1 / ${ratio}` } as CSSProperties}
    >
      <img
        src={src}
        alt={alt}
        width={width}
        height={height}
        loading={loading}
        decoding="async"
      />
    </div>
  );
  if (!desktop) return frame;
  return (
    <a
      className="phone-shot-link"
      href={src}
      target="_blank"
      rel="noreferrer"
      aria-label={`Open full size: ${alt}`}
    >
      {frame}
    </a>
  );
}
