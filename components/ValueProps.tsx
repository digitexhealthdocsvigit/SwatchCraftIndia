import React from 'react';

interface ValuePropsProps {
  onLearnMore?: () => void;
}

const ValueProps: React.FC<ValuePropsProps> = ({ onLearnMore }) => {
  const props = [
    {
      title: 'Centralised Order Coordination',
      desc: 'We manage the complete customer order through specialised manufacturing partners—coordinating product development, material sourcing, assembly, and final supply from one point of contact.',
      metric: 'End-to-End OEM Management',
      icon: (
        <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M13 10V3L4 14h7v7l9-11h-7z" />
        </svg>
      ),
    },
    {
      title: 'Custom Material & Binding Architecture',
      desc: 'Board thickness, cover wraps, lamination finishes, foil or UV branding, and screw-post or ring hardware are customised to match your textile collection weight and showroom format.',
      metric: 'Tailored to Project Specification',
      icon: (
        <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
        </svg>
      ),
    },
    {
      title: 'Centralised Quality Inspection & Packing',
      desc: 'Finished sample books, waterfall hangers, and swatch cards undergo centralised inspection for swatch alignment, label accuracy, and protective carton packing prior to dispatch.',
      metric: 'Domestic & Export B2B Supply',
      icon: (
        <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M21 12a9 9 0 0 1 -9 9m9 -9a9 9 0 0 0 -9 -9m9 9H3m9 9a9 9 0 0 1 -9 -9m9 9c1.657 0 3 -4.03 3 -9s-1.343 -9 -3 -9m0 18c-1.657 0 -3 -4.03 -3 -9s1.343 -9 3 -9m-9 9a9 9 0 0 1 9 -9" />
        </svg>
      ),
    },
  ];

  return (
    <section className="py-20 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-12 gap-4">
          <div>
            <span className="text-gold font-bold text-xs uppercase tracking-widest block mb-2">
              Why Partner With SamplingHub
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-navy">
              Managed OEM Textile Presentation Solutions
            </h2>
          </div>
          {onLearnMore && (
            <a
              href="/about"
              onClick={(e) => {
                if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                e.preventDefault();
                onLearnMore();
              }}
              className="text-navy font-bold text-xs uppercase tracking-wider hover:text-gold transition-colors flex items-center gap-1.5"
            >
              About Our Operations
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 8l4 4m0 0l-4 4m4-4H3" />
              </svg>
            </a>
          )}
        </div>

        <div className="grid lg:grid-cols-3 gap-8">
          {props.map((p, idx) => (
            <div
              key={idx}
              className="bg-softgray p-8 rounded-xl border border-gray-200 hover:border-gold transition-all flex flex-col justify-between"
            >
              <div>
                <div className="w-12 h-12 bg-navy text-gold-light rounded-lg flex items-center justify-center mb-6">
                  {p.icon}
                </div>
                <h3 className="text-xl font-bold text-navy mb-3">{p.title}</h3>
                <p className="text-charcoal/80 text-sm leading-relaxed mb-6">{p.desc}</p>
              </div>
              <div className="pt-4 border-t border-gray-200/80">
                <span className="text-xs font-bold text-teal uppercase tracking-wider">{p.metric}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default ValueProps;
