import React, { useState } from 'react';
import { STUDIO_MEDIA, createStudioPlaceholderSvg, MediaItem, responsiveSrcSet } from '../config/mediaAssets.ts';

interface Props {
  onQuoteClick: () => void;
}

interface PortfolioFormatItem {
  id: number;
  title: string;
  formatType: string;
  cat: 'wallpaper' | 'upholstery' | 'curtain' | 'waterfall' | 'hangers' | 'ring' | 'cards';
  specs: string;
  useCase: string;
  imageLabel: string;
  media: MediaItem;
}

const PortfolioPage: React.FC<Props> = ({ onQuoteClick }) => {
  const [filter, setFilter] = useState('all');

  const items: PortfolioFormatItem[] = [
    {
      id: 1,
      title: 'Hardbound Wallpaper Sample Book Format',
      formatType: 'Wallcovering Catalog Architecture',
      cat: 'wallpaper',
      specs: 'Hardbound Cover • Full-Repeat Drop Sheets • Concealed Post Binding',
      useCase: 'Designed for wallcovering editors and surface distributors presenting textured vinyl, non-woven, and digital mural collections.',
      imageLabel: 'Product Photograph',
      media: STUDIO_MEDIA.wallpaperCatalogBook,
    },
    {
      id: 2,
      title: 'Upholstery Fabric Swatch Book Format',
      formatType: 'Heavy-GSM Furniture Swatch Book',
      cat: 'upholstery',
      specs: 'Linen / PU Cover Options • Pinked Swatch Edges • Reinforced Spine',
      useCase: 'Engineered for sofa manufacturers, upholstery mills, and contract textile wholesalers showcasing heavy chenille, velvet, and bouclé ranges.',
      imageLabel: 'Illustrative Format Mockup',
      media: STUDIO_MEDIA.upholsteryBookPrimary,
    },
    {
      id: 3,
      title: 'Waterfall Swatch Hanger Format',
      formatType: 'Stepped Cascade Showroom Hanger',
      cat: 'waterfall',
      specs: 'Stepped Swatch Cascade • Rigid Header Card • Metal Hook Hardware',
      useCase: 'Built for showroom racks and sales representatives needing immediate visibility across all colourways in a fabric family.',
      imageLabel: 'Illustrative Format Mockup',
      media: STUDIO_MEDIA.waterfallHangerPrimary,
    },
    {
      id: 4,
      title: 'Large-Drop Curtain & Drapery Album Format',
      formatType: 'Oversized Drapery Presentation Album',
      cat: 'curtain',
      specs: 'Large-Format Drop Leaves • Brass Screw-Post Spine • Printed Shade Tags',
      useCase: 'Created for drapery, sheer, and blackout collections where buyers evaluate natural fabric hand-feel, drape, and light filtration.',
      imageLabel: 'Illustrative Format Mockup',
      media: STUDIO_MEDIA.curtainAlbumPrimary,
    },
    {
      id: 5,
      title: 'Portable Metal-Ring Swatch Set Format',
      formatType: 'Field Sales Feeler Ring Kit',
      cat: 'ring',
      specs: 'Snap-Lock Metal Ring • Reinforced Eyelet Grommets • Branded Header Tag',
      useCase: 'Ideal for field sales teams, trade show booths, and compact showroom sample libraries requiring full-hand feeler swatches.',
      imageLabel: 'Illustrative Format Mockup',
      media: STUDIO_MEDIA.ringSwatchPrimary,
    },
    {
      id: 6,
      title: 'Fabric Hanger Header Format',
      formatType: 'Full-Drop Showroom Header Hanger',
      cat: 'hangers',
      specs: 'Custom Printed Board Header • Screw-Fastened Grip • Chrome/Brass Hook',
      useCase: 'Used by home furnishing exporters and showroom merchandisers displaying full-length fabric drops on retail and exhibition rails.',
      imageLabel: 'Illustrative Format Mockup',
      media: STUDIO_MEDIA.waterfallHangerSecondary,
    },
    {
      id: 7,
      title: 'Mounted Sample Storyboard Card Format',
      formatType: 'Die-Cut Shade Card & Bi-Fold Folder',
      cat: 'cards',
      specs: 'Window-Mounted or Tipped Swatches • Custom Spec Printing • Binder-Ready',
      useCase: 'Tailored for architectural binder inserts, seasonal colour launches, and lightweight B2B sample mailers.',
      imageLabel: 'Illustrative Format Mockup',
      media: STUDIO_MEDIA.sampleCardsPrimary,
    },
    {
      id: 8,
      title: 'Full-Repeat Wallpaper Drop Display Format',
      formatType: 'Wallcovering Roll Cascade Presentation',
      cat: 'wallpaper',
      specs: 'Full-Width Pattern Drops • Sequential Colourway Layout',
      useCase: 'Showcases large-scale botanical, damask, and geometric wallcovering repeats for showroom inspection.',
      imageLabel: 'Illustrative Format Mockup',
      media: STUDIO_MEDIA.wallpaperRollDisplay,
    },
  ];

  const categories = [
    { key: 'all', label: 'All Formats' },
    { key: 'wallpaper', label: 'Wallpaper Books' },
    { key: 'upholstery', label: 'Upholstery Books' },
    { key: 'waterfall', label: 'Waterfall Cards' },
    { key: 'curtain', label: 'Curtain Albums' },
    { key: 'hangers', label: 'Fabric Hangers' },
    { key: 'ring', label: 'Ring Sets' },
    { key: 'cards', label: 'Sample Cards' },
  ];

  const filtered = filter === 'all' ? items : items.filter((i) => i.cat === filter);

  return (
    <div className="pt-24 bg-white">
      <section className="bg-navy text-white py-20 text-center">
        <div className="max-w-5xl mx-auto px-4">
          <span className="text-gold-light font-bold text-xs uppercase tracking-[0.25em] block mb-3">
            OEM Presentation Format Portfolio
          </span>
          <h1 className="text-4xl md:text-5xl font-extrabold mb-4">
            Product Format Showcase &amp; Presentation Styles
          </h1>
          <p className="text-lg text-gray-300 max-w-3xl mx-auto">
            Explore our core fabric and wallpaper presentation formats. Every project is custom-engineered around your textile specifications, swatch dimensions, and brand identity.
          </p>
        </div>
      </section>

      <section className="py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Category Filters */}
        <div className="flex flex-wrap justify-center gap-2 mb-12">
          {categories.map((c) => (
            <button
              key={c.key}
              onClick={() => setFilter(c.key)}
              className={`px-5 py-2.5 rounded-full text-xs font-bold uppercase tracking-widest transition-all ${
                filter === c.key
                  ? 'bg-gold text-white shadow-md'
                  : 'bg-softgray text-gray-500 hover:bg-gray-200'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>

        {/* Portfolio Grid */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
          {filtered.map((item) => (
            <div
              key={item.id}
              className="bg-softgray rounded-2xl overflow-hidden border border-gray-200 flex flex-col justify-between group hover:shadow-xl transition-all"
            >
              <div>
                <div className="aspect-[4/3] bg-navy/10 relative overflow-hidden border-b border-gray-200">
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
                          item.formatType.toUpperCase(),
                          item.specs
                        );
                      }}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      decoding="async"
                    />
                  </picture>
                  <div className="absolute top-3 left-3 bg-navy/90 backdrop-blur-sm text-gold-light text-[10px] font-bold uppercase tracking-wider px-3 py-1 rounded-full">
                    {item.imageLabel}
                  </div>
                </div>
                <div className="p-7">
                  <span className="text-[10px] font-black text-teal uppercase tracking-widest block mb-1">
                    {item.formatType}
                  </span>
                  <h3 className="text-xl font-bold text-navy mb-2">{item.title}</h3>
                  <p className="text-xs text-gray-500 mb-4 font-bold">{item.specs}</p>
                  <p className="text-xs text-charcoal/80 leading-relaxed bg-white p-4 rounded-xl border border-gray-100">
                    {item.useCase}
                  </p>
                </div>
              </div>
              <div className="px-7 pb-7">
                <button
                  onClick={onQuoteClick}
                  className="w-full py-3 bg-navy text-white text-xs font-bold uppercase rounded-lg hover:bg-gold hover:text-white transition-colors"
                >
                  Request Quote for This Format
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};

export default PortfolioPage;
