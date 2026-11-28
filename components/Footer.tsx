import React from 'react';
import { ViewState, VIEW_TO_PATH, handleSpaLinkClick } from '../App.tsx';

interface FooterProps {
  onNavigate: (view: ViewState) => void;
  onDownloadClick?: () => void;
}

const Footer: React.FC<FooterProps> = ({ onNavigate, onDownloadClick }) => {
  return (
    <footer className="bg-navy text-white pt-16 pb-12 border-t border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 mb-14">
          {/* Column 1: Brand & Address */}
          <div>
            <a
              href={VIEW_TO_PATH['home']}
              onClick={(e) => handleSpaLinkClick(e, 'home', onNavigate)}
              className="flex flex-col text-left mb-5 focus:outline-none"
            >
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 bg-gold rounded flex items-center justify-center text-white font-bold text-base">
                  S
                </div>
                <span className="text-2xl font-extrabold tracking-tight text-white">
                  SAMPLING<span className="text-gold-light">HUB</span>
                </span>
              </div>
              <span className="text-[10px] tracking-[0.18em] text-gold-light font-semibold uppercase mt-1">
                OEM Fabric Sampling Solutions
              </span>
            </a>
            <p className="text-gray-300 text-sm leading-relaxed mb-5">
              India-based OEM fabric sampling solutions provider specialising in customised fabric sample books, swatch cards, waterfall hangers, sample headers and textile presentation systems. Established in 2011.
            </p>
            <div className="text-xs text-gray-300 space-y-1.5 border-l-2 border-gold/40 pl-3">
              <p className="text-white font-semibold">Digitex Studio (SamplingHub)</p>
              <p>402, 4th Floor, Swojas House, Near Rambaug Lane No. 4,</p>
              <p>Kalyan Road, Bhiwandi - 421302, Dist. Thane, MH, India</p>
              <p className="pt-1 text-gold-light font-medium">+91 9004962871 | digitex.studio@gmail.com</p>
            </div>
          </div>

          {/* Column 2: Product Lines */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-widest text-gold-light mb-5">Product Formats</h4>
            <ul className="space-y-2.5 text-sm text-gray-300">
              <li><a href={VIEW_TO_PATH['products-overview']} onClick={(e) => handleSpaLinkClick(e, 'products-overview', onNavigate)} className="hover:text-white transition-colors text-left">All 7 Product Formats</a></li>
              <li><a href={VIEW_TO_PATH['product-wallpaper']} onClick={(e) => handleSpaLinkClick(e, 'product-wallpaper', onNavigate)} className="hover:text-white transition-colors text-left">Wallpaper Sample Books</a></li>
              <li><a href={VIEW_TO_PATH['product-upholstery']} onClick={(e) => handleSpaLinkClick(e, 'product-upholstery', onNavigate)} className="hover:text-white transition-colors text-left">Upholstery Swatch Books</a></li>
              <li><a href={VIEW_TO_PATH['product-curtain']} onClick={(e) => handleSpaLinkClick(e, 'product-curtain', onNavigate)} className="hover:text-white transition-colors text-left">Curtain &amp; Drapery Albums</a></li>
              <li><a href={VIEW_TO_PATH['product-waterfall']} onClick={(e) => handleSpaLinkClick(e, 'product-waterfall', onNavigate)} className="hover:text-white transition-colors text-left">Waterfall Swatch Cards</a></li>
              <li><a href={VIEW_TO_PATH['product-hanger']} onClick={(e) => handleSpaLinkClick(e, 'product-hanger', onNavigate)} className="hover:text-white transition-colors text-left">Fabric Hanger Swatches</a></li>
              <li><a href={VIEW_TO_PATH['product-ring-swatch']} onClick={(e) => handleSpaLinkClick(e, 'product-ring-swatch', onNavigate)} className="hover:text-white transition-colors text-left">Ring Swatch Sets</a></li>
              <li><a href={VIEW_TO_PATH['product-sample-cards']} onClick={(e) => handleSpaLinkClick(e, 'product-sample-cards', onNavigate)} className="hover:text-white transition-colors text-left">Sample Storyboard Cards</a></li>
            </ul>
          </div>

          {/* Column 3: Company & Capabilities */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-widest text-gold-light mb-5">Company &amp; Operations</h4>
            <ul className="space-y-2.5 text-sm text-gray-300">
              <li><a href={VIEW_TO_PATH['about']} onClick={(e) => handleSpaLinkClick(e, 'about', onNavigate)} className="hover:text-white transition-colors text-left">About SamplingHub</a></li>
              <li><a href={VIEW_TO_PATH['manufacturing']} onClick={(e) => handleSpaLinkClick(e, 'manufacturing', onNavigate)} className="hover:text-white transition-colors text-left">Production Process</a></li>
              <li><a href={VIEW_TO_PATH['export']} onClick={(e) => handleSpaLinkClick(e, 'export', onNavigate)} className="hover:text-white transition-colors text-left">Export Markets &amp; Logistics</a></li>
              <li><a href={VIEW_TO_PATH['portfolio']} onClick={(e) => handleSpaLinkClick(e, 'portfolio', onNavigate)} className="hover:text-white transition-colors text-left">Portfolio &amp; Format Showcase</a></li>
              <li><a href={VIEW_TO_PATH['pricing']} onClick={(e) => handleSpaLinkClick(e, 'pricing', onNavigate)} className="hover:text-white transition-colors text-left">Quotation &amp; Specification Guide</a></li>
              <li><a href={VIEW_TO_PATH['fabric-calculator']} onClick={(e) => handleSpaLinkClick(e, 'fabric-calculator', onNavigate)} className="hover:text-white transition-colors text-left">Fabric Consumption Calculator</a></li>
              <li><a href={VIEW_TO_PATH['blog']} onClick={(e) => handleSpaLinkClick(e, 'blog', onNavigate)} className="hover:text-white transition-colors text-left">Industry Guides &amp; Blog</a></li>
              <li><a href={VIEW_TO_PATH['contact-page']} onClick={(e) => handleSpaLinkClick(e, 'contact-page', onNavigate)} className="hover:text-white transition-colors text-left">Contact &amp; RFQ</a></li>
            </ul>
          </div>

          {/* Column 4: Export & Buyer Resources */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-widest text-gold-light mb-5">Buyer Resources</h4>
            <p className="text-gray-300 text-xs leading-relaxed mb-4">
              Download our B2B Technical Specification Guide covering board options, binding hardware, swatch layouts, and quotation parameters.
            </p>
            {onDownloadClick && (
              <button
                onClick={onDownloadClick}
                className="w-full bg-white/10 hover:bg-gold hover:text-white text-white border border-white/15 font-bold py-3 px-4 rounded-lg text-xs uppercase tracking-wider transition-all mb-6 flex items-center justify-center gap-2"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 0 0 3 3h10a3 3 0 0 0 3 -3v-1m-4 -4l-4 4m0 0l-4 -4m4 4V4" />
                </svg>
                Download Spec Sheet
              </button>
            )}
            <div className="bg-white/5 rounded-lg p-4 border border-white/10">
              <p className="text-[11px] font-bold text-gold-light uppercase tracking-wider mb-1">Business Hours (IST)</p>
              <p className="text-xs text-gray-300">Mon – Sat: 9:30 AM – 6:30 PM IST</p>
              <p className="text-[11px] text-gray-300 mt-1">Export & Domestic B2B Desk</p>
            </div>
          </div>
        </div>

        <div className="pt-8 border-t border-white/10 flex flex-col sm:flex-row justify-between items-center text-gray-300 text-xs gap-4">
          <p>© {new Date().getFullYear()} SamplingHub (Digitex Studio). All Rights Reserved.</p>
          <div className="flex flex-wrap items-center gap-6">
            <a href={VIEW_TO_PATH['privacy']} onClick={(e) => handleSpaLinkClick(e, 'privacy', onNavigate)} className="hover:text-white transition-colors">Privacy Policy</a>
            <a href={VIEW_TO_PATH['terms']} onClick={(e) => handleSpaLinkClick(e, 'terms', onNavigate)} className="hover:text-white transition-colors">Terms of Service</a>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
