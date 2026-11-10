import React from 'react';

const QualityCertifications: React.FC = () => {
  const credentials = [
    {
      badge: 'GST Registered',
      title: 'Verified Indian B2B Entity',
      desc: 'Full tax-compliant invoicing and commercial documentation for domestic textile mills and furnishing brands.',
    },
    {
      badge: 'Export Documentation',
      title: 'International B2B Coordination',
      desc: 'Commercial invoices, packing lists, and HS code classification support coordinated for international sample shipments.',
    },
    {
      badge: 'Multi-Stage Inspection',
      title: 'Centralised Quality Verification',
      desc: 'Pre-dispatch checks on fabric pinking, shade sequence accuracy, adhesive bonding, and spine alignment.',
    },
    {
      badge: 'Custom Branding',
      title: 'OEM White-Label Production',
      desc: 'Confidential custom manufacturing with hot foil stamping, debossing, spot UV, and bespoke cover cloths.',
    },
  ];

  return (
    <section className="py-16 bg-navy text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto mb-12">
          <span className="text-gold-light font-bold text-xs uppercase tracking-widest block mb-2">
            Compliance &amp; Quality Assurance
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold">
            Coordinated for Domestic &amp; International B2B Buyers
          </h2>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {credentials.map((c, idx) => (
            <div key={idx} className="bg-white/5 border border-white/10 rounded-xl p-6 hover:border-gold/50 transition-colors">
              <span className="inline-block bg-gold/20 text-gold-light text-[11px] font-bold uppercase tracking-wider px-3 py-1 rounded-full mb-4">
                {c.badge}
              </span>
              <h3 className="text-base font-bold text-white mb-2">{c.title}</h3>
              <p className="text-xs text-gray-300 leading-relaxed">{c.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default QualityCertifications;
