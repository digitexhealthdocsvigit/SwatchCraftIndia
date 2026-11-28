import React, { useState, useEffect } from 'react';
import { ViewState, VIEW_TO_PATH, handleSpaLinkClick } from '../App.tsx';

interface HeaderProps {
  onNavigate: (view: ViewState) => void;
  currentView: ViewState;
  onQuoteClick: () => void;
  onDownloadClick: () => void;
}

const Header: React.FC<HeaderProps> = ({ onNavigate, currentView, onQuoteClick, onDownloadClick }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const productLinks: { name: string; view: ViewState }[] = [
    { name: 'All Products Overview', view: 'products-overview' },
    { name: 'Wallpaper Sample Books', view: 'product-wallpaper' },
    { name: 'Upholstery Swatch Books', view: 'product-upholstery' },
    { name: 'Curtain Fabric Books', view: 'product-curtain' },
    { name: 'Waterfall Cards', view: 'product-waterfall' },
    { name: 'Fabric Hangers', view: 'product-hanger' },
    { name: 'Ring Swatch Sets', view: 'product-ring-swatch' },
    { name: 'Sample Cards', view: 'product-sample-cards' },
  ];

  const handleNav = (view: ViewState) => {
    onNavigate(view);
    setIsOpen(false);
    setIsDropdownOpen(false);
  };

  const handleAnchorNav = (e: React.MouseEvent<HTMLAnchorElement>, view: ViewState) => {
    handleSpaLinkClick(e, view, handleNav);
  };

  return (
    <header className={`fixed w-full z-50 transition-all duration-300 ${scrolled ? 'bg-white/95 backdrop-blur-md shadow-md py-3' : 'bg-white py-5 shadow-sm'}`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center">
          {/* Logo */}
          <div className="flex items-center">
            <a
              href={VIEW_TO_PATH['home']}
              onClick={(e) => handleAnchorNav(e, 'home')}
              className="flex flex-col text-left focus:outline-none group"
            >
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 bg-navy rounded flex items-center justify-center text-gold-light font-bold text-lg group-hover:bg-gold group-hover:text-white transition-colors">
                  S
                </div>
                <span className="text-xl md:text-2xl font-extrabold tracking-tight text-navy">
                  SAMPLING<span className="text-gold">HUB</span>
                </span>
              </div>
              <span className="text-[10px] tracking-[0.15em] text-charcoal/70 font-semibold uppercase mt-0.5">
                OEM Fabric Sampling Solutions
              </span>
            </a>
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center space-x-7" aria-label="Primary Navigation">
            <a
              href={VIEW_TO_PATH['home']}
              onClick={(e) => handleAnchorNav(e, 'home')}
              className={`text-xs font-bold uppercase tracking-wider transition-colors ${currentView === 'home' ? 'text-gold' : 'text-charcoal hover:text-gold'}`}
            >
              Home
            </a>

            <a
              href={VIEW_TO_PATH['about']}
              onClick={(e) => handleAnchorNav(e, 'about')}
              className={`text-xs font-bold uppercase tracking-wider transition-colors ${currentView === 'about' ? 'text-gold' : 'text-charcoal hover:text-gold'}`}
            >
              About Us
            </a>

            {/* Products Dropdown */}
            <div
              className="relative"
              onMouseEnter={() => setIsDropdownOpen(true)}
              onMouseLeave={() => setIsDropdownOpen(false)}
            >
              <a
                href={VIEW_TO_PATH['products-overview']}
                onClick={(e) => handleAnchorNav(e, 'products-overview')}
                className={`flex items-center text-xs font-bold uppercase tracking-wider transition-colors py-2 ${currentView.startsWith('product') ? 'text-gold' : 'text-charcoal hover:text-gold'}`}
              >
                Products
                <svg className="ml-1 w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
                </svg>
              </a>

              {isDropdownOpen && (
                <div className="absolute left-0 w-64 bg-white border border-gray-100 shadow-xl rounded-xl py-2 z-50">
                  {productLinks.map((p) => (
                    <a
                      key={p.view}
                      href={VIEW_TO_PATH[p.view]}
                      onClick={(e) => handleAnchorNav(e, p.view)}
                      className={`block w-full text-left px-5 py-2.5 text-xs font-semibold transition-colors ${currentView === p.view ? 'bg-softgray text-gold font-bold' : 'text-charcoal hover:bg-softgray hover:text-navy'}`}
                    >
                      {p.name}
                    </a>
                  ))}
                </div>
              )}
            </div>

            <a
              href={VIEW_TO_PATH['manufacturing']}
              onClick={(e) => handleAnchorNav(e, 'manufacturing')}
              className={`text-xs font-bold uppercase tracking-wider transition-colors ${currentView === 'manufacturing' ? 'text-gold' : 'text-charcoal hover:text-gold'}`}
            >
              Process
            </a>
            <a
              href={VIEW_TO_PATH['export']}
              onClick={(e) => handleAnchorNav(e, 'export')}
              className={`text-xs font-bold uppercase tracking-wider transition-colors ${currentView === 'export' ? 'text-gold' : 'text-charcoal hover:text-gold'}`}
            >
              Export Markets
            </a>
            <a
              href={VIEW_TO_PATH['portfolio']}
              onClick={(e) => handleAnchorNav(e, 'portfolio')}
              className={`text-xs font-bold uppercase tracking-wider transition-colors ${currentView === 'portfolio' ? 'text-gold' : 'text-charcoal hover:text-gold'}`}
            >
              Portfolio
            </a>
            <a
              href={VIEW_TO_PATH['pricing']}
              onClick={(e) => handleAnchorNav(e, 'pricing')}
              className={`text-xs font-bold uppercase tracking-wider transition-colors ${currentView === 'pricing' ? 'text-gold' : 'text-charcoal hover:text-gold'}`}
            >
              Pricing Guide
            </a>
            <a
              href={VIEW_TO_PATH['fabric-calculator']}
              onClick={(e) => handleAnchorNav(e, 'fabric-calculator')}
              className={`text-xs font-bold uppercase tracking-wider transition-colors ${currentView === 'fabric-calculator' ? 'text-gold' : 'text-charcoal hover:text-gold'}`}
            >
              Calculator
            </a>
            <a
              href={VIEW_TO_PATH['blog']}
              onClick={(e) => handleAnchorNav(e, 'blog')}
              className={`text-xs font-bold uppercase tracking-wider transition-colors ${currentView === 'blog' || currentView === 'blog-post' ? 'text-gold' : 'text-charcoal hover:text-gold'}`}
            >
              Blog
            </a>
            <a
              href={VIEW_TO_PATH['contact-page']}
              onClick={(e) => handleAnchorNav(e, 'contact-page')}
              className={`text-xs font-bold uppercase tracking-wider transition-colors ${currentView === 'contact-page' ? 'text-gold' : 'text-charcoal hover:text-gold'}`}
            >
              Contact
            </a>
          </nav>

          {/* Desktop CTAs */}
          <div className="hidden lg:flex items-center space-x-3">
            <button
              onClick={onDownloadClick}
              className="text-navy hover:text-gold border border-navy/20 hover:border-gold px-4 py-2.5 rounded-lg font-semibold text-xs transition-all flex items-center gap-1.5"
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 0 0 3 3h10a3 3 0 0 0 3 -3v-1m-4 -4l-4 4m0 0l-4 -4m4 4V4" />
              </svg>
              Spec Sheet
            </button>
            <button
              onClick={onQuoteClick}
              className="bg-gold hover:bg-gold/90 text-white font-bold px-5 py-2.5 rounded-lg text-xs uppercase tracking-wider transition-all shadow-sm hover:shadow"
            >
              Request Quote
            </button>
          </div>

          {/* Mobile Menu Toggle */}
          <div className="lg:hidden flex items-center">
            <button
              onClick={() => setIsOpen(!isOpen)}
              className="text-navy hover:text-gold focus:outline-none p-2"
              aria-label="Toggle Menu"
            >
              <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                {isOpen ? (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                ) : (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                )}
              </svg>
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {isOpen && (
        <div className="lg:hidden bg-white border-t border-gray-100 px-4 pt-4 pb-6 space-y-2 shadow-2xl max-h-[85vh] overflow-y-auto">
          <a href={VIEW_TO_PATH['home']} onClick={(e) => handleAnchorNav(e, 'home')} className="block w-full text-left px-3 py-2 text-sm font-bold text-navy hover:bg-softgray rounded-lg">Home</a>
          <a href={VIEW_TO_PATH['about']} onClick={(e) => handleAnchorNav(e, 'about')} className="block w-full text-left px-3 py-2 text-sm font-bold text-navy hover:bg-softgray rounded-lg">About Us</a>

          <div className="px-3 py-2 bg-softgray/60 rounded-lg">
            <p className="text-[10px] font-bold text-gold uppercase tracking-widest mb-2">Product Formats</p>
            <div className="grid grid-cols-1 gap-1 pl-2 border-l-2 border-gold/40">
              {productLinks.map((p) => (
                <a
                  key={p.view}
                  href={VIEW_TO_PATH[p.view]}
                  onClick={(e) => handleAnchorNav(e, p.view)}
                  className="block w-full text-left py-1.5 text-xs font-semibold text-charcoal hover:text-gold"
                >
                  {p.name}
                </a>
              ))}
            </div>
          </div>

          <a href={VIEW_TO_PATH['manufacturing']} onClick={(e) => handleAnchorNav(e, 'manufacturing')} className="block w-full text-left px-3 py-2 text-sm font-bold text-navy hover:bg-softgray rounded-lg">Production Process</a>
          <a href={VIEW_TO_PATH['export']} onClick={(e) => handleAnchorNav(e, 'export')} className="block w-full text-left px-3 py-2 text-sm font-bold text-navy hover:bg-softgray rounded-lg">Export Markets</a>
          <a href={VIEW_TO_PATH['portfolio']} onClick={(e) => handleAnchorNav(e, 'portfolio')} className="block w-full text-left px-3 py-2 text-sm font-bold text-navy hover:bg-softgray rounded-lg">Portfolio</a>
          <a href={VIEW_TO_PATH['pricing']} onClick={(e) => handleAnchorNav(e, 'pricing')} className="block w-full text-left px-3 py-2 text-sm font-bold text-navy hover:bg-softgray rounded-lg">Quotation Guide</a>
          <a href={VIEW_TO_PATH['fabric-calculator']} onClick={(e) => handleAnchorNav(e, 'fabric-calculator')} className="block w-full text-left px-3 py-2 text-sm font-bold text-navy hover:bg-softgray rounded-lg">Fabric Calculator</a>
          <a href={VIEW_TO_PATH['blog']} onClick={(e) => handleAnchorNav(e, 'blog')} className="block w-full text-left px-3 py-2 text-sm font-bold text-navy hover:bg-softgray rounded-lg">Blog &amp; Resources</a>
          <a href={VIEW_TO_PATH['contact-page']} onClick={(e) => handleAnchorNav(e, 'contact-page')} className="block w-full text-left px-3 py-2 text-sm font-bold text-navy hover:bg-softgray rounded-lg">Contact</a>

          <div className="pt-4 space-y-2 border-t border-gray-100">
            <button
              onClick={() => { setIsOpen(false); onQuoteClick(); }}
              className="block w-full text-center bg-gold text-white font-bold py-3 rounded-lg text-xs uppercase tracking-wider shadow-md"
            >
              Request Custom Quote
            </button>
            <button
              onClick={() => { setIsOpen(false); onDownloadClick(); }}
              className="block w-full text-center border border-navy text-navy font-bold py-2.5 rounded-lg text-xs uppercase tracking-wider"
            >
              Download Spec Sheet
            </button>
          </div>
        </div>
      )}
    </header>
  );
};

export default Header;
