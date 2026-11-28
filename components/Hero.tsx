import React from 'react';
import { ProductMediaCarousel } from './ProductMediaCarousel.tsx';
import { HERO_MEDIA_ITEMS } from '../config/mediaAssets.ts';
import { APPROVED_BUSINESS_POSITIONING } from '../utils/seoMetadata.ts';

interface HeroProps {
  onQuoteClick: () => void;
  onSampleClick: () => void;
  onDownloadClick: () => void;
}

const Hero: React.FC<HeroProps> = ({ onQuoteClick, onSampleClick, onDownloadClick }) => {
  return (
    <section className="relative pt-28 pb-16 lg:pt-36 lg:pb-24 bg-softgray overflow-hidden border-b border-gray-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="grid lg:grid-cols-12 gap-12 items-center">
          {/* Left Column: Core B2B Value Proposition */}
          <div className="lg:col-span-7">
            <div className="inline-flex items-center space-x-2 bg-navy/5 border border-navy/15 px-3.5 py-1.5 rounded-full mb-6 min-h-[2.75rem] sm:min-h-0">
              <span className="flex h-2 w-2 rounded-full bg-gold"></span>
              <span className="text-navy text-xs font-bold uppercase tracking-wider">
                Thane-Bhiwandi, India • OEM Fabric Sampling Solutions • Est. 2011
              </span>
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-navy leading-[1.15] mb-6 tracking-tight">
              Custom Fabric Sample Books, <span className="text-gold">Waterfall Hangers</span> &amp; Textile Presentation Systems
            </h1>

            <p className="text-base sm:text-lg text-charcoal/80 mb-8 leading-relaxed max-w-2xl">
              {APPROVED_BUSINESS_POSITIONING}
            </p>

            {/* Primary & Secondary CTAs */}
            <div className="flex flex-col sm:flex-row gap-3.5 mb-8">
              <button
                onClick={onQuoteClick}
                className="bg-gold hover:bg-gold/90 text-white font-bold px-7 py-4 rounded-lg text-sm uppercase tracking-wider transition-all shadow-md hover:shadow-lg text-center"
              >
                Request Custom Quote
              </button>
              <button
                onClick={onSampleClick}
                className="bg-navy hover:bg-navy/90 text-white font-bold px-7 py-4 rounded-lg text-sm uppercase tracking-wider transition-all text-center"
              >
                Order Sample Pack
              </button>
              <button
                onClick={onDownloadClick}
                className="bg-white hover:bg-gray-50 text-navy border border-gray-300 font-semibold px-5 py-4 rounded-lg text-sm transition-all flex items-center justify-center gap-2"
              >
                <svg className="w-4 h-4 text-gold" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 0 0 3 3h10a3 3 0 0 0 3 -3v-1m-4 -4l-4 4m0 0l-4 -4m4 4V4" />
                </svg>
                Spec Sheet
              </button>
            </div>

            {/* Key B2B Highlights */}
            <div className="grid grid-cols-3 gap-4 pt-6 border-t border-gray-200/80 max-w-xl">
              <div>
                <p className="text-xs font-bold text-gold uppercase tracking-wider">Product Range</p>
                <p className="text-sm font-bold text-navy mt-0.5">7 Core Formats</p>
              </div>
              <div>
                <p className="text-xs font-bold text-gold uppercase tracking-wider">Construction</p>
                <p className="text-sm font-bold text-navy mt-0.5">Custom Board &amp; Binding</p>
              </div>
              <div>
                <p className="text-xs font-bold text-gold uppercase tracking-wider">Coordination</p>
                <p className="text-sm font-bold text-navy mt-0.5">Centralised QC &amp; Supply</p>
              </div>
            </div>
          </div>

          {/* Right Column: Interactive Product Media Showcase */}
          <div className="lg:col-span-5">
            <ProductMediaCarousel
              items={HERO_MEDIA_ITEMS}
              badge="Product Format Showcase"
              aspectClassName="aspect-[4/3]"
            />
          </div>
        </div>
      </div>
    </section>
  );
};

export default Hero;
