export const RESPONSIVE_IMAGE_WIDTHS = [480, 960, 1440] as const;

/**
 * Responsive WebP candidates generated from the master JPEGs. Widths that do not
 * exist for an asset fall back to the nearest generated size at build time.
 */
export function responsiveSrcSet(src: string): string {
  const base = src.replace(/\.(jpe?g|webp)$/i, '');
  return RESPONSIVE_IMAGE_WIDTHS.map((width) => `${base}-${width}.webp ${width}w`).join(', ');
}

export interface MediaItem {
  type: 'image' | 'video';
  src: string;
  alt: string;
  caption?: string;
  fallbackTitle?: string;
  fallbackSubtitle?: string;
}

export function createStudioPlaceholderSvg(
  title: string,
  subtitle: string,
  specLine: string
): string {
  const safeTitle = title.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const safeSubtitle = subtitle.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const safeSpec = specLine.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 900" width="1200" height="900">
    <defs>
      <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#0F172A" />
        <stop offset="55%" stop-color="#1E293B" />
        <stop offset="100%" stop-color="#111827" />
      </linearGradient>
      <linearGradient id="goldGrad" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stop-color="#C9A96E" />
        <stop offset="100%" stop-color="#E5C98B" />
      </linearGradient>
      <pattern id="grid" width="48" height="48" patternUnits="userSpaceOnUse">
        <path d="M 48 0 L 0 0 0 48" fill="none" stroke="#FFFFFF" stroke-width="1" stroke-opacity="0.045"/>
      </pattern>
    </defs>

    <rect width="1200" height="900" fill="url(#bg)" />
    <rect width="1200" height="900" fill="url(#grid)" />

    <rect x="44" y="44" width="1112" height="812" rx="18" fill="none" stroke="url(#goldGrad)" stroke-width="2" stroke-opacity="0.45" />

    <g transform="translate(88, 92)">
      <rect x="0" y="0" width="280" height="38" rx="19" fill="#C9A96E" fill-opacity="0.16" stroke="#C9A96E" stroke-opacity="0.55" />
      <text x="140" y="24" text-anchor="middle" fill="#E5C98B" font-family="Inter, system-ui, sans-serif" font-size="12" font-weight="700" letter-spacing="2.2">
        SAMPLINGHUB • DIGITEX STUDIO
      </text>
    </g>

    <g transform="translate(690, 170)">
      <rect x="0" y="0" width="380" height="480" rx="14" fill="#1E293B" stroke="#C9A96E" stroke-width="2.5" stroke-opacity="0.7" />
      <rect x="20" y="24" width="340" height="72" rx="8" fill="#0F172A" stroke="#C9A96E" stroke-opacity="0.45" />
      <text x="190" y="55" text-anchor="middle" fill="#C9A96E" font-family="Inter, system-ui, sans-serif" font-size="14" font-weight="800" letter-spacing="3">
        SAMPLINGHUB
      </text>
      <text x="190" y="77" text-anchor="middle" fill="#94A3B8" font-family="Inter, system-ui, sans-serif" font-size="10" font-weight="600" letter-spacing="1.5">
        CUSTOM TEXTILE PRESENTATION
      </text>

      <rect x="28" y="118" width="324" height="54" rx="6" fill="#334155" stroke="#64748B" stroke-opacity="0.4" />
      <rect x="28" y="182" width="324" height="54" rx="6" fill="#475569" stroke="#94A3B8" stroke-opacity="0.4" />
      <rect x="28" y="246" width="324" height="54" rx="6" fill="#64748B" stroke="#CBD5E1" stroke-opacity="0.4" />
      <rect x="28" y="310" width="324" height="54" rx="6" fill="#94A3B8" stroke="#E2E8F0" stroke-opacity="0.4" />
      <rect x="28" y="374" width="324" height="54" rx="6" fill="#C9A96E" fill-opacity="0.85" />
    </g>

    <g transform="translate(88, 300)">
      <text x="0" y="0" fill="#C9A96E" font-family="Inter, system-ui, sans-serif" font-size="14" font-weight="700" letter-spacing="3">
        ${safeSubtitle}
      </text>
      <text x="0" y="56" fill="#FFFFFF" font-family="Inter, system-ui, sans-serif" font-size="40" font-weight="800">
        ${safeTitle}
      </text>
      <rect x="0" y="86" width="110" height="4" rx="2" fill="url(#goldGrad)" />
      <text x="0" y="136" fill="#CBD5E1" font-family="Inter, system-ui, sans-serif" font-size="18" font-weight="500">
        ${safeSpec}
      </text>
    </g>

    <g transform="translate(88, 760)">
      <rect x="0" y="0" width="1024" height="54" rx="10" fill="#0F172A" fill-opacity="0.82" stroke="#334155" />
      <text x="28" y="33" fill="#E2E8F0" font-family="Inter, system-ui, sans-serif" font-size="13" font-weight="600" letter-spacing="1">
        OEM FABRIC SAMPLING SOLUTIONS • CUSTOM SPECIFICATIONS • CENTRALISED QUALITY INSPECTION
      </text>
      <text x="996" y="33" text-anchor="end" fill="#C9A96E" font-family="Inter, system-ui, sans-serif" font-size="13" font-weight="700">
        EST. 2011
      </text>
    </g>
  </svg>`;

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export const STUDIO_MEDIA = {
  heroShowcase: {
    type: 'image' as const,
    src: '/images/wallpaper-catalog-book.jpg',
    alt: 'Custom hardbound wallcovering and textile sample catalog book opened on presentation table',
    caption: 'Product Photograph: Hardbound wallcovering and textile sample catalog format',
    fallbackTitle: 'OEM Fabric Sampling Solutions',
    fallbackSubtitle: 'THANE-BHIWANDI • ESTABLISHED 2011',
  },
  factoryBhiwandi: {
    type: 'image' as const,
    src: '/images/upholstery-swatch-book-2.jpg',
    alt: 'Illustrative format mockup of hardbound upholstery fabric swatch book with pinked fabric swatches',
    caption: 'Illustrative Format Mockup: Hardbound upholstery swatch book architecture',
    fallbackTitle: 'Centralised Quality & Partner Coordination',
    fallbackSubtitle: 'DIGITEX STUDIO • THANE-BHIWANDI',
  },
  wallpaperCatalogBook: {
    type: 'image' as const,
    src: '/images/wallpaper-catalog-book.jpg',
    alt: 'Hardbound wallpaper sample book opened to full-pattern wallcovering sheets',
    caption: 'Product Photograph: Hardbound wallpaper catalog format with full-repeat sheets',
    fallbackTitle: 'Wallpaper Sample Books',
    fallbackSubtitle: 'CUSTOM WALLCOVERING CATALOGS',
  },
  wallpaperRollDisplay: {
    type: 'image' as const,
    src: '/images/wallpaper-roll-display.jpg',
    alt: 'Illustrative display of patterned wallpaper roll drops showing repeat alignment',
    caption: 'Illustrative Format Mockup: Full-repeat wallcovering drop presentation',
    fallbackTitle: 'Wallcovering Pattern Repeats',
    fallbackSubtitle: 'SHOWROOM PRESENTATION FORMAT',
  },
  upholsteryBookPrimary: {
    type: 'image' as const,
    src: '/images/upholstery-swatch-book.jpg',
    alt: 'Illustrative format mockup of a custom hardbound upholstery fabric swatch book',
    caption: 'Illustrative Format Mockup: Hardbound upholstery fabric swatch book with stepped swatches',
    fallbackTitle: 'Upholstery Swatch Books',
    fallbackSubtitle: 'CUSTOM HARDBOUND FORMAT',
  },
  upholsteryBookSecondary: {
    type: 'image' as const,
    src: '/images/upholstery-swatch-book-2.jpg',
    alt: 'Illustrative format mockup showing close-up of pinked upholstery fabric swatches in hardbound cover',
    caption: 'Illustrative Format Mockup: Close-up of pinked upholstery swatches and spine casing',
    fallbackTitle: 'Upholstery Spine & Swatch Detail',
    fallbackSubtitle: 'CUSTOM BOARD & COVER SPECIFICATION',
  },
  curtainAlbumPrimary: {
    type: 'image' as const,
    src: '/images/curtain-fabric-album.jpg',
    alt: 'Illustrative format mockup of a large-format curtain and drapery fabric sample album',
    caption: 'Illustrative Format Mockup: Large-format curtain and drapery sample album',
    fallbackTitle: 'Curtain & Drapery Sample Albums',
    fallbackSubtitle: 'FULL-DROP DRAPERY PRESENTATION',
  },
  curtainAlbumSecondary: {
    type: 'image' as const,
    src: '/images/curtain-fabric-album-2.jpg',
    alt: 'Illustrative format mockup showing brass screw-post spine and header tags on drapery album',
    caption: 'Illustrative Format Mockup: Screw-post binding and individual fabric header cards',
    fallbackTitle: 'Drapery Header & Binding Detail',
    fallbackSubtitle: 'CUSTOM SCREW-POST ARCHITECTURE',
  },
  waterfallHangerPrimary: {
    type: 'image' as const,
    src: '/images/waterfall-hanger.jpg',
    alt: 'Illustrative format mockup of a custom waterfall fabric swatch hanger with metal hook',
    caption: 'Illustrative Format Mockup: Stepped cascade waterfall hanger with branded header card',
    fallbackTitle: 'Waterfall Swatch Hangers',
    fallbackSubtitle: 'CASCADING COLOURWAY PRESENTATION',
  },
  waterfallHangerSecondary: {
    type: 'image' as const,
    src: '/images/waterfall-hanger-2.jpg',
    alt: 'Illustrative format mockup of a fabric hanger header card and pinked fabric cascade',
    caption: 'Illustrative Format Mockup: Header card branding and stepped fabric assembly',
    fallbackTitle: 'Fabric Hanger Header Detail',
    fallbackSubtitle: 'SHOWROOM RACK DISPLAY FORMAT',
  },
  ringSwatchPrimary: {
    type: 'image' as const,
    src: '/images/ring-swatch-set.jpg',
    alt: 'Illustrative format mockup of a portable metal ring fabric swatch set with eyelet grommet',
    caption: 'Illustrative Format Mockup: Portable metal-ring swatch set with printed specification tag',
    fallbackTitle: 'Portable Ring Swatch Sets',
    fallbackSubtitle: 'METAL RING & EYELET GROMMET',
  },
  ringSwatchSecondary: {
    type: 'image' as const,
    src: '/images/ring-swatch-set-2.jpg',
    alt: 'Illustrative format mockup of fanned upholstery fabric swatches on a metal ring',
    caption: 'Illustrative Format Mockup: Fanned textile feeler swatches for tactile inspection',
    fallbackTitle: 'Feeler Ring Swatch Assembly',
    fallbackSubtitle: 'PORTABLE FIELD SALES FORMAT',
  },
  sampleCardsPrimary: {
    type: 'image' as const,
    src: '/images/sample-cards-storyboard.jpg',
    alt: 'Illustrative format mockup of custom mounted fabric sample cards and bi-fold storyboard folder',
    caption: 'Illustrative Format Mockup: Die-cut window sample card and bi-fold storyboard folder',
    fallbackTitle: 'Fabric Sample Storyboard Cards',
    fallbackSubtitle: 'CUSTOM SHADE & SPEC CARDS',
  },
  sampleCardsSecondary: {
    type: 'image' as const,
    src: '/images/sample-cards-storyboard-2.jpg',
    alt: 'Illustrative format mockup of flat fabric shade cards with printed specification lines',
    caption: 'Illustrative Format Mockup: Mounted fabric shade cards with custom specification layout',
    fallbackTitle: 'Mounted Shade Card Layout',
    fallbackSubtitle: 'ARCHITECTURAL BINDER & MAILER CARDS',
  },
};

export const HERO_MEDIA_ITEMS: MediaItem[] = [
  STUDIO_MEDIA.wallpaperCatalogBook,
  STUDIO_MEDIA.upholsteryBookPrimary,
  STUDIO_MEDIA.waterfallHangerPrimary,
  STUDIO_MEDIA.curtainAlbumPrimary,
  STUDIO_MEDIA.sampleCardsPrimary,
];

export const PRODUCT_MEDIA_GALLERIES: Record<string, MediaItem[]> = {
  'wallpaper-catalogs': [
    STUDIO_MEDIA.wallpaperCatalogBook,
    STUDIO_MEDIA.wallpaperRollDisplay,
    STUDIO_MEDIA.sampleCardsPrimary,
  ],
  'upholstery-swatch-books': [
    STUDIO_MEDIA.upholsteryBookPrimary,
    STUDIO_MEDIA.upholsteryBookSecondary,
    STUDIO_MEDIA.sampleCardsPrimary,
  ],
  'curtain-fabric-books': [
    STUDIO_MEDIA.curtainAlbumPrimary,
    STUDIO_MEDIA.curtainAlbumSecondary,
    STUDIO_MEDIA.waterfallHangerPrimary,
  ],
  'waterfall-cards': [
    STUDIO_MEDIA.waterfallHangerPrimary,
    STUDIO_MEDIA.waterfallHangerSecondary,
    STUDIO_MEDIA.sampleCardsPrimary,
  ],
  'fabric-hangers': [
    STUDIO_MEDIA.waterfallHangerSecondary,
    STUDIO_MEDIA.waterfallHangerPrimary,
    STUDIO_MEDIA.curtainAlbumPrimary,
  ],
  'ring-swatch-sets': [
    STUDIO_MEDIA.ringSwatchPrimary,
    STUDIO_MEDIA.ringSwatchSecondary,
    STUDIO_MEDIA.upholsteryBookPrimary,
  ],
  'sample-cards': [
    STUDIO_MEDIA.sampleCardsPrimary,
    STUDIO_MEDIA.sampleCardsSecondary,
    STUDIO_MEDIA.upholsteryBookPrimary,
  ],
};
