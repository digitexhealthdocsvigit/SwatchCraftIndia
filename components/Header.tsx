import React, { useState, useEffect } from 'react';
import { ViewState } from '../App.tsx';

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

  return (
    <header className={`fixed w-full z-50 transition-all duration-300 ${scrolled ? 'bg-white/95 backdrop-blur-md shadow-md py-3' : 'bg-white py-5 shadow-sm'}`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center">
          {/* Logo */}
          <div className="flex items-center">
            <button onClick={() => handleNav('home')} className="flex flex-col text-left focus:outline-none group">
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
            </button>
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center space-x-7">
            <button
              onClick={() => handleNav('home')}
              className={`text-xs font-bold uppercase tracking-wider transition-colors ${currentView === 'home' ? 'text-gold' : 'text-charcoal hover:text-gold'}`}
            >
              Home
            </button>

            <button
              onClick={() => handleNav('about')}
              className={`text-xs font-bold uppercase tracking-wider transition-colors ${currentView === 'about' ? 'text-gold' : 'text-charcoal hover:text-gold'}`}
            >
              About Us
            </button>

            {/* Products Dropdown */}
            <div
              className="relative"
              onMouseEnter={() => setIsDropdownOpen(true)}
              onMouseLeave={() => setIsDropdownOpen(false)}
            >
              <button
                onClick={() => handleNav('products-overview')}
                className={`flex items-center text-xs font-bold uppercase tracking-wider transition-colors py-2 ${currentView.startsWith('product') ? 'text-gold' : 'text-charcoal hover:text-gold'}`}
              >
                Products
                <svg className="ml-1 w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
                </svg>
              </button>

              {isDropdownOpen && (
                <div className="absolute left-0 w-64 bg-white border border-gray-100 shadow-xl rounded-xl py-2 z-50">
                  {productLinks.map((p) => (
                    <button
                      key={p.view}
                      onClick={() => handleNav(p.view)}
                      className={`block w-full text-left px-5 py-2.5 text-xs font-semibold transition-colors ${currentView === p.view ? 'bg-softgray text-gold font-bold' : 'text-charcoal hover:bg-softgray hover:text-navy'}`}
                    >
                      {p.name}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <button
              onClick={() => handleNav('manufacturing')}
              className={`text-xs font-bold uppercase tracking-wider transition-colors ${currentView === 'manufacturing' ? 'text-gold' : 'text-charcoal hover:text-gold'}`}
            >
              Process
            </button>
            <button
              onClick={() => handleNav('export')}
              className={`text-xs font-bold uppercase tracking-wider transition-colors ${currentView === 'export' ? 'text-gold' : 'text-charcoal hover:text-gold'}`}
            >
              Export Markets
            </button>
            <button
              onClick={() => handleNav('portfolio')}
              className={`text-xs font-bold uppercase tracking-wider transition-colors ${currentView === 'portfolio' ? 'text-gold' : 'text-charcoal hover:text-gold'}`}
            >
              Portfolio
            </button>
            <button
              onClick={() => handleNav('blog')}
              className={`text-xs font-bold uppercase tracking-wider transition-colors ${currentView === 'blog' || currentView === 'blog-post' ? 'text-gold' : 'text-charcoal hover:text-gold'}`}
            >
              Blog
            </button>
            <button
              onClick={() => handleNav('contact-page')}
              className={`text-xs font-bold uppercase tracking-wider transition-colors ${currentView === 'contact-page' ? 'text-gold' : 'text-charcoal hover:text-gold'}`}
            >
              Contact
            </button>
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
          <button onClick={() => handleNav('home')} className="block w-full text-left px-3 py-2 text-sm font-bold text-navy hover:bg-softgray rounded-lg">Home</button>
          <button onClick={() => handleNav('about')} className="block w-full text-left px-3 py-2 text-sm font-bold text-navy hover:bg-softgray rounded-lg">About Us</button>

          <div className="px-3 py-2 bg-softgray/60 rounded-lg">
            <p className="text-[10px] font-bold text-gold uppercase tracking-widest mb-2">Product Formats</p>
            <div className="grid grid-cols-1 gap-1 pl-2 border-l-2 border-gold/40">
              {productLinks.map((p) => (
                <button
                  key={p.view}
                  onClick={() => handleNav(p.view)}
                  className="block w-full text-left py-1.5 text-xs font-semibold text-charcoal hover:text-gold"
                >
                  {p.name}
                </button>
              ))}
            </div>
          </div>

          <button onClick={() => handleNav('manufacturing')} className="block w-full text-left px-3 py-2 text-sm font-bold text-navy hover:bg-softgray rounded-lg">Production Process</button>
          <button onClick={() => handleNav('export')} className="block w-full text-left px-3 py-2 text-sm font-bold text-navy hover:bg-softgray rounded-lg">Export Markets</button>
          <button onClick={() => handleNav('portfolio')} className="block w-full text-left px-3 py-2 text-sm font-bold text-navy hover:bg-softgray rounded-lg">Portfolio</button>
          <button onClick={() => handleNav('pricing')} className="block w-full text-left px-3 py-2 text-sm font-bold text-navy hover:bg-softgray rounded-lg">Quotation Guide</button>
          <button onClick={() => handleNav('blog')} className="block w-full text-left px-3 py-2 text-sm font-bold text-navy hover:bg-softgray rounded-lg">Blog & Resources</button>
          <button onClick={() => handleNav('contact-page')} className="block w-full text-left px-3 py-2 text-sm font-bold text-navy hover:bg-softgray rounded-lg">Contact</button>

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
