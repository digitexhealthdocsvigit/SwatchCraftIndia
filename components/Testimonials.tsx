import React from 'react';

const Testimonials: React.FC = () => {
  const applications = [
    {
      sector: 'Upholstery & Furniture Mills',
      focus: 'Hardbound Swatch Books & Feeler Rings',
      detail:
        'Designed for heavy-GSM chenilles, bouclés, velvets, and contract upholstery collections requiring reinforced spine construction, precision pinked swatch edges, and durable cover finishes.',
      tag: 'Showroom & Distributor Libraries',
    },
    {
      sector: 'Wallcovering & Surface Editors',
      focus: 'Oversized Wallpaper Catalog Books',
      detail:
        'Built to display full pattern repeats, textured non-woven substrates, and room-scene photography inserts with concealed post or screw-post binding.',
      tag: 'Retail & Specifier Catalogs',
    },
    {
      sector: 'Drapery, Sheer & Hospitality Suppliers',
      focus: 'Waterfall Hangers & Large-Drop Albums',
      detail:
        'Engineered to let buyers evaluate natural fabric drape, light filtration, and complete colourway cascades across showroom racks and trade exhibition displays.',
      tag: 'Hospitality & Interior Showrooms',
    },
  ];

  return (
    <section className="py-20 bg-softgray border-t border-gray-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto mb-12">
          <span className="text-gold font-bold text-xs uppercase tracking-widest block mb-2">
            B2B Industry Applications
          </span>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-navy">
            Tailored for Textile Mills, Editors &amp; Furnishing Brands
          </h2>
          <p className="text-charcoal/75 text-sm mt-3">
            Every sample book, hanger, and swatch card is configured around your fabric weight, collection size, and commercial presentation workflow.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-8">
          {applications.map((item, idx) => (
            <div
              key={idx}
              className="bg-white p-8 rounded-xl border border-gray-200 shadow-sm flex flex-col justify-between"
            >
              <div>
                <span className="inline-block bg-navy/5 text-navy text-[11px] font-bold uppercase tracking-wider px-3 py-1 rounded-full mb-4">
                  {item.sector}
                </span>
                <h3 className="text-lg font-bold text-navy mb-3">{item.focus}</h3>
                <p className="text-charcoal/85 text-sm leading-relaxed mb-6">{item.detail}</p>
              </div>
              <div className="pt-4 border-t border-gray-100">
                <p className="text-xs font-bold text-teal uppercase tracking-wider">{item.tag}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Testimonials;
