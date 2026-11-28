import React, { useState, useEffect, Suspense, lazy } from 'react';
import Header from './components/Header.tsx';
import Hero from './components/Hero.tsx';
import TrustBar from './components/TrustBar.tsx';
import ValueProps from './components/ValueProps.tsx';
import FeaturedProducts from './components/FeaturedProducts.tsx';
import ProcessTimeline from './components/ProcessTimeline.tsx';
import QualityCertifications from './components/QualityCertifications.tsx';
import Testimonials from './components/Testimonials.tsx';
import ExportMarkets from './components/ExportMarkets.tsx';
import Gallery from './components/Gallery.tsx';
import Contact from './components/Contact.tsx';
import Footer from './components/Footer.tsx';
import LeadCaptureModal from './components/LeadCaptureModal.tsx';
import WhatsAppFloatingCTA from './components/WhatsAppFloatingCTA.tsx';
import type { BlogPostData } from './components/BlogPost.tsx';

// Content-only routes are split into their own chunks so the homepage entry bundle stays lean.
const LegalPage = lazy(() => import('./components/LegalPage.tsx'));
const BlogHub = lazy(() => import('./components/BlogHub.tsx'));
const BlogPost = lazy(() => import('./components/BlogPost.tsx'));
const FabricConsumptionCalculatorPage = lazy(
  () => import('./components/FabricConsumptionCalculatorPage.tsx')
);

import ProductsOverview from './components/ProductsOverview.tsx';
import ProductWallpaperCatalog from './components/ProductWallpaperCatalog.tsx';
import ProductUpholstery from './components/ProductUpholstery.tsx';
import ProductCurtain from './components/ProductCurtain.tsx';
import ProductWaterfall from './components/ProductWaterfall.tsx';
import ProductHanger from './components/ProductHanger.tsx';
import ProductRingSwatch from './components/ProductRingSwatch.tsx';
import ProductSampleCards from './components/ProductSampleCards.tsx';

import ManufacturingProcessPage from './components/ManufacturingProcessPage.tsx';
import PortfolioPage from './components/PortfolioPage.tsx';
import PricingPage from './components/PricingPage.tsx';
import AboutPage from './components/AboutPage.tsx';
import ExportMarketsPage from './components/ExportMarketsPage.tsx';
// Admin UI is code-split so it is not part of the public entry bundle. It contains no credentials
// or data; every admin API endpoint independently enforces server-side authentication.
const AdminDashboard = lazy(() => import('./components/AdminDashboard.tsx'));
const AdminLogin = lazy(() => import('./components/AdminLogin.tsx'));
import { applyClientSeoMetadata, APPROVED_BUSINESS_POSITIONING } from './utils/seoMetadata.ts';

export type ViewState =
  | 'home'
  | 'products-overview'
  | 'product-wallpaper'
  | 'product-upholstery'
  | 'product-curtain'
  | 'product-waterfall'
  | 'product-hanger'
  | 'product-ring-swatch'
  | 'product-sample-cards'
  | 'manufacturing'
  | 'portfolio'
  | 'pricing'
  | 'about'
  | 'export'
  | 'blog'
  | 'blog-post'
  | 'contact-page'
  | 'privacy'
  | 'terms'
  | 'fabric-calculator'
  | 'admin'
  | 'admin-login'
  | 'not-found';

export const VIEW_TO_PATH: Record<ViewState, string> = {
  home: '/',
  'products-overview': '/products',
  'product-wallpaper': '/products/wallpaper-catalogs',
  'product-upholstery': '/products/upholstery-swatch-books',
  'product-curtain': '/products/curtain-fabric-books',
  'product-waterfall': '/products/waterfall-cards',
  'product-hanger': '/products/fabric-hangers',
  'product-ring-swatch': '/products/ring-swatch-sets',
  'product-sample-cards': '/products/sample-cards',
  manufacturing: '/manufacturing-process',
  portfolio: '/portfolio',
  pricing: '/pricing',
  about: '/about',
  export: '/export-markets',
  blog: '/blog',
  'blog-post': '/blog',
  'contact-page': '/contact',
  privacy: '/privacy',
  terms: '/terms',
  'fabric-calculator': '/tools/fabric-consumption-calculator',
  admin: '/admin',
  'admin-login': '/admin/login',
  'not-found': '/404',
};

