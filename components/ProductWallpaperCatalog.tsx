import React from 'react';
import { ViewState, VIEW_TO_PATH, handleSpaLinkClick } from '../App.tsx';
import { ProductMediaCarousel } from './ProductMediaCarousel.tsx';
import { PRODUCT_MEDIA_GALLERIES } from '../config/mediaAssets.ts';

interface Props {
  onNavigate: (view: ViewState) => void;
  onQuoteClick: () => void;
}

const ProductWallpaperCatalog: React.FC<Props> = ({ onNavigate, onQuoteClick }) => {
  const galleryItems = PRODUCT_MEDIA_GALLERIES['wallpaper-catalogs'];

  const specs = [
    ['Standard Book Formats', '45 × 50 cm, 50 × 55 cm, A3 Landscape, or Custom Oversized'],
    ['Cover Board Construction', 'Rigid hardbound greyboard / kappa board tailored to catalog weight'],
    ['Outer Cover Finishes', 'Textured Linen Cloth, Faux Leatherette (PU), Soft-Touch Matte Lamination'],
    ['Branding Techniques', 'Gold/Silver Foil Stamping, Blind Debossing, Spot UV, Silk-Screen Print'],
    ['Binding Mechanisms', 'Concealed Heavy-Duty Screw-Post, Telescope Post, or Bolted Spine'],
    ['Sheet Capacity', '40 to 90+ Wallpaper Sheets + Full-Color Room Scene Photography Inserts'],
    ['Page Edge Treatment', 'Precision Guillotine Trimmed with Optional Stepped Index Tabs'],
    ['Quotation & Scheduling', 'Custom-quoted per specification, sheet count, and order volume'],
  ];

  const features = [
    {
      title: 'True-Repeat Oversized Pages',
      desc: 'Engineered to accommodate wide wallpaper rolls (53 cm / 70 cm / 106 cm widths) so interior designers and buyers can inspect full vertical and horizontal pattern repeats.',
    },
    {
      title: 'Heavy-Duty Spine Architecture',
      desc: 'Heavy embossed vinyl, non-woven, and grasscloth wallcoverings carry substantial weight. We coordinate reinforced concealed-post spines with metallic or cloth bindings that lie flat on showroom tables.',
    },
    {
      title: 'Interleaved Room-Scene Divider Sheets',
      desc: 'Combine physical wallpaper feeler sheets with high-resolution CMYK printed room-scene visualizers, technical installation icons, and fire/washability rating tables.',
    },
    {
      title: 'Export-Grade Protective Packaging',
      desc: 'Each catalog book is individually shrink-wrapped or poly-bagged with corner protectors and packed in corrugated master cartons for domestic or international transit.',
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
          <span className="text-navy font-bold">Wallpaper Sample Books &amp; Catalogs</span>
        </div>
      </div>

      {/* Product Hero */}
      <section className="py-12 lg:py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-6">
            <ProductMediaCarousel
              items={galleryItems}
              badge="Wallcovering Catalog Format"
              aspectClassName="aspect-[4/3]"
            />
          </div>

          <div className="lg:col-span-6">
            <div className="inline-flex items-center gap-2 bg-gold/15 text-navy text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full mb-4">
              <span>Wallcovering &amp; Surface Catalogs</span>
              <span>•</span>
              <span>Custom OEM Specification</span>
            </div>

            <h1 className="text-3xl sm:text-4xl font-extrabold text-navy mb-4 leading-tight">
              Custom Wallpaper Sample Books &amp; Wallcovering Catalogs
            </h1>

            <p className="text-charcoal/80 text-base mb-6 leading-relaxed">
              Coordinate heavy-duty hardbound wallpaper sample books and wallcovering catalogs designed for wallpaper editors, commercial surface distributors, and architectural design libraries.
            </p>

            {/* Quick Spec Highlights */}
            <div className="grid grid-cols-3 gap-4 bg-softgray p-5 rounded-xl border border-gray-200 mb-8">
              <div>
                <p className="text-[11px] font-bold text-gray-500 uppercase">Binding</p>
                <p className="text-sm font-extrabold text-navy mt-0.5">Concealed Post</p>
                <p className="text-[11px] text-teal font-semibold">Hardbound Spine</p>
              </div>
              <div className="border-x border-gray-200 px-4">
                <p className="text-[11px] font-bold text-gray-500 uppercase">Cover Options</p>
                <p className="text-sm font-extrabold text-navy mt-0.5">Linen / PU / Print</p>
                <p className="text-[11px] text-charcoal/70">Foil &amp; UV Branding</p>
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
                Request Custom Wallpaper Book Quote
              </button>
              <a
                href="https://wa.me/919004962871?text=Hello%20SamplingHub,%20we%20need%20a%20quote%20for%20Custom%20Wallpaper%20Sample%20Books."
                target="_blank"
                rel="noopener noreferrer"
                className="bg-navy hover:bg-navy/90 text-white font-bold py-4 px-6 rounded-lg text-xs uppercase tracking-wider transition-all text-center"
              >
                Discuss on WhatsApp
              </a>
            </div>

            {/* Key B2B Guarantees */}
            <div className="grid grid-cols-2 gap-3 text-xs text-charcoal/80 border-t border-gray-200 pt-5">
              <div className="flex items-center gap-2">
                <span className="text-teal font-bold">✓</span> Full-Repeat Sheet Mounting
              </div>
              <div className="flex items-center gap-2">
                <span className="text-teal font-bold">✓</span> Interleaved Room-Scene Prints
              </div>
              <div className="flex items-center gap-2">
                <span className="text-teal font-bold">✓</span> Washability &amp; Spec Table Printing
              </div>
              <div className="flex items-center gap-2">
                <span className="text-teal font-bold">✓</span> Protective Master Carton Packing
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Technical Specifications & Engineering Features */}
      <section className="py-16 bg-softgray border-y border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-12 gap-12">
            {/* Spec Table */}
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

            {/* Engineering Features */}
            <div className="lg:col-span-5">
              <h2 className="text-2xl font-extrabold text-navy mb-6">
                Built for Heavy Wallcovering Collections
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
            <h2 className="text-2xl font-extrabold text-navy">Complementary Presentation Formats</h2>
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
              { name: 'Curtain & Drapery Albums', view: 'product-curtain' as ViewState, desc: 'Oversized albums for sheer and drapery collections.' },
              { name: 'Waterfall Swatch Hangers', view: 'product-waterfall' as ViewState, desc: 'Stepped cascade cards for rapid colourway comparison.' },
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

export default ProductWallpaperCatalog;
