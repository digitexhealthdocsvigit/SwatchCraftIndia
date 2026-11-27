import React from 'react';
import { ViewState, VIEW_TO_PATH, handleSpaLinkClick } from '../App.tsx';
import { ProductMediaCarousel } from './ProductMediaCarousel.tsx';
import { PRODUCT_MEDIA_GALLERIES } from '../config/mediaAssets.ts';

interface Props {
  onNavigate: (view: ViewState) => void;
  onQuoteClick: () => void;
}

const ProductUpholstery: React.FC<Props> = ({ onNavigate, onQuoteClick }) => {
  const galleryItems = PRODUCT_MEDIA_GALLERIES['upholstery-swatch-books'];

  const specs = [
    ['Book Dimensions', 'A4 Portrait, A4 Landscape, 30 × 35 cm, or Custom Size'],
    ['Swatch Capacity', '20 to 60+ Fabric Swatches per Book (Stepped or Individual Leaves)'],
    ['Core Board Material', 'Rigid greyboard / kappa board customised to collection thickness'],
    ['Outer Cover Options', 'Linen Bookcloth, Faux Leatherette (PU), Matte/Gloss Laminated Print'],
    ['Branding Options', 'Metallic Foil Stamping (Gold/Silver/Copper), Blind Debossing, Spot UV'],
    ['Swatch Edge Finish', 'Precision Zig-Zag Pinked Edges or Overlocked/Heat-Sealed Edges'],
    ['Binding Mechanism', 'Library Hardbound Spine, Concealed Screw-Post, or Ring Mechanism'],
    ['Quotation & Scheduling', 'Custom-quoted per specification, swatch count, and batch size'],
  ];

  const features = [
    {
      title: 'Engineered for Heavy-GSM Furniture Textiles',
      desc: 'Chenille, bouclé, velvet, leatherette, and jacquard upholstery fabrics add significant bulk. We calibrate spine gussets and spacer bars so completed books close cleanly and stack flat.',
    },
    {
      title: 'Clean Pinked & Overlocked Swatch Edges',
      desc: 'Each swatch is cut with zig-zag pinking blades or overlocked borders suited to the specific weave structure to reduce edge fraying during repeated showroom handling.',
    },
    {
      title: 'Custom Cover Branding & Index Systems',
      desc: 'Present your brand identity with foil-stamped linen or textured PU covers, inside-cover collection stories, and barcode/composition labels on every swatch.',
    },
    {
      title: 'Centralised Quality Verification',
      desc: 'Every upholstery swatch book is checked for shade sequence accuracy, adhesive bonding, and spine alignment before protective carton packing.',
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
          <span className="text-navy font-bold">Upholstery Swatch Books</span>
        </div>
      </div>

      {/* Product Hero */}
      <section className="py-12 lg:py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-6">
            <ProductMediaCarousel
              items={galleryItems}
              badge="Upholstery Swatch Book Format"
              aspectClassName="aspect-[4/3]"
            />
          </div>

          <div className="lg:col-span-6">
            <div className="inline-flex items-center gap-2 bg-gold/15 text-navy text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full mb-4">
              <span>Furniture &amp; Contract Textiles</span>
              <span>•</span>
              <span>Custom OEM Specification</span>
            </div>

            <h1 className="text-3xl sm:text-4xl font-extrabold text-navy mb-4 leading-tight">
              Custom Hardbound Upholstery Fabric Swatch Books
            </h1>

            <p className="text-charcoal/80 text-base mb-6 leading-relaxed">
              Coordinate custom hardbound upholstery swatch books engineered for heavy-GSM furniture fabrics, sofa manufacturers, contract textile editors, and wholesale furnishing distributors.
            </p>

            {/* Quick Spec Highlights */}
            <div className="grid grid-cols-3 gap-4 bg-softgray p-5 rounded-xl border border-gray-200 mb-8">
              <div>
                <p className="text-[11px] font-bold text-gray-500 uppercase">Architecture</p>
                <p className="text-sm font-extrabold text-navy mt-0.5">Hardbound Spine</p>
                <p className="text-[11px] text-teal font-semibold">Custom Gusset Depth</p>
              </div>
              <div className="border-x border-gray-200 px-4">
                <p className="text-[11px] font-bold text-gray-500 uppercase">Swatch Edges</p>
                <p className="text-sm font-extrabold text-navy mt-0.5">Pinked / Sealed</p>
                <p className="text-[11px] text-charcoal/70">Matched to Weave</p>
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
                Request Custom Upholstery Book Quote
              </button>
              <a
                href="https://wa.me/919004962871?text=Hello%20SamplingHub,%20we%20need%20a%20quote%20for%20Custom%20Upholstery%20Swatch%20Books."
                target="_blank"
                rel="noopener noreferrer"
                className="bg-navy hover:bg-navy/90 text-white font-bold py-4 px-6 rounded-lg text-xs uppercase tracking-wider transition-all text-center"
              >
                Discuss on WhatsApp
              </a>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs text-charcoal/80 border-t border-gray-200 pt-5">
              <div className="flex items-center gap-2">
                <span className="text-teal font-bold">✓</span> Stepped or Page-by-Page Layouts
              </div>
              <div className="flex items-center gap-2">
                <span className="text-teal font-bold">✓</span> Martindale &amp; Fire-Rating Spec Labels
              </div>
              <div className="flex items-center gap-2">
                <span className="text-teal font-bold">✓</span> Linen, Buckram &amp; PU Cover Wraps
              </div>
              <div className="flex items-center gap-2">
                <span className="text-teal font-bold">✓</span> Centralised Quality Inspection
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
                Designed for Showroom Durability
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
              { name: 'Waterfall Swatch Hangers', view: 'product-waterfall' as ViewState, desc: 'Cascading showroom hangers for multi-colourway fabric lines.' },
              { name: 'Portable Ring Swatch Sets', view: 'product-ring-swatch' as ViewState, desc: 'Snap-lock metal feeler rings for field sales representatives.' },
              { name: 'Curtain & Drapery Albums', view: 'product-curtain' as ViewState, desc: 'Large-drop sample albums for drapery and sheer collections.' },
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

export default ProductUpholstery;
