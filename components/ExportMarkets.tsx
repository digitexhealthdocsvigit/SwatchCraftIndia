import React from 'react';

interface ExportMarketsProps {
  onExplore?: () => void;
}

const ExportMarkets: React.FC<ExportMarketsProps> = ({ onExplore }) => {
  const regions = [
    {
      region: 'Domestic Textile Hubs (India)',
      markets: 'Mumbai, Bhiwandi, Surat, Ahmedabad, Delhi NCR, Panipat, Karur, Tirupur, Bengaluru',
      highlight: 'Direct coordination with Indian weaving mills, processing houses, and furnishing distributors.',
    },
    {
      region: 'Middle East & Gulf Markets',
      markets: 'UAE, Saudi Arabia, Qatar, Oman & Regional Hospitality Suppliers',
      highlight: 'Custom hardbound upholstery books, drapery headers, and contract furnishing sample kits.',
    },
    {
      region: 'Europe, UK & North America',
      markets: 'Textile Editors, Interior Wholesalers & Contract Fabric Specifiers',
      highlight: 'White-label OEM sample book assembly, custom cover branding, and export-packed shipments.',
    },
  ];

  return (
    <section className="py-20 bg-softgray border-b border-gray-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-12 gap-4">
          <div>
            <span className="text-gold font-bold text-xs uppercase tracking-widest block mb-2">
              Domestic &amp; International B2B Supply
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-navy">
              Coordinated Sampling for Textile Exporters &amp; Editors
            </h2>
          </div>
          {onExplore && (
            <a
              href="/export-markets"
              onClick={(e) => {
                if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                e.preventDefault();
                onExplore();
              }}
              className="bg-navy hover:bg-navy/90 text-white font-bold px-5 py-3 rounded-lg text-xs uppercase tracking-wider transition-all"
            >
              Export Coordination Details →
            </a>
          )}
        </div>

        <div className="grid lg:grid-cols-3 gap-8">
          {regions.map((r, idx) => (
            <div key={idx} className="bg-white p-8 rounded-xl border border-gray-200 shadow-sm">
              <span className="text-xs font-bold text-teal uppercase tracking-wider block mb-2">
                {r.markets}
              </span>
              <h3 className="text-xl font-bold text-navy mb-3">{r.region}</h3>
              <p className="text-sm text-charcoal/80 leading-relaxed">{r.highlight}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default ExportMarkets;
