import React from 'react';
import { STUDIO_MEDIA, createStudioPlaceholderSvg, responsiveSrcSet } from '../config/mediaAssets.ts';
import { APPROVED_BUSINESS_POSITIONING } from '../utils/seoMetadata.ts';

interface Props {
  onQuoteClick: () => void;
}

const AboutPage: React.FC<Props> = ({ onQuoteClick }) => {
  const pillars = [
    {
      title: 'Centralised Product Development',
      desc: 'We translate your fabric collection parameters into structural sample book dielines, waterfall cascade layouts, and cover branding specifications before production begins.',
    },
    {
      title: 'Specialised Partner Coordination',
      desc: 'Orders are executed through specialised manufacturing partners across cover fabrication, precision swatch cutting, foil/UV branding, and binding assembly under single-point oversight.',
    },
    {
      title: 'Centralised Quality Inspection',
      desc: 'Completed presentation books, waterfall hangers, and swatch cards are inspected for shade sequence accuracy, swatch alignment, adhesive integrity, and cover finish.',
    },
    {
      title: 'Finished-Product Supply & Packing',
      desc: 'Approved sets are packed in protective corrugated cartons and coordinated for domestic B2B dispatch or international export forwarding.',
    },
  ];

  const capabilities = [
    {
      title: 'Hardbound & Screw-Post Catalog Books',
      subtitle: 'Wallpaper, Upholstery & Drapery Formats',
      media: STUDIO_MEDIA.wallpaperCatalogBook,
      label: 'Product Photograph',
    },
    {
      title: 'Stepped Waterfall Hangers & Headers',
      subtitle: 'Showroom Rack & Cascading Swatch Displays',
      media: STUDIO_MEDIA.waterfallHangerPrimary,
      label: 'Illustrative Format Mockup',
    },
    {
      title: 'Portable Ring Sets & Storyboard Cards',
      subtitle: 'Field Sales Feeler Rings & Architectural Cards',
      media: STUDIO_MEDIA.sampleCardsPrimary,
      label: 'Illustrative Format Mockup',
    },
  ];

  return (
    <div className="pt-24 bg-white">
      {/* Hero Section */}
      <section className="bg-navy text-white py-24 relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="max-w-3xl">
            <span className="text-gold-light font-bold text-xs uppercase tracking-[0.3em] mb-4 block">
              Established in 2011 • Thane-Bhiwandi, Maharashtra
            </span>
            <h1 className="text-4xl md:text-6xl font-extrabold mb-6 leading-tight">
              OEM Fabric Sampling &amp; <span className="text-gold-light">Presentation Solutions</span>
            </h1>
            <p className="text-lg text-gray-300 mb-8 leading-relaxed font-normal">
              {APPROVED_BUSINESS_POSITIONING}
            </p>
            <div className="flex flex-wrap gap-8 pt-6 border-t border-white/10">
              <div>
                <p className="text-2xl font-black text-gold-light">Est. 2011</p>
                <p className="text-xs uppercase tracking-widest text-gray-300">Digitex Studio Foundation</p>
              </div>
              <div>
                <p className="text-2xl font-black text-gold-light">7 Core Formats</p>
                <p className="text-xs uppercase tracking-widest text-gray-300">Books, Hangers, Rings &amp; Cards</p>
              </div>
              <div>
                <p className="text-2xl font-black text-gold-light">Thane-Bhiwandi</p>
                <p className="text-xs uppercase tracking-widest text-gray-300">Coordination &amp; QC Office</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Operating Model & Story */}
      <section className="py-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid lg:grid-cols-2 gap-16 items-start">
          <div>
            <h2 className="text-3xl font-extrabold text-navy mb-6 border-l-4 border-gold pl-6">
              Our Managed OEM Coordination Model
            </h2>
            <div className="space-y-6 text-gray-600 leading-relaxed">
              <p>
                Established in 2011 in the Thane-Bhiwandi textile corridor of Maharashtra, <strong className="text-navy">SamplingHub (Digitex Studio)</strong> was founded to help textile mills, furnishing editors, and interior distributors present their collections in structured, commercial-grade sample formats.
              </p>
              <p>
                Rather than offering one-size-fits-all stock binders, we operate as an end-to-end OEM fabric sampling solutions provider. We manage the complete customer order through specialised manufacturing partners—combining centralised product development, production coordination, quality inspection, and finished-product supply.
              </p>
              <p>
                Every project is engineered around the specific requirements of the textile or wallcovering range: fabric GSM, weave stability, swatch count, cover material, foil or UV branding, and showroom display workflow.
              </p>
            </div>
          </div>

          <div className="bg-softgray p-8 sm:p-10 rounded-2xl border border-gray-200 space-y-6">
            <span className="inline-block bg-navy text-gold-light text-xs font-bold uppercase tracking-widest px-3 py-1 rounded-full">
              Verified Company Profile
            </span>
            <h3 className="text-2xl font-extrabold text-navy">
              Digitex Studio (SamplingHub)
            </h3>
            <dl className="space-y-4 text-sm">
              <div className="border-b border-gray-200 pb-3">
                <dt className="font-bold text-navy uppercase text-xs tracking-wider">Business Nature</dt>
                <dd className="text-charcoal/80 mt-1">
                  OEM Fabric Sampling Solutions Provider (Product Development, Partner Production Coordination, Centralised Quality Inspection &amp; Finished-Product Supply)
                </dd>
              </div>
              <div className="border-b border-gray-200 pb-3">
                <dt className="font-bold text-navy uppercase text-xs tracking-wider">Year Established</dt>
                <dd className="text-charcoal/80 mt-1">2011</dd>
              </div>
              <div className="border-b border-gray-200 pb-3">
                <dt className="font-bold text-navy uppercase text-xs tracking-wider">Registered Coordination Office</dt>
                <dd className="text-charcoal/80 mt-1">
                  402, 4th Floor, Swojas House, Near Rambaug Lane No. 4, Kalyan Road, Bhiwandi - 421302, Dist. Thane, Maharashtra, India
                </dd>
              </div>
              <div>
                <dt className="font-bold text-navy uppercase text-xs tracking-wider">Direct B2B Contact</dt>
                <dd className="text-charcoal/80 mt-1">
                  Phone / WhatsApp: +91 9004962871 | Email: digitex.studio@gmail.com
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </section>

      {/* Four Operational Pillars */}
      <section className="py-20 bg-softgray border-y border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-14">
            <span className="text-gold font-bold text-xs uppercase tracking-widest block mb-2">
              How We Work
            </span>
            <h2 className="text-3xl font-extrabold text-navy">
              End-to-End Order Management &amp; Quality Control
            </h2>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            {pillars.map((item, idx) => (
              <div key={idx} className="bg-white p-8 rounded-2xl border border-gray-200 shadow-sm">
                <div className="w-10 h-10 bg-navy text-gold-light font-extrabold text-sm rounded-lg flex items-center justify-center mb-5">
                  0{idx + 1}
                </div>
                <h3 className="text-lg font-bold text-navy mb-3">{item.title}</h3>
                <p className="text-xs text-gray-600 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Presentation Format Examples */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-14">
            <span className="text-gold font-bold text-xs uppercase tracking-widest block mb-2">
              Presentation Systems
            </span>
            <h2 className="text-3xl font-extrabold text-navy">
              Core Formats We Coordinate
            </h2>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {capabilities.map((cap, idx) => (
              <div key={idx} className="rounded-xl overflow-hidden border border-gray-200 bg-softgray flex flex-col">
                <div className="aspect-[4/3] bg-navy/5 relative overflow-hidden">
                  <picture className="w-full h-full block">
                    <source srcSet={responsiveSrcSet(cap.media.src)} sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 400px" type="image/webp" />
                    <img
                      src={cap.media.src}
                      alt={cap.media.alt}
                      width={600}
                      height={450}
                      loading="lazy"
                      onError={(e) => {
                        const target = e.currentTarget;
                        target.onerror = null;
                        target.src = createStudioPlaceholderSvg(cap.title, cap.label, cap.subtitle);
                      }}
                      className="w-full h-full object-cover"
                      decoding="async"
                    />
                  </picture>
                  <span className="absolute top-3 left-3 bg-navy/90 text-gold-light text-[10px] font-bold uppercase tracking-wider px-3 py-1 rounded-full">
                    {cap.label}
                  </span>
                </div>
                <div className="p-6">
                  <p className="text-xs font-bold text-teal uppercase tracking-wider mb-1">{cap.subtitle}</p>
                  <h3 className="text-lg font-bold text-navy">{cap.title}</h3>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 bg-navy text-white text-center">
        <div className="max-w-4xl mx-auto px-4">
          <h2 className="text-3xl font-extrabold mb-6">
            Discuss Your Custom Textile Presentation Project
          </h2>
          <p className="text-lg text-gray-300 mb-10">
            Share your fabric count, preferred format, and branding requirements for a tailored B2B quotation.
          </p>
          <button
            onClick={onQuoteClick}
            className="px-10 py-5 bg-gold text-white font-black rounded-xl text-lg shadow-2xl hover:scale-105 transition-transform uppercase tracking-widest"
          >
            Request Custom Quotation
          </button>
        </div>
      </section>
    </div>
  );
};

export default AboutPage;
