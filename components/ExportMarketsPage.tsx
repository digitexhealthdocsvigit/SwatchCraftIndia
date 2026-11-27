import React from 'react';

interface Props {
  onQuoteClick: () => void;
}

const ExportMarketsPage: React.FC<Props> = ({ onQuoteClick }) => {
  const regions = [
    {
      title: 'Domestic Indian Textile & Furnishing Hubs',
      subtitle: 'Direct Mill & Distributor Coordination',
      description:
        'Situated in the Thane-Bhiwandi textile corridor of Maharashtra, we coordinate directly with weaving mills, processing houses, wallpaper distributors, and home furnishing brands across Mumbai, Surat, Ahmedabad, Delhi NCR, Panipat, Karur, Tirupur, and Bengaluru.',
      formats: [
        'Hardbound upholstery fabric swatch books',
        'Wallpaper & wallcovering dealer catalogs',
        'Portable feeler ring sets for wholesale agents',
        'Mounted shade cards & specification folders',
      ],
    },
    {
      title: 'Middle East & GCC Hospitality & Decor Buyers',
      subtitle: 'Showroom & Contract Sampling',
      description:
        'We support textile traders, curtain showrooms, and hospitality contract suppliers requiring structured sample presentation books, full-drop drapery albums, and branded fabric hanger headers.',
      formats: [
        'Oversized curtain & sheer drapery sample albums',
        'Stepped waterfall hangers with custom branding',
        'Hardbound contract upholstery presentation books',
        'Export-packed master cartons for air or sea dispatch',
      ],
    },
    {
      title: 'Europe, UK & North American Textile Editors',
      subtitle: 'White-Label OEM Sample Coordination',
      description:
        'For international fabric editors, wholesalers, and sourcing offices purchasing textiles from India or managing multi-collection launches, we coordinate white-label sample assembly, custom cover branding, and pre-dispatch inspection.',
      formats: [
        'Custom linen, bookcloth, and laminated hardbound covers',
        'Foil-stamped, debossed, or spot-UV brand identity',
        'Barcode, SKU, and multi-language specification labels',
        'Consolidated packing lists and commercial invoice support',
      ],
    },
  ];

  const coordinationSteps = [
    {
      step: '01',
      title: 'Specification & Format Scoping',
      desc: 'Share your fabric count, swatch dimensions, target format, and destination country so our team can prepare a project-specific quotation.',
    },
    {
      step: '02',
      title: 'Dieline Proofing & Prototype Sign-Off',
      desc: 'Review cover artwork layouts, spine specifications, and pre-production sample proofs prior to bulk partner production.',
    },
    {
      step: '03',
      title: 'Centralised Inspection & Export Packing',
      desc: 'Completed sample books and hangers are inspected for shade sequence and binding quality, then poly-sleeved and packed in corrugated master cartons.',
    },
    {
      step: '04',
      title: 'Documentation & Freight Coordination',
      desc: 'We prepare GST tax invoices for domestic buyers or commercial invoices and packing lists to support your nominated courier or freight forwarder.',
    },
  ];

  return (
    <div className="pt-24 bg-white">
      {/* Hero Section */}
      <section className="bg-navy text-white py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <span className="text-gold-light font-bold text-xs uppercase tracking-[0.25em] block mb-3">
              Domestic &amp; International B2B Supply
            </span>
            <h1 className="text-4xl md:text-5xl font-extrabold mb-6 leading-tight">
              Coordinated OEM Fabric Sampling for Domestic &amp; Export Markets
            </h1>
            <p className="text-lg text-gray-300 mb-8 leading-relaxed">
              SamplingHub (Digitex Studio) manages custom fabric sample book, waterfall hanger, and swatch card orders from Thane-Bhiwandi, Maharashtra—supporting Indian textile mills as well as international fabric editors and distributors.
            </p>
            <button
              onClick={onQuoteClick}
              className="bg-gold hover:bg-gold/90 text-white font-bold px-8 py-4 rounded-lg text-xs uppercase tracking-wider shadow-lg transition-all"
            >
              Request an Export / B2B Quotation
            </button>
          </div>
        </div>
      </section>

      {/* Regional Focus */}
      <section className="py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto mb-14">
          <span className="text-gold font-bold text-xs uppercase tracking-widest block mb-2">
            B2B Buyer Segments
          </span>
          <h2 className="text-3xl font-extrabold text-navy">
            Tailored Sampling Workflows by Market
          </h2>
        </div>

        <div className="grid lg:grid-cols-3 gap-8">
          {regions.map((region, idx) => (
            <div
              key={idx}
              className="bg-softgray rounded-2xl p-8 border border-gray-200 flex flex-col justify-between"
            >
              <div>
                <span className="text-xs font-bold text-teal uppercase tracking-wider block mb-2">
                  {region.subtitle}
                </span>
                <h3 className="text-xl font-bold text-navy mb-4">{region.title}</h3>
                <p className="text-sm text-charcoal/80 leading-relaxed mb-6">
                  {region.description}
                </p>
              </div>
              <div className="bg-white p-5 rounded-xl border border-gray-200">
                <p className="text-xs font-bold text-navy uppercase tracking-wider mb-3">
                  Commonly Requested Formats:
                </p>
                <ul className="space-y-2">
                  {region.formats.map((f, i) => (
                    <li key={i} className="text-xs text-charcoal/80 flex items-start">
                      <span className="text-gold font-bold mr-2">•</span>
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Coordination & Documentation Workflow */}
      <section className="py-20 bg-softgray border-y border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-14">
            <span className="text-gold font-bold text-xs uppercase tracking-widest block mb-2">
              Order &amp; Dispatch Coordination
            </span>
            <h2 className="text-3xl font-extrabold text-navy">
              How Domestic &amp; International Orders Are Managed
            </h2>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {coordinationSteps.map((item) => (
              <div key={item.step} className="bg-white p-7 rounded-xl border border-gray-200 shadow-sm">
                <span className="text-2xl font-extrabold text-gold block mb-3">{item.step}</span>
                <h3 className="text-base font-bold text-navy mb-2">{item.title}</h3>
                <p className="text-xs text-charcoal/80 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Commercial & Logistics Inquiry Note */}
      <section className="py-20 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-navy text-white rounded-2xl p-8 sm:p-12 shadow-xl">
          <div className="grid md:grid-cols-12 gap-8 items-center">
            <div className="md:col-span-8">
              <span className="text-gold-light font-bold text-xs uppercase tracking-widest block mb-2">
                Project-Specific Commercial Terms
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold mb-4">
                Quotation, Packing &amp; Dispatch Details
              </h2>
              <p className="text-gray-300 text-sm leading-relaxed mb-4">
                Because fabric sample books and hangers vary in dimensions, board weight, swatch count, and carton volume, commercial terms—including unit pricing, recommended batch size, production schedule, payment milestones, and shipping options—are confirmed individually on each quotation.
              </p>
              <p className="text-gray-300 text-sm leading-relaxed">
                Whether you are shipping fabric rolls from an Indian mill to our Bhiwandi coordination hub or arranging consolidated export dispatch, our team will align the workflow with your logistics preferences.
              </p>
            </div>
            <div className="md:col-span-4 text-center md:text-right">
              <button
                onClick={onQuoteClick}
                className="w-full md:w-auto bg-gold hover:bg-gold/90 text-white font-bold px-8 py-4 rounded-xl text-xs uppercase tracking-wider shadow-lg transition-all"
              >
                Request Project Quote
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default ExportMarketsPage;