export const LEGACY_PATH_REDIRECTS: Record<string, { view: ViewState; canonicalPath: string }> = {
  '/gallery': { view: 'portfolio', canonicalPath: '/portfolio' },
  '/products/wallpaper-catalog-manufacturing': {
    view: 'product-wallpaper',
    canonicalPath: '/products/wallpaper-catalogs',
  },
  '/products/curtain-fabric-albums': {
    view: 'product-curtain',
    canonicalPath: '/products/curtain-fabric-books',
  },
  '/products/waterfall-swatch-cards': {
    view: 'product-waterfall',
    canonicalPath: '/products/waterfall-cards',
  },
  '/products/fabric-hanger-swatches': {
    view: 'product-hanger',
    canonicalPath: '/products/fabric-hangers',
  },
};

export function handleSpaLinkClick(
  e: React.MouseEvent<HTMLAnchorElement>,
  view: ViewState,
  onNavigate: (view: ViewState) => void
): void {
  if (
    e.defaultPrevented ||
    e.metaKey ||
    e.ctrlKey ||
    e.shiftKey ||
    e.altKey ||
    e.button !== 0
  ) {
    return;
  }
  e.preventDefault();
  onNavigate(view);
}

const PATH_TO_VIEW: Record<string, ViewState> = {
  '/': 'home',
  '/products': 'products-overview',
  '/products/wallpaper-catalogs': 'product-wallpaper',
  '/products/wallpaper-catalog-manufacturing': 'product-wallpaper',
  '/products/upholstery-swatch-books': 'product-upholstery',
  '/products/curtain-fabric-books': 'product-curtain',
  '/products/curtain-fabric-albums': 'product-curtain',
  '/products/waterfall-cards': 'product-waterfall',
  '/products/waterfall-swatch-cards': 'product-waterfall',
  '/products/fabric-hangers': 'product-hanger',
  '/products/fabric-hanger-swatches': 'product-hanger',
  '/products/ring-swatch-sets': 'product-ring-swatch',
  '/products/sample-cards': 'product-sample-cards',
  '/manufacturing-process': 'manufacturing',
  '/portfolio': 'portfolio',
  '/gallery': 'portfolio',
  '/pricing': 'pricing',
  '/about': 'about',
  '/export-markets': 'export',
  '/blog': 'blog',
  '/contact': 'contact-page',
  '/privacy': 'privacy',
  '/terms': 'terms',
  '/tools/fabric-consumption-calculator': 'fabric-calculator',
  '/admin': 'admin',
  '/admin/login': 'admin-login',
};

function getInitialViewFromLocation(): ViewState {
  if (typeof window === 'undefined') return 'home';
  const cleanPath = window.location.pathname.replace(/\/+$/, '') || '/';
  return PATH_TO_VIEW[cleanPath] || 'not-found';
}

