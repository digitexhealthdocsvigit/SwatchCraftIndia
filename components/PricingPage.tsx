import React from 'react';

interface Props {
  onQuoteClick: () => void;
  onDownloadSpec: () => void;
}

const PricingPage: React.FC<Props> = ({ onQuoteClick, onDownloadSpec }) => {
  const formatGuide = [
    {
      name: 'Wallpaper Sample Books & Catalogs',
      architecture: 'Hardbound cover with concealed post or screw-post spine',
      keyCostDrivers: 'Book dimensions, sheet count, cover wrap material (linen/PU/laminated print), and room-scene inserts',
      bestFor: 'Wallcovering editors, surface distributors & retail showroom libraries',
    },
    {
      name: 'Upholstery Fabric Swatch Books',
      architecture: 'Reinforced hardbound spine with pinked or overlocked fabric swatches',
      keyCostDrivers: 'Fabric GSM/thickness, swatch count per book, spine capacity, and foil or UV branding',
      bestFor: 'Upholstery weaving mills, sofa manufacturers & furnishing wholesalers',
    },
    {
      name: 'Curtain & Drapery Sample Albums',
      architecture: 'Oversized drop album with brass/nickel screw-post binding',
      keyCostDrivers: 'Drop height, sheer vs heavy drapery backing boards, and individual printed header tags',
      bestFor: 'Drapery brands, sheer mills & hospitality textile suppliers',
    },
    {
      name: 'Waterfall Swatch Hangers & Cards',
      architecture: 'Single-header, bi-fold, or tri-fold stepped cascade mount',
      keyCostDrivers: 'Card dimensions, board thickness, number of stepped colourways, and hook hardware',
      bestFor: 'Showroom racks, multi-colourway fabric lines & trade exhibitions',
    },
    {
      name: 'Fabric Hanger Swatch Headers',
      architecture: 'Rigid board header card with mechanical fastener and metal hook',
      keyCostDrivers: 'Header width, board weight, lamination finish, and hook/clip hardware selection',
      bestFor: 'Full-drop showroom rails & export sample presentations',
    },
    {
      name: 'Portable Ring Swatch Sets',
      architecture: 'Snap-lock metal ring with reinforced eyelet grommets on each swatch',
      keyCostDrivers: 'Ring diameter, grommet finish, swatch size, and individual backing spec labels',
      bestFor: 'Field sales representatives & compact textile feeler kits',
    },
    {
      name: 'Mounted Fabric Sample Cards',
      architecture: 'Flat shade cards or bi-fold architectural storyboard folders',
      keyCostDrivers: 'Die-cut window complexity, CMYK/Pantone print coverage, and swatch tipping count',
      bestFor: 'Architectural binders, mailers & seasonal colour cards',
    },
  ];

  const specificationFactors = [
    {
      title: '1. Format & Structural Dimensions',
      desc: 'Overall closed book size, spine depth, or header width determines board sheet utilization and carton packing dimensions.',
    },
    {
      title: '2. Board Weight & Cover Material',
      desc: 'Board thickness, imported or domestic bookcloth, textured PU leatherette, or matte/gloss laminated art paper are selected per collection weight.',
    },
    {
      title: '3. Swatch Count & Cutting Method',
      desc: 'Total swatches per unit, pinked (zig-zag) vs straight or overlocked edges, and stepped waterfall vs page-by-page mounting.',
    },
    {
      title: '4. Branding & Identification',
      desc: 'Hot foil stamping, blind debossing, spot UV, silk-screen printing, and variable SKU/barcode label application.',
    },
    {
      title: '5. Order Volume & Batch Structure',
      desc: 'Setup efficiencies across die-cutting, printing plates, and partner assembly scale with your total batch quantity.',
    },
    {
      title: '6. Packing & Dispatch Mode',
      desc: 'Individual poly-sleeves, shrink-wrapping, master carton specifications, and domestic vs export documentation requirements.',
    },
  ];

  return (
    <div className="pt-24 bg-white">
      {/* Hero */}
      <section className="bg-navy text-white py-20 text-center">
        <div className="max-w-4xl mx-auto px-4">
          <span className="text-gold-light font-bold text-xs uppercase tracking-[0.25em] block mb-3">
            Quotation-Based B2B Pricing
          </span>
          <h1 className="text-4xl md:text-5xl font-extrabold mb-6">
            Custom Quotation &amp; Specification Guide
          </h1>
          <p className="text-lg text-gray-300 max-w-3xl mx-auto">
            Every fabric sample book, waterfall hanger, and swatch card we coordinate is custom-built to your collection specifications. Review the structural factors that shape project quotations below.
          </p>
        </div>
      </section>

      {/* Specification Cost Drivers */}
      <section className="py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto mb-14">
          <span className="text-gold font-bold text-xs uppercase tracking-widest block mb-2">
            How Quotations Are Calculated
          </span>
          <h2 className="text-3xl font-extrabold text-navy">
            6 Key Factors That Determine Your Custom Quote
          </h2>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8 mb-20">
          {specificationFactors.map((factor, idx) => (
            <div key={idx} className="bg-softgray p-7 rounded-2xl border border-gray-200">
              <h3 className="text-lg font-bold text-navy mb-2">{factor.title}</h3>
              <p className="text-xs text-charcoal/80 leading-relaxed">{factor.desc}</p>
            </div>
          ))}
        </div>

        {/* Format Comparison Table */}
        <div className="mb-12">
          <h2 className="text-2xl font-extrabold text-navy mb-4">
            Presentation Format &amp; Specification Matrix
          </h2>
          <p className="text-sm text-charcoal/75 mb-6">
            Compare our 7 core B2B textile presentation formats to identify the right structure for your upcoming collection launch.
          </p>
          <div className="overflow-x-auto rounded-2xl border border-gray-200 shadow-lg">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-navy text-white uppercase text-xs font-bold tracking-widest">
                  <th className="p-5">Product Format</th>
                  <th className="p-5">Structural Architecture</th>
                  <th className="p-5">Primary Specification Variables</th>
                  <th className="p-5">Typical B2B Application</th>
                  <th className="p-5">Quotation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-sm">
                {formatGuide.map((row, idx) => (
                  <tr key={idx} className="hover:bg-softgray/50 transition-colors">
                    <td className="p-5 font-bold text-navy">{row.name}</td>
                    <td className="p-5 text-charcoal/80 text-xs leading-relaxed">{row.architecture}</td>
                    <td className="p-5 text-charcoal/80 text-xs leading-relaxed">{row.keyCostDrivers}</td>
                    <td className="p-5 text-charcoal/80 text-xs leading-relaxed">{row.bestFor}</td>
                    <td className="p-5">
                      <button
                        onClick={onQuoteClick}
                        className="text-teal font-bold hover:underline uppercase text-xs whitespace-nowrap"
                      >
                        Request Quote →
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Prototype & Pre-Production Note */}
        <div className="mt-16 grid md:grid-cols-2 gap-12 items-center bg-softgray p-8 sm:p-12 rounded-3xl border border-gray-200">
          <div>
            <span className="text-gold font-bold text-xs uppercase tracking-widest block mb-2">
              Pre-Production Verification
            </span>
            <h3 className="text-2xl font-extrabold text-navy mb-4">
              Prototype &amp; Specification Approval Workflow
            </h3>
            <p className="text-gray-600 text-sm leading-relaxed mb-6">
              Before bulk partner production begins, we prepare structural dielines, cover layout proofs, and—where required—physical pre-production prototypes so your team can verify board rigidity, cover branding, and swatch layout.
            </p>
            <div className="flex flex-wrap gap-4">
              <button
                onClick={onQuoteClick}
                className="px-6 py-3 bg-navy text-white font-bold rounded-lg text-xs uppercase tracking-widest hover:bg-navy/90 transition-all"
              >
                Request Custom Quotation
              </button>
              <button
                onClick={onDownloadSpec}
                className="px-6 py-3 border-2 border-navy text-navy font-bold rounded-lg text-xs uppercase tracking-widest hover:bg-navy hover:text-white transition-all"
              >
                Download Technical Spec Guide
              </button>
            </div>
          </div>
          <div className="bg-white p-8 rounded-2xl shadow-sm border border-gray-200">
            <h4 className="font-bold text-navy mb-4 text-sm uppercase tracking-wider">
              What to Include in Your RFQ for Fast Scoping:
            </h4>
            <ul className="space-y-2.5 text-xs text-gray-600">
              <li>• Preferred presentation format (book, waterfall hanger, ring set, or card)</li>
              <li>• Approximate number of fabric swatches or colourways per unit</li>
              <li>• Fabric type and approximate GSM (e.g. heavy upholstery vs sheer drapery)</li>
              <li>• Desired closed dimensions and cover branding style</li>
              <li>• Target batch quantity and delivery destination</li>
            </ul>
          </div>
        </div>
      </section>
    </div>
  );
};

export default PricingPage;
