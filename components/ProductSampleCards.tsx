import React from 'react';
import { ViewState, VIEW_TO_PATH, handleSpaLinkClick } from '../App.tsx';
import { ProductMediaCarousel } from './ProductMediaCarousel.tsx';
import { PRODUCT_MEDIA_GALLERIES } from '../config/mediaAssets.ts';

interface Props {
  onNavigate: (view: ViewState) => void;
  onQuoteClick: () => void;
}

const ProductSampleCards: React.FC<Props> = ({ onNavigate, onQuoteClick }) => {
  const galleryItems = PRODUCT_MEDIA_GALLERIES['sample-cards'];

  const specs = [
    ['Card Formats', 'Single Flat Card (A4 / A5), Bi-Fold Folder, Tri-Fold Storyboard, or Custom'],
    ['Board Stock Options', 'Heavy art cardstock or rigid Duplex / Kappa Board customised to swatch weight'],
    ['Mounting Methods', 'Die-Cut Window Mounting (Recessed) or Precision Surface-Tipped Swatches'],
    ['Swatches per Card', '4 to 24+ Mounted Swatches per Card or Folder'],
    ['Print & Finishing', 'Full CMYK + Pantone Offset Print, Matte/Gloss Lamination, Spot UV, Foil'],
    ['Binder Compatibility', 'Optional 2-Hole, 3-Hole, or 4-Hole European Ring Binder Punching'],
    ['Swatch Shapes', 'Square, Rectangular, Pinked-Edge, Circular Die-Cut, or Folded Loop'],
    ['Quotation & Scheduling', 'Custom-quoted per die-cut complexity, swatch count, and batch volume'],
  ];

  const features = [
    {
      title: 'Die-Cut Window & Surface-Tipped Mounting',
      desc: 'Choose recessed die-cut windows that frame each swatch cleanly inside a double-layered board, or surface-tipped swatches with exposed edges so buyers can feel both sides of the fabric.',
    },
    {
      title: 'High-Precision Colour & Specification Printing',
      desc: 'Print shade names, Pantone references, yarn counts, weave compositions, and QR codes linking to digital product pages directly next to each mounted fabric swatch.',
    },
    {
      title: 'Courier-Friendly Lightweight Profile',
      desc: 'Sample cards and bi-fold storyboards stack flat in standard envelopes and courier boxes, making them well-suited for international sample mailouts, trade show handouts, and seasonal colour launches.',
    },
    {
      title: 'Architectural Binder Ready',
      desc: 'Cards can be pre-punched with standard 2-hole, 3-hole, or 4-hole patterns so interior designers and specifiers can slot new seasonal launches directly into their existing brand ring binders.',
    },
  ];

  return (
    <div className="pt-24 bg-white">
      {/* Breadcrumb */}
      <div className="bg-softgray border-b border-gray-200 py-3 px-4">
        <div className="max-w-7xl mx-auto flex items-center space-x-2 text-xs font-semibold text-charcoal/70">
          <a href="/" onClick={(e) => handleSpaLinkClick(e, 'home', onNavigate)} className="hover:text-navy">Home</a>
          <span>/</span>
          <a href="/products" onClick={(e) => handleSpaLinkClick(e, 'products-overview', onNavigate)} className="hover:text-navy">Products</a>
          <span>/</span>
          <span className="text-navy font-bold">Fabric Sample Storyboard Cards</span>
        </div>
      </div>

      {/* Product Hero */}
      <section className="py-12 lg:py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-6">
            <ProductMediaCarousel
              items={galleryItems}
              badge="Sample Storyboard Card Format"
              aspectClassName="aspect-[4/3]"
            />
          </div>

          <div className="lg:col-span-6">
            <div className="inline-flex items-center gap-2 bg-gold/15 text-navy text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full mb-4">
              <span>Shade Cards &amp; Architectural Folders</span>
              <span>•</span>
              <span>Custom OEM Specification</span>
            </div>

            <h1 className="text-3xl sm:text-4xl font-extrabold text-navy mb-4 leading-tight">
              Custom Fabric Sample Cards &amp; Textile Storyboard Folders
            </h1>

            <p className="text-charcoal/80 text-base mb-6 leading-relaxed">
              Present seasonal colour palettes, shirting and apparel fabrics, or upholstery shade grids on custom-printed sample cards and bi-fold storyboard folders engineered for trade shows, architectural binders, and B2B mailers.
            </p>

            {/* Quick Spec Highlights */}
            <div className="grid grid-cols-3 gap-4 bg-softgray p-5 rounded-xl border border-gray-200 mb-8">
              <div>
                <p className="text-[11px] font-bold text-gray-500 uppercase">Mounting</p>
                <p className="text-sm font-extrabold text-navy mt-0.5">Window / Tipped</p>
                <p className="text-[11px] text-teal font-semibold">Die-Cut Precision</p>
              </div>
              <div className="border-x border-gray-200 px-4">
                <p className="text-[11px] font-bold text-gray-500 uppercase">Formats</p>
                <p className="text-sm font-extrabold text-navy mt-0.5">Flat or Bi-Fold</p>
                <p className="text-[11px] text-charcoal/70">Binder &amp; Mailer Ready</p>
              </div>
              <div>
                <p className="text-[11px] font-bold text-gray-500 uppercase">Pricing &amp; MOQ</p>
                <p className="text-sm font-extrabold text-navy mt-0.5">Custom Quoted</p>
                <p className="text-[11px] text-charcoal/70">Per Specification</p>
              </div>
            </div>

            {/* CTAs */}
            <div className="flex flex-col sm:flex-row gap-4 mb-8">
              <button
                onClick={onQuoteClick}
                className="flex-1 bg-gold hover:bg-gold/90 text-white font-bold py-4 px-6 rounded-lg text-xs uppercase tracking-wider shadow-md transition-all text-center"
              >
                Request Custom Sample Card Quote
              </button>
              <a
                href="https://wa.me/919004962871?text=Hello%20SamplingHub,%20we%20need%20a%20quote%20for%20Custom%20Fabric%20Sample%20Cards."
                target="_blank"
                rel="noopener noreferrer"
                className="bg-navy hover:bg-navy/90 text-white font-bold py-4 px-6 rounded-lg text-xs uppercase tracking-wider transition-all text-center"
              >
                Discuss on WhatsApp
              </a>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs text-charcoal/80 border-t border-gray-200 pt-5">
              <div className="flex items-center gap-2">
                <span className="text-teal font-bold">✓</span> Die-Cut Window &amp; Surface Tipping
              </div>
              <div className="flex items-center gap-2">
                <span className="text-teal font-bold">✓</span> Full CMYK + Pantone Spec Printing
              </div>
              <div className="flex items-center gap-2">
                <span className="text-teal font-bold">✓</span> Ring-Binder Hole Punching Options
              </div>
              <div className="flex items-center gap-2">
                <span className="text-teal font-bold">✓</span> Lightweight Courier-Ready Profile
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Technical Specifications & Engineering Features */}
      <section className="py-16 bg-softgray border-y border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-12 gap-12">
            <div className="lg:col-span-7">
              <h2 className="text-2xl font-extrabold text-navy mb-6">
                Technical Specifications
              </h2>
              <div className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm">
                <table className="w-full text-left border-collapse">
                  <tbody className="divide-y divide-gray-200 text-xs sm:text-sm">
                    {specs.map(([label, val], idx) => (
                      <tr key={idx} className="hover:bg-softgray/50">
                        <th className="p-4 font-bold text-navy bg-softgray/40 w-2/5">{label}</th>
                        <td className="p-4 text-charcoal/85">{val}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="lg:col-span-5">
              <h2 className="text-2xl font-extrabold text-navy mb-6">
                Precision Shade &amp; Storyboard Cards
              </h2>
              <div className="space-y-4">
                {features.map((f, idx) => (
                  <div key={idx} className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm">
                    <h3 className="text-base font-bold text-navy mb-1.5">{f.title}</h3>
                    <p className="text-xs text-charcoal/80 leading-relaxed">{f.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Related Formats */}
      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center mb-8">
            <h2 className="text-2xl font-extrabold text-navy">Related Presentation Formats</h2>
            <a
              href="/products"
              onClick={(e) => handleSpaLinkClick(e, 'products-overview', onNavigate)}
              className="text-xs font-bold text-navy hover:text-gold uppercase tracking-wider"
            >
              View All Formats →
            </a>
          </div>
          <div className="grid md:grid-cols-3 gap-6">
            {[
              { name: 'Waterfall Swatch Hangers', view: 'product-waterfall' as ViewState, desc: 'Stepped cascade cards for multi-colourway fabric lines.' },
              { name: 'Portable Ring Swatch Sets', view: 'product-ring-swatch' as ViewState, desc: 'Snap-lock metal feeler rings for field sales teams.' },
              { name: 'Wallpaper Sample Books', view: 'product-wallpaper' as ViewState, desc: 'Hardbound wallcovering catalogs with full-repeat sheets.' },
            ].map((rel, i) => (
              <div key={i} className="p-6 bg-softgray rounded-xl border border-gray-200 flex flex-col justify-between">
                <div>
                  <h3 className="text-lg font-bold text-navy mb-2">{rel.name}</h3>
                  <p className="text-xs text-charcoal/75 mb-4">{rel.desc}</p>
                </div>
                <a
                  href={VIEW_TO_PATH[rel.view]}
                  onClick={(e) => handleSpaLinkClick(e, rel.view, onNavigate)}
                  className="text-xs font-bold text-gold hover:text-navy uppercase tracking-wider text-left"
                >
                  Explore Format →
                </a>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};

export default ProductSampleCards;
