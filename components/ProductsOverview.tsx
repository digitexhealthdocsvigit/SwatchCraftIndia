import React, { useState } from 'react';
import { ViewState, VIEW_TO_PATH, handleSpaLinkClick } from '../App.tsx';
import { STUDIO_MEDIA, createStudioPlaceholderSvg, MediaItem, responsiveSrcSet } from '../config/mediaAssets.ts';

interface Props {
  onNavigate: (view: ViewState) => void;
  onQuoteClick: () => void;
  onSamplePackClick: () => void;
}

interface ProductSummary {
  id: ViewState;
  name: string;
  tag: string;
  desc: string;
  specs: string[];
  formatArchitecture: string;
  customizationScope: string;
  idealFor: string;
  cat: 'books' | 'waterfall' | 'hangers' | 'cards';
  media: MediaItem;
}

const ProductsOverview: React.FC<Props> = ({ onNavigate, onQuoteClick, onSamplePackClick }) => {
  const [filter, setFilter] = useState<'all' | 'books' | 'waterfall' | 'hangers' | 'cards'>('all');

  const products: ProductSummary[] = [
    {
      id: 'product-wallpaper',
      name: 'Wallpaper Sample Books',
      tag: 'Wallcovering Catalogs',
      desc: 'Heavy-duty hardbound wallpaper and wallcovering sample books engineered for full-repeat sheets, embossed vinyls, and room-scene photography inserts.',
      specs: [
        'Custom board weight & protective lamination',
        'Concealed screw-post or hardbound spine',
        'Full-repeat pattern sheet mounting',
        'Foil stamping, Spot UV & linen cover options',
      ],
      formatArchitecture: 'Hardbound / Concealed Post',
      customizationScope: 'Quoted per specification',
      idealFor: 'Wallpaper brands, wallcovering editors, interior surface distributors',
      cat: 'books',
      media: STUDIO_MEDIA.wallpaperCatalogBook,
    },
    {
      id: 'product-upholstery',
      name: 'Upholstery Swatch Books',
      tag: 'Furniture & Contract Fabrics',
      desc: 'Hardbound upholstery fabric swatch books designed for heavy-GSM furniture textiles, featuring reinforced spines and precision pinked or sealed edges.',
      specs: [
        'Stepped cascade or page-by-page swatch layouts',
        'Precision zig-zag pinked or overlocked edges',
        'Custom spine depth for heavy-GSM textiles',
        'Woven linen, buckram, or PU leatherette covers',
      ],
      formatArchitecture: 'Hardbound / Screw-Post Spine',
      customizationScope: 'Quoted per specification',
      idealFor: 'Upholstery mills, sofa manufacturers, contract fabric wholesalers',
      cat: 'books',
      media: STUDIO_MEDIA.upholsteryBookPrimary,
    },
    {
      id: 'product-curtain',
      name: 'Curtain & Drapery Sample Albums',
      tag: 'Sheer & Drapery Collections',
      desc: 'Large-format curtain and drapery sample albums designed to demonstrate natural textile drape, hand-feel, and light filtration across full-height drops.',
      specs: [
        'Oversized drop format for true drape evaluation',
        'Brass or nickel screw-post binding hardware',
        'Individual printed shade & composition header tags',
        'Protective hardbound outer cover',
      ],
      formatArchitecture: 'Large-Drop Screw-Post Album',
      customizationScope: 'Quoted per specification',
      idealFor: 'Drapery editors, sheer fabric mills, hospitality furnishing suppliers',
      cat: 'books',
      media: STUDIO_MEDIA.curtainAlbumPrimary,
    },
    {
      id: 'product-waterfall',
      name: 'Waterfall Swatch Hangers',
      tag: 'Stepped Cascade Cards',
      desc: 'Single-header, bi-fold, and tri-fold waterfall swatch cards that present complete colourway families in a stepped cascade.',
      specs: [
        'Single, bi-fold, or tri-fold stepped cascade',
        'Custom board thickness with matte/gloss lamination',
        'Integrated metal hook or die-cut handle options',
        'Full specification table & barcode printing on reverse',
      ],
      formatArchitecture: 'Stepped Cascade Mount',
      customizationScope: 'Quoted per specification',
      idealFor: 'Fabric wholesalers, export buying houses, showroom display racks',
      cat: 'waterfall',
      media: STUDIO_MEDIA.waterfallHangerPrimary,
    },
    {
      id: 'product-hanger',
      name: 'Fabric Hanger Headers',
      tag: 'Showroom Display Hangers',
      desc: 'Rigid board hanger headers with custom hook hardware and mechanical fastening for full-length showroom fabric drops.',
      specs: [
        'Reinforced board header with custom branding',
        'Chrome, brass, or matte black hook hardware',
        'Screw-post or adhesive clamping for heavy drops',
        'Double-sided brand & collection identification',
      ],
      formatArchitecture: 'Rigid Header + Hook Hardware',
      customizationScope: 'Quoted per specification',
      idealFor: 'Retail fabric showrooms, trade exhibition booths, textile agents',
      cat: 'hangers',
      media: STUDIO_MEDIA.waterfallHangerSecondary,
    },
    {
      id: 'product-ring-swatch',
      name: 'Ring Swatch Sets',
      tag: 'Portable Feeler Rings',
      desc: 'Portable metal-ring swatch sets with reinforced eyelet grommets, allowing field sales teams and designers to handle each fabric swatch individually.',
      specs: [
        'Heavy-duty snap-lock metal rings in multiple diameters',
        'Reinforced metal eyelet grommets on every swatch',
        'Custom printed top brand header card',
        'Individual backing labels with SKU & care icons',
      ],
      formatArchitecture: 'Metal Ring + Grommet Assembly',
      customizationScope: 'Quoted per specification',
      idealFor: 'Field sales representatives, interior designers, trade show kits',
      cat: 'hangers',
      media: STUDIO_MEDIA.ringSwatchPrimary,
    },
    {
      id: 'product-sample-cards',
      name: 'Fabric Sample Storyboard Cards',
      tag: 'Shade Cards & Binders',
      desc: 'Die-cut window cards and surface-mounted fabric shade folders tailored for architectural binders, colour cards, and B2B mailers.',
      specs: [
        'Die-cut window mounts or precision surface tipping',
        'High-resolution CMYK + Pantone offset printing',
        '3-hole or 4-hole punch options for ring binders',
        'Compact profile for international courier mailouts',
      ],
      formatArchitecture: 'Flat Card / Bi-Fold Folder',
      customizationScope: 'Quoted per specification',
      idealFor: 'Apparel & shirting mills, architectural specifiers, B2B mailers',
      cat: 'cards',
      media: STUDIO_MEDIA.sampleCardsPrimary,
    },
  ];

  const filteredProducts = filter === 'all' ? products : products.filter((p) => p.cat === filter);

  return (
    <div className="pt-24 bg-white">
      {/* Hero Banner */}
      <section className="bg-navy text-white py-20 border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <span className="text-gold-light font-bold text-xs uppercase tracking-widest block mb-3">
            OEM Fabric Sampling Solutions • Thane-Bhiwandi, India
          </span>
          <h1 className="text-3xl sm:text-5xl font-extrabold mb-6 max-w-3xl leading-tight">
            Custom Swatch Books, Waterfall Hangers &amp; Presentation Formats
          </h1>
          <p className="text-base sm:text-lg text-gray-300 max-w-2xl mb-8 leading-relaxed">
            Compare all 7 core presentation architectures coordinated by SamplingHub (Digitex Studio). Every format is custom-built to your collection dimensions, board weight, and branding specifications.
          </p>
          <div className="flex flex-wrap gap-4">
            <button
              onClick={onQuoteClick}
              className="px-7 py-3.5 bg-gold hover:bg-gold/90 text-white font-bold rounded-lg uppercase tracking-wider text-xs transition-all"
            >
              Request Custom Quote
            </button>
            <button
              onClick={onSamplePackClick}
              className="px-7 py-3.5 bg-white/10 hover:bg-white/20 text-white border border-white/20 font-bold rounded-lg uppercase tracking-wider text-xs transition-all"
            >
              Order Reference Sample Pack
            </button>
          </div>
        </div>
      </section>

      {/* Filter Bar & Product Grid */}
      <section className="py-16 bg-softgray border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-10">
            <div className="flex flex-wrap gap-2">
              {[
                { key: 'all', label: 'All 7 Formats' },
                { key: 'books', label: 'Hardbound Books & Catalogs' },
                { key: 'waterfall', label: 'Waterfall Cascades' },
                { key: 'hangers', label: 'Hangers & Ring Sets' },
                { key: 'cards', label: 'Sample Storyboard Cards' },
              ].map((tab) => (
                <button
                  key={tab.key}
                  onClick={() => setFilter(tab.key as typeof filter)}
                  className={`px-4 py-2.5 rounded-lg text-xs font-bold uppercase tracking-wider transition-all ${
                    filter === tab.key
                      ? 'bg-navy text-gold-light shadow-sm'
                      : 'bg-white text-charcoal hover:bg-gray-100 border border-gray-200'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            <p className="text-xs font-semibold text-charcoal/70">
              Showing {filteredProducts.length} of {products.length} B2B Formats
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {filteredProducts.map((p) => (
              <div
                key={p.id}
                className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm hover:shadow-xl transition-all flex flex-col justify-between group"
              >
                <div>
                  <div
                    onClick={() => onNavigate(p.id)}
                    className="aspect-[4/3] bg-navy/5 relative overflow-hidden cursor-pointer border-b border-gray-100"
                  >
                    <picture className="w-full h-full block">
                      <source srcSet={responsiveSrcSet(p.media.src)} sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 400px" type="image/webp" />
                      <img
                        src={p.media.src}
                        alt={p.media.alt}
                        width={600}
                        height={450}
                        loading="lazy"
                        onError={(e) => {
                          const target = e.currentTarget;
                          target.onerror = null;
                          target.src = createStudioPlaceholderSvg(
                            p.name,
                            p.tag.toUpperCase(),
                            p.specs[0]
                          );
                        }}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        decoding="async"
                      />
                    </picture>
                    <span className="absolute top-3 left-3 bg-navy/90 text-gold-light text-[10px] font-bold px-3 py-1 rounded-full uppercase tracking-wider">
                      {p.tag}
                    </span>
                  </div>

                  <div className="p-6">
                    <h3 className="text-xl font-bold text-navy mb-2">
                      <a
                        href={VIEW_TO_PATH[p.id]}
                        onClick={(e) => handleSpaLinkClick(e, p.id, onNavigate)}
                        className="hover:text-gold transition-colors"
                      >
                        {p.name}
                      </a>
                    </h3>
                    <p className="text-xs text-charcoal/75 mb-5 leading-relaxed">{p.desc}</p>

                    <div className="space-y-2 mb-6">
                      {p.specs.map((s, i) => (
                        <div key={i} className="flex items-start text-xs text-charcoal/85">
                          <span className="text-gold mr-2 font-bold">✓</span>
                          <span>{s}</span>
                        </div>
                      ))}
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-4 border-t border-gray-100 text-center bg-softgray/60 rounded-lg p-3">
                      <div>
                        <p className="text-[10px] text-gray-500 uppercase font-bold">Architecture</p>
                        <p className="text-xs font-extrabold text-navy">{p.formatArchitecture}</p>
                      </div>
                      <div className="border-l border-gray-200">
                        <p className="text-[10px] text-gray-500 uppercase font-bold">Commercial Terms</p>
                        <p className="text-xs font-bold text-teal">{p.customizationScope}</p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="px-6 pb-6 pt-2 flex gap-3">
                  <a
                    href={VIEW_TO_PATH[p.id]}
                    onClick={(e) => handleSpaLinkClick(e, p.id, onNavigate)}
                    className="flex-1 py-3 bg-navy hover:bg-navy/90 text-white text-xs font-bold uppercase tracking-wider rounded-lg transition-colors text-center"
                  >
                    View Specs
                  </a>
                  <button
                    onClick={onQuoteClick}
                    className="px-4 py-3 bg-gold hover:bg-gold/90 text-white text-xs font-bold uppercase tracking-wider rounded-lg transition-colors"
                  >
                    Quote
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Comparison Matrix */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-10">
            <span className="text-gold font-bold text-xs uppercase tracking-widest block mb-2">
              Technical Comparison Matrix
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-navy">
              Compare All 7 Presentation Formats Side-by-Side
            </h2>
          </div>

          <div className="overflow-x-auto rounded-xl border border-gray-200 shadow-sm">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-navy text-white text-xs uppercase tracking-wider">
                  <th className="p-4 font-bold">Product Format</th>
                  <th className="p-4 font-bold">Primary Use Case</th>
                  <th className="p-4 font-bold">Structural Architecture</th>
                  <th className="p-4 font-bold">Quotation Basis</th>
                  <th className="p-4 font-bold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 text-xs sm:text-sm">
                {products.map((p) => (
                  <tr key={p.id} className="hover:bg-softgray/50 transition-colors">
                    <td className="p-4 font-bold text-navy">{p.name}</td>
                    <td className="p-4 text-charcoal/80">{p.idealFor}</td>
                    <td className="p-4 font-semibold text-navy">{p.formatArchitecture}</td>
                    <td className="p-4 font-semibold text-teal">{p.customizationScope}</td>
                    <td className="p-4">
                      <a
                        href={VIEW_TO_PATH[p.id]}
                        onClick={(e) => handleSpaLinkClick(e, p.id, onNavigate)}
                        className="text-navy hover:text-gold font-bold text-xs uppercase tracking-wider"
                      >
                        Specs →
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
};

export default ProductsOverview;
