import React from 'react';
import { STUDIO_MEDIA, createStudioPlaceholderSvg, responsiveSrcSet } from '../config/mediaAssets.ts';

interface GalleryProps {
  onFullPortfolio?: () => void;
}

const Gallery: React.FC<GalleryProps> = ({ onFullPortfolio }) => {
  const showcaseItems = [
    {
      title: 'Hardbound Wallpaper Catalog Format',
      category: 'Product Photograph • Wallcovering Format',
      media: STUDIO_MEDIA.wallpaperCatalogBook,
    },
    {
      title: 'Upholstery Fabric Swatch Book Format',
      category: 'Illustrative Format Mockup • Furniture Textiles',
      media: STUDIO_MEDIA.upholsteryBookPrimary,
    },
    {
      title: 'Stepped Waterfall Swatch Hanger Format',
      category: 'Illustrative Format Mockup • Showroom Display',
      media: STUDIO_MEDIA.waterfallHangerPrimary,
    },
    {
      title: 'Curtain & Drapery Sample Album Format',
      category: 'Illustrative Format Mockup • Drapery Collections',
      media: STUDIO_MEDIA.curtainAlbumPrimary,
    },
    {
      title: 'Portable Metal Ring Swatch Set Format',
      category: 'Illustrative Format Mockup • Field Sales Kits',
      media: STUDIO_MEDIA.ringSwatchPrimary,
    },
    {
      title: 'Mounted Sample Storyboard Card Format',
      category: 'Illustrative Format Mockup • Architectural Binders',
      media: STUDIO_MEDIA.sampleCardsPrimary,
    },
  ];

  return (
    <section className="py-20 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-12 gap-4">
          <div>
            <span className="text-gold font-bold text-xs uppercase tracking-widest block mb-2">
              Presentation Format Gallery
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-navy">
              Custom Swatch &amp; Catalog Format Examples
            </h2>
            <p className="text-charcoal/75 text-sm mt-2 max-w-2xl">
              Explore our core textile and wallcovering presentation architectures. Each format is custom-built to your collection dimensions, swatch count, and cover branding specifications.
            </p>
          </div>
          {onFullPortfolio && (
            <a
              href="/portfolio"
              onClick={(e) => {
                if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                e.preventDefault();
                onFullPortfolio();
              }}
              className="text-navy hover:text-gold font-bold text-xs uppercase tracking-wider flex items-center gap-1.5 transition-colors"
            >
              Explore Full Format Portfolio
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 8l4 4m0 0l-4 4m4-4H3" />
              </svg>
            </a>
          )}
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {showcaseItems.map((item, idx) => (
            <div
              key={idx}
              onClick={onFullPortfolio}
              className="group relative aspect-[4/3] rounded-xl overflow-hidden border border-gray-200 bg-navy/5 cursor-pointer shadow-sm hover:shadow-lg transition-all"
            >
              <picture className="w-full h-full block">
                <source srcSet={responsiveSrcSet(item.media.src)} sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 400px" type="image/webp" />
                <img
                  src={item.media.src}
                  alt={item.media.alt}
                  width={600}
                  height={450}
                  loading="lazy"
                  onError={(e) => {
                    const target = e.currentTarget;
                    target.onerror = null;
                    target.src = createStudioPlaceholderSvg(
                      item.title,
                      item.category.toUpperCase(),
                      item.media.caption || 'Custom B2B Swatch Presentation'
                    );
                  }}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  decoding="async"
                />
              </picture>
              <div className="absolute inset-0 bg-gradient-to-t from-navy/90 via-navy/35 to-transparent flex flex-col justify-end p-5">
                <span className="text-[11px] font-bold text-gold-light uppercase tracking-wider">
                  {item.category}
                </span>
                <h3 className="text-base font-bold text-white mt-0.5">{item.title}</h3>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Gallery;
