import React from 'react';
import { ViewState, VIEW_TO_PATH, handleSpaLinkClick } from '../App.tsx';
import { ProductMediaCarousel } from './ProductMediaCarousel.tsx';
import { PRODUCT_MEDIA_GALLERIES } from '../config/mediaAssets.ts';

interface Props {
  onNavigate: (view: ViewState) => void;
  onQuoteClick: () => void;
}

const ProductRingSwatch: React.FC<Props> = ({ onNavigate, onQuoteClick }) => {
  const galleryItems = PRODUCT_MEDIA_GALLERIES['ring-swatch-sets'];

  const specs = [
    ['Standard Swatch Sizes', '10 × 15 cm, 15 × 15 cm, 15 × 20 cm, 20 × 20 cm, or Custom'],
    ['Swatches per Ring Set', '15 to 60+ Individual Fabric Swatches'],
    ['Ring Hardware Options', 'Nickel-Plated Steel, Antique Brass, Matte Black, or Hinged Snap-Ring'],
    ['Ring Diameters', '38 mm, 50 mm, 65 mm, or 75 mm (Sized to Stack Height)'],
    ['Corner Grommet Reinforcement', 'Metal Eyelet Grommet (Silver, Brass, or Gunmetal) on Every Swatch'],
    ['Swatch Edge Treatment', 'Precision Zig-Zag Pinked Edges or Overlocked Borders'],
    ['Brand Identification', 'Custom Die-Cut Top Header Card + Individual Back Spec Stickers'],
    ['Quotation & Scheduling', 'Custom-quoted per swatch dimensions, count, and order volume'],
  ];

  const features = [
    {
      title: '360° Fanned Tactile Evaluation',
      desc: 'Ring swatch sets allow interior designers, furniture makers, and retail buyers to fan out the entire palette or unsnap the ring to place an individual fabric swatch directly onto furniture frames or moodboards.',
    },
    {
      title: 'Reinforced Metal Eyelet Grommets',
      desc: 'Unreinforced punched holes in woven fabrics quickly fray and tear. Every swatch in our ring sets can be fitted with a crimped metal eyelet grommet or a reinforced top header tab.',
    },
    {
      title: 'Custom Branded Top Header Tags',
      desc: 'Each ring set includes a rigid laminated or cloth-wrapped top card printed with your brand logo, collection name, and technical overview.',
    },
    {
      title: 'Individual Swatch Backing Labels',
      desc: 'The reverse or top corner of every swatch carries a clean printed specification label displaying shade name, SKU number, composition, GSM, and care icons.',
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
          <span className="text-navy font-bold">Ring Swatch Sets</span>
        </div>
      </div>

      {/* Product Hero */}
      <section className="py-12 lg:py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-6">
            <ProductMediaCarousel
              items={galleryItems}
              badge="Portable Ring Swatch Format"
              aspectClassName="aspect-[4/3]"
            />
          </div>

          <div className="lg:col-span-6">
            <div className="inline-flex items-center gap-2 bg-gold/15 text-navy text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full mb-4">
              <span>Portable Field Sales Kits</span>
              <span>•</span>
              <span>Custom OEM Specification</span>
            </div>

            <h1 className="text-3xl sm:text-4xl font-extrabold text-navy mb-4 leading-tight">
              Custom Ring Swatch Sets &amp; Portable Fabric Feeler Rings
            </h1>

            <p className="text-charcoal/80 text-base mb-6 leading-relaxed">
              Equip field sales teams, interior design libraries, and retail showrooms with portable metal-ring fabric swatch sets featuring reinforced eyelet grommets and custom brand header tags.
            </p>

            {/* Quick Spec Highlights */}
            <div className="grid grid-cols-3 gap-4 bg-softgray p-5 rounded-xl border border-gray-200 mb-8">
              <div>
                <p className="text-[11px] font-bold text-gray-500 uppercase">Hardware</p>
                <p className="text-sm font-extrabold text-navy mt-0.5">Snap-Lock Ring</p>
                <p className="text-[11px] text-teal font-semibold">Metal Eyelet Grommet</p>
              </div>
              <div className="border-x border-gray-200 px-4">
                <p className="text-[11px] font-bold text-gray-500 uppercase">Edges</p>
                <p className="text-sm font-extrabold text-navy mt-0.5">Pinked / Sealed</p>
                <p className="text-[11px] text-charcoal/70">360° Fanned Access</p>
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
                Request Custom Ring Swatch Quote
              </button>
              <a
                href="https://wa.me/919004962871?text=Hello%20SamplingHub,%20we%20need%20a%20quote%20for%20Custom%20Ring%20Swatch%20Sets."
                target="_blank"
                rel="noopener noreferrer"
                className="bg-navy hover:bg-navy/90 text-white font-bold py-4 px-6 rounded-lg text-xs uppercase tracking-wider transition-all text-center"
              >
                Discuss on WhatsApp
              </a>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs text-charcoal/80 border-t border-gray-200 pt-5">
              <div className="flex items-center gap-2">
                <span className="text-teal font-bold">✓</span> Reinforced Metal Eyelet Grommets
              </div>
              <div className="flex items-center gap-2">
                <span className="text-teal font-bold">✓</span> Hinged Snap-Lock Metal Rings
              </div>
              <div className="flex items-center gap-2">
                <span className="text-teal font-bold">✓</span> Branded Top Card &amp; Spec Labels
              </div>
              <div className="flex items-center gap-2">
                <span className="text-teal font-bold">✓</span> Double-Layered Swatch Options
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
                Built for Active Field Sales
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
              { name: 'Upholstery Swatch Books', view: 'product-upholstery' as ViewState, desc: 'Hardbound books for heavy furniture & contract fabrics.' },
              { name: 'Fabric Sample Storyboard Cards', view: 'product-sample-cards' as ViewState, desc: 'Mounted shade cards and folders for binders and mailers.' },
              { name: 'Waterfall Swatch Hangers', view: 'product-waterfall' as ViewState, desc: 'Stepped cascade cards for showroom rack displays.' },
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

export default ProductRingSwatch;
