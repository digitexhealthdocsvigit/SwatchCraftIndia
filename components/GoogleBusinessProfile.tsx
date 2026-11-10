import React from 'react';
import { ViewState } from '../App.tsx';
import { APPROVED_BUSINESS_POSITIONING } from '../utils/seoMetadata.ts';

interface Props {
  onNavigate: (view: ViewState) => void;
}

const GoogleBusinessProfile: React.FC<Props> = ({ onNavigate }) => {
  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    alert('Copied to clipboard!');
  };

  const products = [
    {
      n: 'Wallpaper Sample Books',
      d: 'Custom hardbound wallpaper and wallcovering sample books with full-repeat pattern sheets, concealed post binding, and custom cover branding. Quoted per specification.',
    },
    {
      n: 'Upholstery Swatch Books',
      d: 'Custom hardbound upholstery fabric sample books engineered for heavy-GSM furniture textiles with precision pinked edges and reinforced spines. Quoted per specification.',
    },
    {
      n: 'Curtain & Drapery Sample Albums',
      d: 'Oversized curtain and drapery sample albums with screw-post binding hardware and printed shade tags for showroom drape evaluation. Quoted per specification.',
    },
    {
      n: 'Waterfall Swatch Hangers',
      d: 'Single-header, bi-fold, and tri-fold waterfall swatch cards displaying complete fabric colourways in a stepped cascade. Quoted per specification.',
    },
    {
      n: 'Fabric Hanger Headers',
      d: 'Rigid board showroom hanger headers with custom branding and hook hardware for full-length textile drops. Quoted per specification.',
    },
    {
      n: 'Ring Swatch Sets & Storyboard Cards',
      d: 'Portable metal-ring feeler swatch sets with reinforced eyelet grommets and die-cut window sample cards for architectural binders. Quoted per specification.',
    },
  ];

  return (
    <div className="pt-32 pb-24 bg-white min-h-screen px-4">
      <div className="max-w-5xl mx-auto">
        <header className="mb-16 border-b border-gray-100 pb-12">
          <div className="flex items-center gap-4 mb-4">
            <span className="bg-navy text-white text-[10px] font-black px-4 py-2 rounded-full uppercase tracking-widest">
              Internal Resource
            </span>
            <span className="text-gray-400 font-bold text-xs uppercase">Verified Business Profile Copy</span>
          </div>
          <h1 className="text-4xl md:text-5xl font-black text-navy leading-tight tracking-tighter mb-4">
            Google Business <span className="text-gold">Profile Reference</span>
          </h1>
          <p className="text-gray-500 text-lg font-medium">
            Approved business description and product catalog entries aligned with verified company positioning.
          </p>
        </header>

        <div className="grid gap-16">
          <section className="bg-gray-50 p-10 rounded-3xl border border-gray-100">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-black text-navy uppercase tracking-widest border-l-4 border-gold pl-6">
                Approved Business Description
              </h2>
              <button
                onClick={() => copyToClipboard(APPROVED_BUSINESS_POSITIONING)}
                className="text-[10px] font-black text-teal uppercase tracking-widest hover:underline"
              >
                Copy Description
              </button>
            </div>
            <div className="prose prose-sm text-gray-600 leading-relaxed font-medium bg-white p-8 rounded-2xl border border-gray-200">
              {APPROVED_BUSINESS_POSITIONING}
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-black text-navy uppercase tracking-widest border-l-4 border-gold pl-6 mb-8">
              Product Format Descriptions
            </h2>
            <div className="space-y-4">
              {products.map((p, i) => (
                <div key={i} className="bg-gray-50 p-8 rounded-2xl border border-gray-100 group">
                  <div className="flex justify-between items-center mb-3">
                    <h4 className="font-bold text-navy uppercase tracking-widest text-sm">{p.n}</h4>
                    <button
                      onClick={() => copyToClipboard(`${p.n}: ${p.d}`)}
                      className="text-[10px] font-black text-teal uppercase hover:underline"
                    >
                      Copy
                    </button>
                  </div>
                  <p className="text-gray-600 text-sm leading-relaxed">{p.d}</p>
                </div>
              ))}
            </div>
          </section>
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

export default GoogleBusinessProfile;
