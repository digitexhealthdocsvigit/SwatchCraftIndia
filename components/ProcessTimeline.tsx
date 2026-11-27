import React from 'react';

interface ProcessTimelineProps {
  onFullView?: () => void;
}

const ProcessTimeline: React.FC<ProcessTimelineProps> = ({ onFullView }) => {
  const steps = [
    {
      num: '01',
      title: 'Inquiry & Specification Review',
      desc: 'Share your fabric count, swatch dimensions, presentation format, and branding requirements for a tailored technical quotation.',
      stage: 'Stage 1',
    },
    {
      num: '02',
      title: 'Technical Prototype & Layout',
      desc: 'We prepare cover dielines, swatch layout proofs, and pre-production mockups for your team to review and approve before bulk assembly.',
      stage: 'Stage 2',
    },
    {
      num: '03',
      title: 'Partner Production Coordination',
      desc: 'Fabric cutting, custom cover fabrication, foil or UV branding, and stepped or bound swatch mounting are coordinated across specialised manufacturing partners.',
      stage: 'Stage 3',
    },
    {
      num: '04',
      title: 'Centralised Quality Inspection',
      desc: 'Completed sample books, waterfall hangers, and swatch cards undergo centralised verification for shade sequence, label accuracy, and binding finish.',
      stage: 'Stage 4',
    },
    {
      num: '05',
      title: 'Export Packing & Dispatch',
      desc: 'Finished units are packed in protective corrugated cartons and coordinated for domestic transport or international freight forwarding.',
      stage: 'Stage 5',
    },
  ];

  return (
    <section className="py-20 bg-white border-b border-gray-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-14 gap-4">
          <div>
            <span className="text-gold font-bold text-xs uppercase tracking-widest block mb-2">
              5-Stage OEM Coordination Workflow
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-navy">
              From Fabric Rolls to Finished Sample Books
            </h2>
          </div>
          {onFullView && (
            <a
              href="/manufacturing-process"
              onClick={(e) => {
                if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                e.preventDefault();
                onFullView();
              }}
              className="text-navy hover:text-gold font-bold text-xs uppercase tracking-wider flex items-center gap-1.5 transition-colors"
            >
              Inspect Detailed Process
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 8l4 4m0 0l-4 4m4-4H3" />
              </svg>
            </a>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-5 gap-6">
          {steps.map((s, idx) => (
            <div
              key={idx}
              className="bg-softgray rounded-xl p-6 border border-gray-200 relative flex flex-col justify-between hover:border-gold transition-colors"
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  <span className="text-2xl font-extrabold text-gold">{s.num}</span>
                  <span className="text-[11px] font-bold bg-navy text-white px-2.5 py-1 rounded">
                    {s.stage}
                  </span>
                </div>
                <h3 className="text-base font-bold text-navy mb-2">{s.title}</h3>
                <p className="text-xs text-charcoal/80 leading-relaxed">{s.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default ProcessTimeline;