const App: React.FC = () => {
  const [currentView, setCurrentView] = useState<ViewState>(getInitialViewFromLocation);
  const [selectedPost, setSelectedPost] = useState<BlogPostData | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalInitialType, setModalInitialType] = useState<'quote' | 'sample' | 'download'>('quote');

  // Admin identity is NEVER derived from browser storage or React state alone.
  // The UI asks the server (HttpOnly session cookie) whether a valid session exists; all admin
  // data endpoints independently enforce authentication server-side.
  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState<boolean>(false);
  const [adminSessionChecked, setAdminSessionChecked] = useState<boolean>(false);

  useEffect(() => {
    if (currentView !== 'admin' && currentView !== 'admin-login') return;
    let cancelled = false;
    setAdminSessionChecked(false);
    fetch('/api/admin/session', { credentials: 'same-origin', cache: 'no-store' })
      .then((res) => {
        if (!cancelled) setIsAdminAuthenticated(res.ok);
      })
      .catch(() => {
        if (!cancelled) setIsAdminAuthenticated(false);
      })
      .finally(() => {
        if (!cancelled) setAdminSessionChecked(true);
      });
    return () => {
      cancelled = true;
    };
  }, [currentView]);

  const handleAdminLogout = () => {
    fetch('/api/admin/logout', { method: 'POST', credentials: 'same-origin' }).catch(() => undefined);
    setIsAdminAuthenticated(false);
    navigateToView('home');
  };

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [currentView, selectedPost]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const cleanPath = window.location.pathname.replace(/\/+$/, '') || '/';
    const legacyTarget = LEGACY_PATH_REDIRECTS[cleanPath];
    if (legacyTarget) {
      window.history.replaceState({ view: legacyTarget.view }, '', legacyTarget.canonicalPath);
    }
    const seoPath =
      currentView === 'not-found'
        ? '/404'
        : VIEW_TO_PATH[currentView] || window.location.pathname;
    applyClientSeoMetadata(seoPath);
  }, [currentView, selectedPost]);

  useEffect(() => {
    const handlePopState = () => {
      const cleanPath = window.location.pathname.replace(/\/+$/, '') || '/';
      const mapped = PATH_TO_VIEW[cleanPath];
      if (mapped) {
        setCurrentView(mapped);
      } else {
        setCurrentView('not-found');
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigateToView = (view: ViewState) => {
    setCurrentView(view);
    if (typeof window !== 'undefined' && view !== 'not-found') {
      const targetPath = VIEW_TO_PATH[view] || '/';
      if (window.location.pathname !== targetPath) {
        window.history.pushState({ view }, '', targetPath);
      }
    }
  };

  const openModal = (type: 'quote' | 'sample' | 'download') => {
    setModalInitialType(type);
    setIsModalOpen(true);
  };

  const handleSelectBlogPost = (post: BlogPostData) => {
    setSelectedPost(post);
    navigateToView('blog-post');
  };

  const renderContent = () => {
    switch (currentView) {
      case 'products-overview':
        return (
          <ProductsOverview
            onNavigate={navigateToView}
            onQuoteClick={() => openModal('quote')}
            onSamplePackClick={() => openModal('sample')}
          />
        );
      case 'product-wallpaper':
        return (
          <ProductWallpaperCatalog
            onNavigate={navigateToView}
            onQuoteClick={() => openModal('quote')}
          />
        );
      case 'product-upholstery':
        return <ProductUpholstery onNavigate={navigateToView} onQuoteClick={() => openModal('quote')} />;
      case 'product-curtain':
        return <ProductCurtain onNavigate={navigateToView} onQuoteClick={() => openModal('quote')} />;
      case 'product-waterfall':
        return <ProductWaterfall onNavigate={navigateToView} onQuoteClick={() => openModal('quote')} />;
      case 'product-hanger':
        return <ProductHanger onNavigate={navigateToView} onQuoteClick={() => openModal('quote')} />;
      case 'product-ring-swatch':
        return <ProductRingSwatch onNavigate={navigateToView} onQuoteClick={() => openModal('quote')} />;
      case 'product-sample-cards':
        return <ProductSampleCards onNavigate={navigateToView} onQuoteClick={() => openModal('quote')} />;
      case 'manufacturing':
        return <ManufacturingProcessPage onQuoteClick={() => openModal('quote')} />;
      case 'portfolio':
        return <PortfolioPage onQuoteClick={() => openModal('quote')} />;
      case 'pricing':
        return (
          <PricingPage
            onQuoteClick={() => openModal('quote')}
            onDownloadSpec={() => openModal('download')}
          />
        );
      case 'about':
        return <AboutPage onQuoteClick={() => openModal('quote')} />;
      case 'export':
        return <ExportMarketsPage onQuoteClick={() => openModal('quote')} />;
      case 'admin':
        if (!adminSessionChecked) {
          return <div className="min-h-screen flex items-center justify-center text-gray-500 text-sm">Verifying session…</div>;
        }
        if (!isAdminAuthenticated) {
          return (
            <Suspense fallback={null}>
              <AdminLogin
                onLogin={() => {
                  setIsAdminAuthenticated(true);
                  setAdminSessionChecked(true);
                  navigateToView('admin');
                }}
                onNavigate={navigateToView}
              />
            </Suspense>
          );
        }
        return (
          <Suspense fallback={null}>
            <AdminDashboard onNavigate={navigateToView} onLogout={handleAdminLogout} />
          </Suspense>
        );
      case 'admin-login':
        return (
          <Suspense fallback={null}>
            <AdminLogin
              onLogin={() => {
                setIsAdminAuthenticated(true);
                setAdminSessionChecked(true);
                navigateToView('admin');
              }}
              onNavigate={navigateToView}
            />
          </Suspense>
        );
      case 'blog':
        return <BlogHub onSelectPost={handleSelectBlogPost} onQuoteClick={() => openModal('quote')} />;
      case 'blog-post':
        return selectedPost ? (
          <BlogPost
            post={selectedPost}
            onBack={() => navigateToView('blog')}
            onQuoteClick={() => openModal('quote')}
            onSelectRelated={handleSelectBlogPost}
          />
        ) : (
          <BlogHub onSelectPost={handleSelectBlogPost} onQuoteClick={() => openModal('quote')} />
        );
      case 'privacy':
        return <LegalPage type="privacy" onBack={() => navigateToView('home')} />;
      case 'terms':
        return <LegalPage type="terms" onBack={() => navigateToView('home')} />;
      case 'fabric-calculator':
        return (
          <FabricConsumptionCalculatorPage
            onNavigate={navigateToView}
            onQuoteClick={() => openModal('quote')}
          />
        );
      case 'contact-page':
        return (
          <div className="pt-24 min-h-screen bg-softgray">
            <Contact />
          </div>
        );
      case 'not-found':
        return (
          <div className="pt-32 pb-24 min-h-[70vh] bg-softgray flex items-center justify-center px-4">
            <div className="max-w-xl w-full bg-white rounded-2xl shadow-lg border border-gray-200 p-8 md:p-12 text-center">
              <span className="inline-block bg-navy text-gold-light font-bold text-xs uppercase tracking-widest px-3 py-1 rounded-full mb-4">
                HTTP 404 • Page Not Found
              </span>
              <h1 className="text-3xl md:text-4xl font-extrabold text-navy mb-4">
                The Requested Page Could Not Be Found
              </h1>
              <p className="text-charcoal/80 text-sm md:text-base leading-relaxed mb-8">
                The URL you visited does not match an active page on SamplingHub. Explore our custom OEM fabric sampling formats or contact our coordination team for a project quotation.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <a
                  href="/"
                  onClick={(e) => handleSpaLinkClick(e, 'home', navigateToView)}
                  className="bg-navy text-white px-6 py-3 rounded-lg font-bold text-sm hover:bg-navy/90 transition-all"
                >
                  Return to Homepage
                </a>
                <a
                  href="/products"
                  onClick={(e) => handleSpaLinkClick(e, 'products-overview', navigateToView)}
                  className="bg-gold text-white px-6 py-3 rounded-lg font-bold text-sm hover:bg-gold/90 transition-all"
                >
                  Browse Product Formats
                </a>
              </div>
            </div>
          </div>
        );
      case 'home':
      default:
        return (
          <>
            <Hero
              onQuoteClick={() => openModal('quote')}
              onSampleClick={() => openModal('sample')}
              onDownloadClick={() => openModal('download')}
            />
            <TrustBar />
            <div id="about-section">
              <ValueProps onLearnMore={() => navigateToView('about')} />
            </div>
            <div id="products-section">
              <FeaturedProducts
                onSelectProduct={navigateToView}
                onViewAll={() => navigateToView('products-overview')}
                onQuoteClick={() => openModal('quote')}
              />
            </div>
            <div id="process-section">
              <ProcessTimeline onFullView={() => navigateToView('manufacturing')} />
            </div>
            <QualityCertifications />
            <div id="export-section">
              <ExportMarkets onExplore={() => navigateToView('export')} />
            </div>
            <div id="gallery-section">
              <Gallery onFullPortfolio={() => navigateToView('portfolio')} />
            </div>
            <Testimonials />
            <div id="contact" className="bg-softgray py-24 border-t border-gray-200">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="grid lg:grid-cols-2 gap-16 items-start">
                  <div>
                    <span className="text-gold font-bold text-xs uppercase tracking-widest mb-4 block">
                      OEM Fabric Sampling Solutions • Established 2011
                    </span>
                    <h2 className="text-4xl font-extrabold text-navy mb-6 leading-tight">
                      Discuss Your Custom Fabric Sampling Project
                    </h2>
                    <p className="text-gray-600 text-lg mb-8 leading-relaxed">
                      {APPROVED_BUSINESS_POSITIONING}
                    </p>
                    <div className="space-y-6 bg-white p-8 rounded-2xl shadow-sm border border-gray-100">
                      <div className="flex items-start space-x-4">
                        <div className="bg-gold/10 p-3 rounded-lg text-gold">
                          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 0 1 -2.827 0l-4.244 -4.243a8 8 0 1 1 11.314 0z" />
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                          </svg>
                        </div>
                        <div>
                          <h3 className="font-bold text-navy text-sm uppercase tracking-wider">
                            Thane-Bhiwandi Coordination Office
                          </h3>
                          <p className="text-gray-500 text-sm mt-1">
                            402, 4th Floor, Swojas House, Near Rambaug Lane No. 4, Kalyan Road, Bhiwandi - 421302, Dist. Thane, MH, India
                          </p>
                        </div>
                      </div>
                      <div className="flex items-start space-x-4">
                        <div className="bg-teal/10 p-3 rounded-lg text-teal">
                          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 8l7.89 5.26a2 2 0 0 0 2.22 0L21 8M5 19h14a2 2 0 0 0 2 -2V7a2 2 0 0 0 -2 -2H5a2 2 0 0 0 -2 2v10a2 2 0 0 0 2 2z" />
                          </svg>
                        </div>
                        <div>
                          <h3 className="font-bold text-navy text-sm uppercase tracking-wider">
                            Direct B2B Inquiry Desk
                          </h3>
                          <p className="text-gray-500 text-sm mt-1">
                            digitex.studio@gmail.com | +91 9004962871
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                  <Contact isCompact />
                </div>
              </div>
            </div>
          </>
        );
    }
  };

  const isAdminRoute = currentView === 'admin' || currentView === 'admin-login';

  return (
    <div className="min-h-screen flex flex-col selection:bg-gold selection:text-white">
      {!isAdminRoute && (
        <Header
          onNavigate={navigateToView}
          currentView={currentView}
          onQuoteClick={() => openModal('quote')}
          onDownloadClick={() => openModal('download')}
        />
      )}
      <main className="flex-grow min-h-screen">
        <Suspense fallback={<div className="min-h-screen" aria-hidden="true" />}>{renderContent()}</Suspense>
      </main>
      {!isAdminRoute && (
        <Footer onNavigate={navigateToView} onDownloadClick={() => openModal('download')} />
      )}
      {!isAdminRoute && <WhatsAppFloatingCTA />}
      <LeadCaptureModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        initialType={modalInitialType}
      />
    </div>
  );
};

export default App;
