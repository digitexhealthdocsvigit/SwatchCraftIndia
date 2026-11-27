import React from 'react';
import { ViewState, VIEW_TO_PATH, handleSpaLinkClick } from '../App.tsx';
import { ProductMediaCarousel } from './ProductMediaCarousel.tsx';
import { PRODUCT_MEDIA_GALLERIES } from '../config/mediaAssets.ts';

interface Props {
  onNavigate: (view: ViewState) => void;
  onQuoteClick: () => void;
}

const ProductCurtain: React.FC<Props> = ({ onNavigate, onQuoteClick }) => {
  const galleryItems = PRODUCT_MEDIA_GALLERIES['curtain-fabric-books'];

  const specs = [
    ['Album Dimensions', '35 × 45 cm, 40 × 60 cm, or Custom Oversized Drop'],
    ['Fabric Capacity', '30 to 60+ Full-Drop Curtain, Sheer, or Blackout Samples'],
    ['Spine Hardware', 'Heavy-Duty Brass, Nickel, or Matte Black Screw-Post Binding'],
    ['Cover Construction', 'Rigid hardbound board wrapped in linen cloth, PU, or laminated art paper'],
    ['Swatch Identification', 'Individual Printed Header Tags or Tissue Interleaves with Care Icons'],
    ['Edge Finishing', 'Precision Pinked, Ultrasonic-Sealed, or Overlocked Edges'],
    ['Special Inserts', 'Contrasting Black/White Backing Cards for Sheer & Voile Transparency'],
    ['Quotation & Scheduling', 'Custom-quoted per drop height, fabric count, and batch volume'],
  ];

  const features = [
    {
      title: 'Full-Drop Drape & Movement Evaluation',
      desc: 'Unlike small flat swatches, curtain and drapery fabrics must be lifted and held against light. Our oversized drop albums allow interior designers and buyers to evaluate natural drape and hand-feel.',
    },
    {
      title: 'Sheer & Voile Contrast Backing',
      desc: 'Delicate sheers, organzas, and embroidered voiles can be interleaved with neutral backing sheets so pattern detail remains clear when closed while still allowing light-filtration testing when lifted.',
    },
    {
      title: 'Reinforced Screw-Post Spine',
      desc: 'Brass or nickel screw-post hardware secures thick stacks of blackout, dimout, and jacquard drapery headers without tearing or loosening during showroom use.',
    },
    {
      title: 'Custom Header Tags & Width Callouts',
      desc: 'Each fabric leaf can carry a custom-printed top header tag displaying pattern name, wide-width dimensions (280 cm / 300 cm), composition, and wash care symbols.',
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
          <span className="text-navy font-bold">Curtain &amp; Drapery Sample Albums</span>
        </div>
      </div>

      {/* Product Hero */}
      <section className="py-12 lg:py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-6">
            <ProductMediaCarousel
              items={galleryItems}
              badge="Curtain & Drapery Album Format"
              aspectClassName="aspect-[4/3]"
            />
          </div>

          <div className="lg:col-span-6">
            <div className="inline-flex items-center gap-2 bg-gold/15 text-navy text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full mb-4">
              <span>Drapery, Sheer &amp; Blackout Collections</span>
              <span>•</span>
              <span>Custom OEM Specification</span>
            </div>

            <h1 className="text-3xl sm:text-4xl font-extrabold text-navy mb-4 leading-tight">
              Custom Curtain &amp; Drapery Fabric Sample Albums
            </h1>

            <p className="text-charcoal/80 text-base mb-6 leading-relaxed">
              Present wide-width drapery, sheer voiles, embroidered linens, and hospitality blackout collections in large-format sample albums engineered to showcase true textile drape and light filtration.
            </p>

            {/* Quick Spec Highlights */}
            <div className="grid grid-cols-3 gap-4 bg-softgray p-5 rounded-xl border border-gray-200 mb-8">
              <div>
                <p className="text-[11px] font-bold text-gray-500 uppercase">Format</p>
                <p className="text-sm font-extrabold text-navy mt-0.5">Oversized Drop</p>
                <p className="text-[11px] text-teal font-semibold">True Drape Evaluation</p>
              </div>
              <div className="border-x border-gray-200 px-4">
                <p className="text-[11px] font-bold text-gray-500 uppercase">Hardware</p>
                <p className="text-sm font-extrabold text-navy mt-0.5">Screw-Post Spine</p>
                <p className="text-[11px] text-charcoal/70">Brass / Nickel Finish</p>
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
                Request Custom Curtain Album Quote
              </button>
              <a
                href="https://wa.me/919004962871?text=Hello%20SamplingHub,%20we%20need%20a%20quote%20for%20Custom%20Curtain%20Sample%20Albums."
                target="_blank"
                rel="noopener noreferrer"
                className="bg-navy hover:bg-navy/90 text-white font-bold py-4 px-6 rounded-lg text-xs uppercase tracking-wider transition-all text-center"
              >
                Discuss on WhatsApp
              </a>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs text-charcoal/80 border-t border-gray-200 pt-5">
              <div className="flex items-center gap-2">
                <span className="text-teal font-bold">✓</span> Full-Drop Drape Presentation
              </div>
              <div className="flex items-center gap-2">
                <span className="text-teal font-bold">✓</span> Sheer &amp; Blackout Interleaving
              </div>
              <div className="flex items-center gap-2">
                <span className="text-teal font-bold">✓</span> Custom Header Tags per Leaf
              </div>
              <div className="flex items-center gap-2">
                <span className="text-teal font-bold">✓</span> Brass &amp; Nickel Screw-Post Spines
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
                Built for Window Furnishing Collections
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
              { name: 'Fabric Hanger Headers', view: 'product-hanger' as ViewState, desc: 'Rigid board headers with hook hardware for showroom rack drops.' },
              { name: 'Waterfall Swatch Hangers', view: 'product-waterfall' as ViewState, desc: 'Stepped cascade cards for multi-colourway drapery lines.' },
              { name: 'Upholstery Swatch Books', view: 'product-upholstery' as ViewState, desc: 'Hardbound books for heavy furniture & contract fabrics.' },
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

export default ProductCurtain;
