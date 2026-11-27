import React from 'react';
import { ViewState, VIEW_TO_PATH, handleSpaLinkClick } from '../App.tsx';
import { ProductMediaCarousel } from './ProductMediaCarousel.tsx';
import { PRODUCT_MEDIA_GALLERIES } from '../config/mediaAssets.ts';

interface Props {
  onNavigate: (view: ViewState) => void;
  onQuoteClick: () => void;
}

const ProductWaterfall: React.FC<Props> = ({ onNavigate, onQuoteClick }) => {
  const galleryItems = PRODUCT_MEDIA_GALLERIES['waterfall-cards'];

  const specs = [
    ['Format Configurations', 'Single-Panel Header, Bi-Fold Folder, or Tri-Fold Waterfall Cascade'],
    ['Closed Dimensions', '22 × 30 cm (A4), 25 × 35 cm, 30 × 45 cm, or Custom Size'],
    ['Swatch Capacity', '15 to 50+ Stepped Colourway Swatches per Card'],
    ['Board Construction', 'Rigid greyboard / kappa board or heavy artboard tailored to swatch weight'],
    ['Surface Lamination', 'Matte Scuff-Resistant, High-Gloss, Soft-Touch Velvet, or Linen Wrap'],
    ['Stepped Overlap', '15 mm, 20 mm, or 25 mm Exposed Colourway Step per Swatch'],
    ['Hanging & Carrying Hardware', 'Metal Showroom Hook, Woven Cord Handle, or Die-Cut Grip'],
    ['Quotation & Scheduling', 'Custom-quoted per panel layout, swatch count, and batch volume'],
  ];

  const features = [
    {
      title: 'Instant Colourway Comparison',
      desc: 'Stepped cascade mounting displays every shade in a fabric family simultaneously, allowing showroom buyers and interior specifiers to compare tones side by side.',
    },
    {
      title: 'Single-Header, Bi-Fold & Tri-Fold Architectures',
      desc: 'Choose an open single-panel hanger for showroom rails, or a protective bi-fold or tri-fold waterfall folder that shields swatches during sales travel and courier transit.',
    },
    {
      title: 'Precision Stepped Alignment',
      desc: 'Each swatch is cut and mounted at uniform step intervals with shade numbers or SKU codes printed alongside or directly beneath every fabric strip.',
    },
    {
      title: 'Custom Back-Panel Technical Tables',
      desc: 'Use the reverse panel or inside cover to print full textile composition, width, GSM, Martindale abrasion resistance, care symbols, and brand contact details.',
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
          <span className="text-navy font-bold">Waterfall Swatch Cards &amp; Hangers</span>
        </div>
      </div>

      {/* Product Hero */}
      <section className="py-12 lg:py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-6">
            <ProductMediaCarousel
              items={galleryItems}
              badge="Waterfall Cascade Format"
              aspectClassName="aspect-[4/3]"
            />
          </div>

          <div className="lg:col-span-6">
            <div className="inline-flex items-center gap-2 bg-gold/15 text-navy text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full mb-4">
              <span>Stepped Colourway Presentation</span>
              <span>•</span>
              <span>Custom OEM Specification</span>
            </div>

            <h1 className="text-3xl sm:text-4xl font-extrabold text-navy mb-4 leading-tight">
              Custom Waterfall Fabric Swatch Cards &amp; Hangers
            </h1>

            <p className="text-charcoal/80 text-base mb-6 leading-relaxed">
              Showcase complete colour palettes in a compact stepped cascade. We coordinate single-header waterfall hangers, bi-fold folders, and tri-fold presentations tailored to your textile collection.
            </p>

            {/* Quick Spec Highlights */}
            <div className="grid grid-cols-3 gap-4 bg-softgray p-5 rounded-xl border border-gray-200 mb-8">
              <div>
                <p className="text-[11px] font-bold text-gray-500 uppercase">Layouts</p>
                <p className="text-sm font-extrabold text-navy mt-0.5">Single / Bi / Tri</p>
                <p className="text-[11px] text-teal font-semibold">Stepped Cascade</p>
              </div>
              <div className="border-x border-gray-200 px-4">
                <p className="text-[11px] font-bold text-gray-500 uppercase">Hardware</p>
                <p className="text-sm font-extrabold text-navy mt-0.5">Hook or Folder</p>
                <p className="text-[11px] text-charcoal/70">Showroom &amp; Travel</p>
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
                Request Custom Waterfall Card Quote
              </button>
              <a
                href="https://wa.me/919004962871?text=Hello%20SamplingHub,%20we%20need%20a%20quote%20for%20Custom%20Waterfall%20Swatch%20Cards."
                target="_blank"
                rel="noopener noreferrer"
                className="bg-navy hover:bg-navy/90 text-white font-bold py-4 px-6 rounded-lg text-xs uppercase tracking-wider transition-all text-center"
              >
                Discuss on WhatsApp
              </a>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs text-charcoal/80 border-t border-gray-200 pt-5">
              <div className="flex items-center gap-2">
                <span className="text-teal font-bold">✓</span> Uniform Stepped Overlap Mounting
              </div>
              <div className="flex items-center gap-2">
                <span className="text-teal font-bold">✓</span> Pinked or Straight Swatch Edges
              </div>
              <div className="flex items-center gap-2">
                <span className="text-teal font-bold">✓</span> Integrated Hook or Cord Handle
              </div>
              <div className="flex items-center gap-2">
                <span className="text-teal font-bold">✓</span> Printed Shade Numbers &amp; Spec Table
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
                Why Choose Waterfall Cascades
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
              { name: 'Fabric Hanger Headers', view: 'product-hanger' as ViewState, desc: 'Rigid board headers with hooks for full-length showroom fabric drops.' },
              { name: 'Fabric Sample Storyboard Cards', view: 'product-sample-cards' as ViewState, desc: 'Die-cut window cards and flat shade folders for binders and mailers.' },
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

export default ProductWaterfall;
