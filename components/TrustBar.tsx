import React from 'react';

const TrustBar: React.FC = () => {
  const trustItems = [
    {
      label: 'Established in 2011',
      sub: 'Thane-Bhiwandi, Maharashtra',
      icon: (
        <svg className="w-6 h-6 text-gold-light" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6 -3a9 9 0 1 1 -18 0 9 9 0 0 1 18 0z" />
        </svg>
      ),
    },
    {
      label: 'Managed OEM Partner Network',
      sub: 'Specialised Production Coordination',
      icon: (
        <svg className="w-6 h-6 text-gold-light" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3.055 11H5a2 2 0 0 1 2 2v1a2 2 0 0 0 2 2 2 2 0 0 1 2 2v2.945M8 3.935V5.5A2.5 2.5 0 0 0 10.5 8h.5a2 2 0 0 1 2 2 2 2 0 1 0 4 0 2 2 0 0 1 2 -2h1.064M15 20.488V18a2 2 0 0 1 2 -2h3.064M21 12a9 9 0 1 1 -18 0 9 9 0 0 1 18 0z" />
        </svg>
      ),
    },
    {
      label: 'Centralised Quality Inspection',
      sub: 'Shade, Cutting & Binding Verification',
      icon: (
        <svg className="w-6 h-6 text-gold-light" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4 -4M7.835 4.697a3.42 3.42 0 0 0 1.946 -.806 3.42 3.42 0 0 1 4.438 0 3.42 3.42 0 0 0 1.946 .806 3.42 3.42 0 0 1 3.138 3.138 3.42 3.42 0 0 0 .806 1.946 3.42 3.42 0 0 1 0 4.438 3.42 3.42 0 0 0 -.806 1.946 3.42 3.42 0 0 1 -3.138 3.138 3.42 3.42 0 0 0 -1.946 .806 3.42 3.42 0 0 1 -4.438 0 3.42 3.42 0 0 0 -1.946 -.806 3.42 3.42 0 0 1 -3.138 -3.138 3.42 3.42 0 0 0 -.806 -1.946 3.42 3.42 0 0 1 0 -4.438 3.42 3.42 0 0 0 .806 -1.946 3.42 3.42 0 0 1 3.138 -3.138z" />
        </svg>
      ),
    },
    {
      label: 'Custom B2B Specifications',
      sub: 'Project-Specific Quotations',
      icon: (
        <svg className="w-6 h-6 text-gold-light" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
        </svg>
      ),
    },
  ];

  return (
    <div className="bg-navy border-y border-white/10 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8">
          {trustItems.map((item, idx) => (
            <div key={idx} className="flex items-center space-x-3.5">
              <div className="bg-white/5 p-3 rounded-lg border border-white/10 flex-shrink-0">
                {item.icon}
              </div>
              <div>
                <h3 className="font-bold text-white text-sm sm:text-base leading-tight">{item.label}</h3>
                <p className="text-xs text-gray-400 mt-0.5">{item.sub}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default TrustBar;
