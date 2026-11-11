import React from 'react';
import { ViewState } from '../App.tsx';
import { APPROVED_BUSINESS_POSITIONING } from '../utils/seoMetadata.ts';

interface Props {
  onNavigate: (view: ViewState) => void;
}

const OutreachTemplates: React.FC<Props> = ({ onNavigate }) => {
  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    alert('Template copied to clipboard!');
  };

  const templates = [
    {
      id: 'b2b-intro',
      title: 'TEMPLATE 1: B2B INTRODUCTION & CAPABILITY OVERVIEW',
      target: 'Textile Mills, Fabric Editors, Wallpaper Distributors',
      subject: 'Custom OEM Fabric Sample Books & Waterfall Hangers — SamplingHub (Digitex Studio)',
      body: `Dear [Name],

${APPROVED_BUSINESS_POSITIONING}

We coordinate custom presentation formats tailored to your textile and wallcovering collections:
- Hardbound Wallpaper & Upholstery Sample Books
- Curtain & Drapery Sample Albums
- Stepped Waterfall Swatch Hangers & Headers
- Portable Metal-Ring Swatch Sets & Mounted Storyboard Cards

Every order is quoted and scheduled according to your specific fabric weight, swatch count, cover material, and branding requirements.

If you are planning an upcoming collection launch, we would be glad to review your specifications and prepare a custom quotation.

Best regards,

Vishal Pendharkar
SamplingHub (Digitex Studio)
402, 4th Floor, Swojas House, Kalyan Road, Bhiwandi - 421302, Dist. Thane, MH, India
digitex.studio@gmail.com | +91 9004962871`,
    },
    {
      id: 'directory',
      title: 'TEMPLATE 2: B2B TRADE DIRECTORY LISTING',
      target: 'Textile & Furnishing Trade Directories',
      subject: 'SamplingHub (Digitex Studio) — OEM Fabric Sampling Solutions Listing',
      body: `Company Name: SamplingHub (Digitex Studio)
Established: 2011
Location: 402, 4th Floor, Swojas House, Near Rambaug Lane No. 4, Kalyan Road, Bhiwandi - 421302, Dist. Thane, Maharashtra, India
Website: https://www.samplinghub.world
Contact: +91 9004962871 | digitex.studio@gmail.com

Overview:
${APPROVED_BUSINESS_POSITIONING}`,
    },
  ];

  return (
    <div className="pt-32 pb-24 bg-white min-h-screen px-4">
      <div className="max-w-5xl mx-auto">
        <header className="mb-14 border-b border-gray-100 pb-10">
          <span className="bg-navy text-white text-[10px] font-black px-4 py-2 rounded-full uppercase tracking-widest inline-block mb-4">
            Internal Communications Reference
          </span>
          <h1 className="text-4xl font-black text-navy leading-tight mb-3">
            Approved B2B Outreach Templates
          </h1>
          <p className="text-gray-500 text-base">
            Standardized B2B introduction templates aligned with verified company positioning.
          </p>
        </header>

        <div className="grid gap-12">
          {templates.map((tpl) => (
            <section
              key={tpl.id}
              className="bg-white p-8 rounded-3xl border border-gray-200 shadow-sm"
            >
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4 border-b border-gray-100 pb-4">
                <div>
                  <h2 className="text-lg font-black text-navy uppercase tracking-wider">{tpl.title}</h2>
                  <p className="text-teal font-bold text-xs uppercase tracking-wider mt-1">
                    Audience: {tpl.target}
                  </p>
                </div>
                <button
                  onClick={() => copyToClipboard(`Subject: ${tpl.subject}\n\n${tpl.body}`)}
                  className="bg-navy text-white text-xs font-bold px-5 py-2.5 rounded-lg uppercase tracking-wider hover:bg-gold hover:text-white transition-colors"
                >
                  Copy Template
                </button>
              </div>
              <div className="bg-softgray p-6 rounded-2xl border border-gray-200 text-charcoal text-xs leading-relaxed whitespace-pre-wrap font-medium">
                {tpl.body}
              </div>
            </section>
          ))}
        </div>

        <footer className="mt-16 text-center">
          <button
            onClick={() => onNavigate('home')}
            className="bg-navy text-white px-10 py-4 rounded-xl font-black uppercase tracking-widest text-xs"
          >
            Back to Home
          </button>
        </footer>
      </div>
    </div>
  );
};

export default OutreachTemplates;
