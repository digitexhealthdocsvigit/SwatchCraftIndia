import React from 'react';
import { ViewState, VIEW_TO_PATH, handleSpaLinkClick } from '../App.tsx';
import { STUDIO_MEDIA, createStudioPlaceholderSvg, responsiveSrcSet } from '../config/mediaAssets.ts';

interface FeaturedProductsProps {
  onSelectProduct: (view: ViewState) => void;
  onViewAll: () => void;
  onQuoteClick: () => void;
}

const FeaturedProducts: React.FC<FeaturedProductsProps> = ({
  onSelectProduct,
  onViewAll,
  onQuoteClick,
}) => {
  const products = [
    {
      id: 'product-wallpaper' as ViewState,
      name: 'Wallpaper Sample Books',
      category: 'Wallcovering Catalogs',
      media: STUDIO_MEDIA.wallpaperCatalogBook,
      specs: [
        'Hardbound cover & concealed post binding',
        'Custom board weight & protective lamination',
        'Full-repeat pattern sheets & room-scene inserts',
      ],
      formatLabel: 'Custom Hardbound Format',
      coordinationNote: 'Quoted per specification',
      badge: 'Core Format',
    },
    {
      id: 'product-upholstery' as ViewState,
      name: 'Upholstery Swatch Books',
      category: 'Furniture & Contract Fabrics',
      media: STUDIO_MEDIA.upholsteryBookPrimary,
      specs: [
        'Custom hardbound cover with bookcloth or PU wrap',
        'Precision pinked or sealed swatch edges',
        'Stepped cascade or page-by-page mounting',
      ],
      formatLabel: 'Heavy-GSM Textile Format',
      coordinationNote: 'Quoted per specification',
      badge: 'Export Format',
    },
    {
      id: 'product-waterfall' as ViewState,
      name: 'Waterfall Swatch Hangers',
      category: 'Showroom Cascade Cards',
      media: STUDIO_MEDIA.waterfallHangerPrimary,
      specs: [
        'Bi-fold, tri-fold, or single-header waterfall layout',
        'Custom board weight with matte or gloss finish',
        'Integrated metal hook or handle cutout options',
      ],
      formatLabel: 'Stepped Cascade Format',
      coordinationNote: 'Quoted per specification',
      badge: 'Showroom Format',
    },
    {
      id: 'product-curtain' as ViewState,
      name: 'Curtain & Drapery Albums',
      category: 'Sheer & Drapery Collections',
      media: STUDIO_MEDIA.curtainAlbumPrimary,
      specs: [
        'Oversized drop format to demonstrate true fabric drape',
        'Brass or nickel screw-post spine construction',
        'Custom printed shade tags & technical spec sheets',
      ],
      formatLabel: 'Large-Drop Album Format',
      coordinationNote: 'Quoted per specification',
    },
    {
      id: 'product-ring-swatch' as ViewState,
      name: 'Ring Swatch Sets',
      category: 'Portable Sales Kits',
      media: STUDIO_MEDIA.ringSwatchPrimary,
      specs: [
        'Heavy-duty snap-lock metal rings in custom finishes',
        'Reinforced metal eyelet grommets prevent tearing',
        'Custom printed top header card with brand identity',
      ],
      formatLabel: 'Portable Feeler Format',
      coordinationNote: 'Quoted per specification',
    },
    {
      id: 'product-sample-cards' as ViewState,
      name: 'Fabric Sample Cards',
      category: 'Shade Cards & Storyboards',
      media: STUDIO_MEDIA.sampleCardsPrimary,
      specs: [
        'Die-cut window mounts or surface-tipped swatches',
        'Full CMYK + Pantone technical specification printing',
        'Ideal for architectural binders & trade show handouts',
      ],
      formatLabel: 'Mounted Shade Card Format',
      coordinationNote: 'Quoted per specification',
    },
  ];

  return (
    <section className="py-20 bg-softgray border-y border-gray-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-12 gap-6">
          <div>
            <span className="text-gold font-bold text-xs uppercase tracking-widest block mb-2">
              Custom OEM Presentation Formats
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-navy">
              Core Swatch Book &amp; Sample Formats
            </h2>
            <p className="text-charcoal/75 text-base mt-2 max-w-2xl">
              Custom-coordinated fabric and wallpaper presentation systems tailored for textile mills, furnishing editors, and B2B distributors.
            </p>
          </div>
          <a
            href="/products"
            onClick={(e) => handleSpaLinkClick(e, 'products-overview', () => onViewAll())}
            className="bg-navy hover:bg-navy/90 text-white font-bold px-6 py-3.5 rounded-lg text-xs uppercase tracking-wider transition-all flex items-center gap-2 flex-shrink-0"
          >
            View All 7 Formats
            <svg className="w-4 h-4 text-gold-light" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 8l4 4m0 0l-4 4m4-4H3" />
            </svg>
          </a>
        </div>

        {/* 6-Card Product Grid */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
          {products.map((item) => (
            <div
              key={item.id}
              className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col justify-between group"
            >
              <div>
                {/* Product Image Container */}
                <div
                  onClick={() => onSelectProduct(item.id)}
                  className="relative aspect-[4/3] bg-navy/5 overflow-hidden cursor-pointer border-b border-gray-100"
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
                          item.name,
                          item.category.toUpperCase(),
                          item.specs[0]
                        );
                      }}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      decoding="async"
                    />
                  </picture>
                  {item.badge && (
                    <span className="absolute top-3 left-3 bg-navy text-gold-light text-[10px] font-bold uppercase tracking-wider px-3 py-1 rounded-full shadow">
                      {item.badge}
                    </span>
                  )}
                  <span className="absolute bottom-3 right-3 bg-white/95 backdrop-blur-sm text-navy text-[11px] font-bold px-2.5 py-1 rounded shadow-sm">
                    {item.formatLabel}
                  </span>
                </div>

                {/* Card Content */}
                <div className="p-6">
                  <p className="text-[11px] font-bold text-teal uppercase tracking-wider mb-1">
                    {item.category}
                  </p>
                  <h3 className="text-xl font-bold text-navy mb-4">
                    <a
                      href={VIEW_TO_PATH[item.id]}
                      onClick={(e) => handleSpaLinkClick(e, item.id, onSelectProduct)}
                      className="hover:text-gold transition-colors"
                    >
                      {item.name}
                    </a>
                  </h3>

                  <ul className="space-y-2 mb-6">
                    {item.specs.map((spec, idx) => (
                      <li key={idx} className="flex items-start text-xs text-charcoal/80 leading-relaxed">
                        <span className="text-gold font-bold mr-2">•</span>
                        <span>{spec}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Card Footer */}
              <div className="px-6 py-4 bg-softgray/60 border-t border-gray-100 flex items-center justify-between">
                <span className="text-xs font-semibold text-charcoal/70">
                  {item.coordinationNote}
                </span>
                <div className="flex items-center gap-3">
                  <button
                    onClick={onQuoteClick}
                    className="text-xs font-bold text-gold hover:text-navy uppercase tracking-wider transition-colors"
                  >
                    Get Quote
                  </button>
                  <a
                    href={VIEW_TO_PATH[item.id]}
                    onClick={(e) => handleSpaLinkClick(e, item.id, onSelectProduct)}
                    className="bg-navy hover:bg-gold text-white hover:text-white text-xs font-bold px-3.5 py-2 rounded-lg transition-colors"
                  >
                    Specs →
                  </a>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default FeaturedProducts;
