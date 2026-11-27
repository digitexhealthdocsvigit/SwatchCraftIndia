import React from 'react';
import { STUDIO_MEDIA, createStudioPlaceholderSvg, responsiveSrcSet } from '../config/mediaAssets.ts';

interface Props {
  onQuoteClick: () => void;
}

const ManufacturingProcessPage: React.FC<Props> = ({ onQuoteClick }) => {
  const steps = [
    {
      num: '1',
      title: 'Inquiry & Specification Review',
      stageLabel: 'Stage 01 • Project Scoping',
      details: [
        'Review of fabric roll count, textile GSM, weave structure, and collection colourways',
        'Selection of presentation format (hardbound book, waterfall hanger, ring set, or storyboard card)',
        'Confirmation of board weight, cover wrap material, hardware finish, and branding options',
        'Preparation of a project-specific commercial quotation and production schedule',
      ],
    },
    {
      num: '2',
      title: 'Technical Prototype & Layout',
      stageLabel: 'Stage 02 • Pre-Production Approval',
      details: [
        'Structural dieline preparation for covers, spine width, and header cards',
        'Graphic layout proofing for front cover branding, spine titles, and back specification tables',
        'Confirmation of swatch dimensions, stepped cascade overlap, and shade sequence',
        'Sign-off on specification proofs or pre-production prototype before bulk execution',
      ],
    },
    {
      num: '3',
      title: 'Partner Production Coordination',
      stageLabel: 'Stage 03 • Managed OEM Execution',
      details: [
        'Coordinated execution across specialised manufacturing partners under SamplingHub oversight',
        'Precision swatch cutting with pinked (zig-zag), straight, or sealed edges suited to the fabric weave',
        'Custom cover fabrication with matte/gloss lamination, bookcloth, or faux-leather wraps and foil/UV branding',
        'Sequential swatch mounting, waterfall assembly, or screw-post/ring binding',
      ],
    },
    {
      num: '4',
      title: 'Centralised Quality Inspection',
      stageLabel: 'Stage 04 • Quality Verification',
      details: [
        'Verification of swatch shade sequence and SKU/barcode label alignment against approved master sheets',
        'Inspection of pinked or straight swatch edges for clean presentation',
        'Check of adhesive mounting security, spine alignment, and hardware fastening',
        'Visual inspection of cover lamination, foil stamping, and corners prior to packing',
      ],
    },
    {
      num: '5',
      title: 'Export Packing & Dispatch',
      stageLabel: 'Stage 05 • Finished-Product Supply',
      details: [
        'Individual protective poly-bagging or shrink-wrapping to guard against dust and transit moisture',
        'Packing into corrugated master cartons with corner protection',
        'Preparation of GST tax invoices for domestic orders or commercial invoices and packing lists for export',
        'Coordinated dispatch via domestic surface transport or international freight forwarders',
      ],
    },
  ];

  return (
    <div className="pt-24 bg-white">
      {/* Hero */}
      <section className="bg-navy text-white py-20">
        <div className="max-w-7xl mx-auto px-4 text-center">
          <span className="text-gold-light font-bold text-xs uppercase tracking-[0.25em] block mb-3">
            Managed OEM Production Workflow
          </span>
          <h1 className="text-4xl md:text-5xl font-extrabold mb-6">
            How We Coordinate Custom Sample Production
          </h1>
          <p className="text-xl text-gray-300 max-w-3xl mx-auto">
            From initial specification review and layout proofing to specialised partner production, centralised quality inspection, and finished-product dispatch.
          </p>
        </div>
      </section>

      {/* Detailed Steps */}
      <section className="py-24 max-w-5xl mx-auto px-4 space-y-16">
        {steps.map((s) => (
          <div key={s.num} className="grid md:grid-cols-12 gap-8 items-start border-b border-gray-100 pb-16 last:border-0">
            <div className="md:col-span-4">
              <span className="text-6xl font-black text-gold/20 block mb-2">0{s.num}</span>
              <h2 className="text-2xl font-extrabold text-navy mb-2">{s.title}</h2>
              <span className="inline-block bg-teal/10 text-teal text-xs font-bold px-3 py-1 rounded-full uppercase">
                {s.stageLabel}
              </span>
            </div>
            <div className="md:col-span-8 bg-softgray p-8 rounded-2xl border border-gray-200">
              <h4 className="font-bold text-navy mb-4 uppercase text-xs tracking-widest">
                Key Coordination Activities:
              </h4>
              <ul className="space-y-3">
                {s.details.map((d, i) => (
                  <li key={i} className="flex items-start text-sm text-charcoal">
                    <span className="text-gold mr-3 font-bold">✓</span> {d}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        ))}
      </section>

      {/* Quality & Inspection Callout */}
      <section className="py-24 bg-navy text-white">
        <div className="max-w-7xl mx-auto px-4 grid lg:grid-cols-2 gap-16 items-center">
          <div>
            <span className="text-gold-light font-bold text-xs uppercase tracking-widest block mb-2">
              Quality Verification
            </span>
            <h2 className="text-3xl font-extrabold mb-6 text-gold-light">
              Centralised Pre-Dispatch Inspection
            </h2>
            <p className="text-gray-300 mb-8 leading-relaxed">
              Every textile collection represents your brand in front of wholesale buyers, interior designers, and showroom specifiers. Before finished books or hangers are packed for dispatch, our coordination team conducts a centralised quality check across four critical areas:
            </p>
            <div className="space-y-4">
              {[
                'Shade & SKU Sequence Verification: Ensuring fabric swatches match the approved master layout and colourway order.',
                'Edge & Mounting Check: Confirming clean pinked or straight cuts and secure adhesive or mechanical fastening.',
                'Cover & Spine Inspection: Checking cover lamination, foil/UV branding clarity, and hardware alignment.',
                'Protective Carton Packing: Verifying poly-sleeve wrapping and master carton cushioning for safe transit.',
              ].map((item, i) => (
                <div key={i} className="flex items-start space-x-3 bg-white/5 p-4 rounded-lg">
                  <span className="text-teal font-bold">●</span>
                  <span className="text-sm font-medium">{item}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="bg-white/5 border border-white/10 rounded-2xl overflow-hidden shadow-2xl">
            <picture className="w-full h-80 block">
              <source srcSet={responsiveSrcSet(STUDIO_MEDIA.upholsteryBookSecondary.src)} sizes="(max-width: 1024px) 100vw, 800px" type="image/webp" />
              <img
                src={STUDIO_MEDIA.upholsteryBookSecondary.src}
                alt={STUDIO_MEDIA.upholsteryBookSecondary.alt}
                width={800}
                height={320}
                loading="lazy"
                onError={(e) => {
                  const target = e.currentTarget;
                  target.onerror = null;
                  target.src = createStudioPlaceholderSvg(
                    'Centralised Quality Inspection',
                    'DIGITEX STUDIO • THANE-BHIWANDI',
                    'Pre-dispatch verification of swatch alignment, labels, and binding'
                  );
                }}
                className="w-full h-80 object-cover"
                decoding="async"
              />
            </picture>
            <div className="p-6 bg-navy/90 border-t border-white/10">
              <p className="text-xs font-bold text-gold-light uppercase tracking-wider mb-1">
                Illustrative Format Mockup • Hardbound Swatch Architecture
              </p>
              <p className="text-sm text-gray-300">
                Stepped pinked upholstery swatches, rigid cover casing, and aligned shade presentation verified prior to packing.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="py-20 text-center">
        <h2 className="text-3xl font-extrabold text-navy mb-8">
          Ready to Plan Your Custom Sampling Run?
        </h2>
        <button
          onClick={onQuoteClick}
          className="px-10 py-5 bg-gold text-white font-black rounded-lg text-lg shadow-xl hover:scale-105 transition-transform uppercase tracking-wider"
        >
          Request a Project Quotation
        </button>
      </section>
    </div>
  );
};

export default ManufacturingProcessPage;
