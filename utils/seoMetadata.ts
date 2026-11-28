export interface RouteSeoConfig {
  path: string;
  title: string;
  description: string;
  canonical: string | null;
  robots: 'index, follow' | 'noindex, nofollow';
  ogType: 'website' | 'product' | 'article';
  ogImage: string;
  schemaType: 'home' | 'collection' | 'product' | 'page' | 'blog' | 'contact' | 'legal' | 'tool' | 'none';
  breadcrumbName?: string;
  productMeta?: {
    name: string;
    sku: string;
    category: string;
  };
}

export const PREFERRED_ORIGIN = 'https://www.samplinghub.world';
export const DEFAULT_OG_IMAGE = `${PREFERRED_ORIGIN}/images/wallpaper-catalog-book.jpg`;

export const APPROVED_BUSINESS_POSITIONING =
  'SamplingHub (Digitex Studio) is an India-based OEM fabric sampling solutions provider specialising in customised fabric sample books, swatch cards, waterfall hangers, sample headers and textile presentation systems. We manage the complete customer order through specialised manufacturing partners, with centralised product development, production coordination, quality inspection and finished-product supply. Established in 2011.';

export const ROUTE_SEO_CONFIG: Record<string, RouteSeoConfig> = {
  '/': {
    path: '/',
    title: 'SamplingHub | OEM Fabric Sample Books, Swatch Cards & Textile Presentation Systems',
    description:
      'SamplingHub (Digitex Studio) is an India-based OEM fabric sampling solutions provider specialising in customised fabric sample books, swatch cards, waterfall hangers, sample headers and textile presentation systems. Established in 2011.',
    canonical: `${PREFERRED_ORIGIN}/`,
    robots: 'index, follow',
    ogType: 'website',
    ogImage: `${PREFERRED_ORIGIN}/images/wallpaper-catalog-book.jpg`,
    schemaType: 'home',
    breadcrumbName: 'Home',
  },
  '/products': {
    path: '/products',
    title: 'OEM Fabric Sampling Formats & Textile Presentation Systems | SamplingHub',
    description:
      'Explore customised B2B textile and wallcovering presentation formats including upholstery swatch books, wallpaper catalogs, waterfall hangers, curtain albums, ring swatch sets, and sample cards.',
    canonical: `${PREFERRED_ORIGIN}/products`,
    robots: 'index, follow',
    ogType: 'website',
    ogImage: `${PREFERRED_ORIGIN}/images/upholstery-swatch-book.jpg`,
    schemaType: 'collection',
    breadcrumbName: 'Products',
  },
  '/products/wallpaper-catalogs': {
    path: '/products/wallpaper-catalogs',
    title: 'Custom Wallpaper Sample Books & Wallcovering Catalogs | SamplingHub',
    description:
      'Custom OEM wallpaper sample books and wallcovering presentation catalogs with tailored board weight, protective lamination, and custom cover branding coordinated to your specification.',
    canonical: `${PREFERRED_ORIGIN}/products/wallpaper-catalogs`,
    robots: 'index, follow',
    ogType: 'product',
    ogImage: `${PREFERRED_ORIGIN}/images/wallpaper-catalog-book.jpg`,
    schemaType: 'product',
    breadcrumbName: 'Wallpaper Sample Books',
    productMeta: {
      name: 'Custom Wallpaper Sample Books & Wallcovering Catalogs',
      sku: 'SH-WCB-001',
      category: 'Wallcovering Sample Catalogs',
    },
  },
  '/products/upholstery-swatch-books': {
    path: '/products/upholstery-swatch-books',
    title: 'Custom Upholstery Fabric Swatch Books | OEM B2B Sampling | SamplingHub',
    description:
      'Custom hardbound upholstery fabric swatch books designed for heavy-GSM furniture textiles, featuring tailored spine structures, precision pinked or sealed edges, and custom cover finishes.',
    canonical: `${PREFERRED_ORIGIN}/products/upholstery-swatch-books`,
    robots: 'index, follow',
    ogType: 'product',
    ogImage: `${PREFERRED_ORIGIN}/images/upholstery-swatch-book.jpg`,
    schemaType: 'product',
    breadcrumbName: 'Upholstery Swatch Books',
    productMeta: {
      name: 'Custom Hardbound Upholstery Fabric Swatch Books',
      sku: 'SH-USB-002',
      category: 'Upholstery Swatch Books',
    },
  },
  '/products/curtain-fabric-books': {
    path: '/products/curtain-fabric-books',
    title: 'Curtain & Drapery Fabric Sample Albums | Custom OEM Sampling | SamplingHub',
    description:
      'Large-format curtain, drapery, and sheer fabric sample books designed to showcase true textile drape, light filtration, and full pattern repeats for interior showrooms and fabric editors.',
    canonical: `${PREFERRED_ORIGIN}/products/curtain-fabric-books`,
    robots: 'index, follow',
    ogType: 'product',
    ogImage: `${PREFERRED_ORIGIN}/images/curtain-fabric-album.jpg`,
    schemaType: 'product',
    breadcrumbName: 'Curtain & Drapery Sample Books',
    productMeta: {
      name: 'Custom Curtain & Drapery Fabric Sample Albums',
      sku: 'SH-CFB-003',
      category: 'Drapery Sample Albums',
    },
  },
  '/products/waterfall-cards': {
    path: '/products/waterfall-cards',
    title: 'Waterfall Fabric Swatch Hangers & Stepped Sample Cards | SamplingHub',
    description:
      'Custom stepped cascade waterfall swatch cards and bi-fold or tri-fold textile presentation folders that display complete colourways and fabric families at a glance.',
    canonical: `${PREFERRED_ORIGIN}/products/waterfall-cards`,
    robots: 'index, follow',
    ogType: 'product',
    ogImage: `${PREFERRED_ORIGIN}/images/waterfall-hanger.jpg`,
    schemaType: 'product',
    breadcrumbName: 'Waterfall Swatch Hangers',
    productMeta: {
      name: 'Custom Waterfall Fabric Swatch Cards & Hangers',
      sku: 'SH-WFC-004',
      category: 'Waterfall Swatch Cards',
    },
  },
  '/products/fabric-hangers': {
    path: '/products/fabric-hangers',
    title: 'Custom Fabric Hanger Headers & Showroom Sample Hangers | SamplingHub',
    description:
      'Custom fabric hanger headers with tailored board construction, branded header cards, and hardware options for full-length showroom and trade exhibition displays.',
    canonical: `${PREFERRED_ORIGIN}/products/fabric-hangers`,
    robots: 'index, follow',
    ogType: 'product',
    ogImage: `${PREFERRED_ORIGIN}/images/waterfall-hanger-2.jpg`,
    schemaType: 'product',
    breadcrumbName: 'Fabric Hanger Headers',
    productMeta: {
      name: 'Custom Fabric Hanger Swatch Headers',
      sku: 'SH-FHH-005',
      category: 'Showroom Sample Hangers',
    },
  },
  '/products/ring-swatch-sets': {
    path: '/products/ring-swatch-sets',
    title: 'Custom Ring Swatch Sets & Portable Fabric Feeler Rings | SamplingHub',
    description:
      'Portable metal-ring fabric swatch sets with reinforced eyelet grommets, custom-printed header tags, and precision-cut swatches for field sales teams and showroom libraries.',
    canonical: `${PREFERRED_ORIGIN}/products/ring-swatch-sets`,
    robots: 'index, follow',
    ogType: 'product',
    ogImage: `${PREFERRED_ORIGIN}/images/ring-swatch-set.jpg`,
    schemaType: 'product',
    breadcrumbName: 'Ring Swatch Sets',
    productMeta: {
      name: 'Custom Portable Ring Fabric Swatch Sets',
      sku: 'SH-RSS-006',
      category: 'Portable Ring Swatch Sets',
    },
  },
  '/products/sample-cards': {
    path: '/products/sample-cards',
    title: 'Custom Fabric Sample Cards & Textile Storyboard Folders | SamplingHub',
    description:
      'Custom mounted fabric sample cards, shade cards, and storyboard presentation folders with tailored specification tables and brand graphics for trade shows and client mailers.',
    canonical: `${PREFERRED_ORIGIN}/products/sample-cards`,
    robots: 'index, follow',
    ogType: 'product',
    ogImage: `${PREFERRED_ORIGIN}/images/sample-cards-storyboard.jpg`,
    schemaType: 'product',
    breadcrumbName: 'Fabric Sample Cards',
    productMeta: {
      name: 'Custom Fabric Sample Cards & Storyboard Folders',
      sku: 'SH-FSC-007',
      category: 'Fabric Sample Cards',
    },
  },
  '/manufacturing-process': {
    path: '/manufacturing-process',
    title: 'OEM Production Coordination & Quality Inspection Process | SamplingHub',
    description:
      'Discover how SamplingHub manages custom B2B fabric sample orders from specification review and prototype development through partner production coordination, centralised quality inspection, and dispatch.',
    canonical: `${PREFERRED_ORIGIN}/manufacturing-process`,
    robots: 'index, follow',
    ogType: 'website',
    ogImage: `${PREFERRED_ORIGIN}/images/upholstery-swatch-book-2.jpg`,
    schemaType: 'page',
    breadcrumbName: 'Production Process',
  },
  '/portfolio': {
    path: '/portfolio',
    title: 'Product Format Showcase & Presentation Styles | SamplingHub',
    description:
      'Browse illustrative examples of SamplingHub OEM fabric sample book formats, waterfall hangers, wallpaper catalogs, drapery albums, ring sets, and textile storyboard cards.',
    canonical: `${PREFERRED_ORIGIN}/portfolio`,
    robots: 'index, follow',
    ogType: 'website',
    ogImage: `${PREFERRED_ORIGIN}/images/wallpaper-catalog-book.jpg`,
    schemaType: 'collection',
    breadcrumbName: 'Portfolio',
  },
  '/pricing': {
    path: '/pricing',
    title: 'Custom Quotation & Specification Guide | B2B Fabric Sampling | SamplingHub',
    description:
      'Understand the technical specification factors that determine custom B2B fabric sample book and swatch card quotations, including format architecture, materials, swatch count, branding, and order volume.',
    canonical: `${PREFERRED_ORIGIN}/pricing`,
    robots: 'index, follow',
    ogType: 'website',
    ogImage: `${PREFERRED_ORIGIN}/images/upholstery-swatch-book.jpg`,
    schemaType: 'page',
    breadcrumbName: 'Quotation Guide',
  },
  '/about': {
    path: '/about',
    title: 'About SamplingHub (Digitex Studio) | OEM Fabric Sampling Solutions Since 2011',
    description:
      'Established in 2011 in Thane-Bhiwandi, Maharashtra, SamplingHub (Digitex Studio) is an India-based OEM fabric sampling solutions provider managing custom textile presentation orders end to end.',
    canonical: `${PREFERRED_ORIGIN}/about`,
    robots: 'index, follow',
    ogType: 'website',
    ogImage: `${PREFERRED_ORIGIN}/images/wallpaper-catalog-book.jpg`,
    schemaType: 'page',
    breadcrumbName: 'About Us',
  },
  '/export-markets': {
    path: '/export-markets',
    title: 'International B2B Inquiries & Export Coordination | SamplingHub',
    description:
      'Custom OEM fabric sample books and textile presentation formats coordinated for domestic and international B2B textile mills, fabric editors, and furnishing distributors.',
    canonical: `${PREFERRED_ORIGIN}/export-markets`,
    robots: 'index, follow',
    ogType: 'website',
    ogImage: `${PREFERRED_ORIGIN}/images/upholstery-swatch-book.jpg`,
    schemaType: 'page',
    breadcrumbName: 'Export Coordination',
  },
  '/blog': {
    path: '/blog',
    title: 'Textile Sampling & Presentation Guides | SamplingHub B2B Resource Hub',
    description:
      'Technical guides and specification checklists on fabric sample book architecture, waterfall swatch cards, cover binding options, and B2B textile presentation planning.',
    canonical: `${PREFERRED_ORIGIN}/blog`,
    robots: 'index, follow',
    ogType: 'website',
    ogImage: `${PREFERRED_ORIGIN}/images/sample-cards-storyboard.jpg`,
    schemaType: 'blog',
    breadcrumbName: 'Resource Hub',
  },
  '/contact': {
    path: '/contact',
    title: 'Contact SamplingHub | Request a Custom B2B Fabric Sampling Quotation',
    description:
      'Contact SamplingHub (Digitex Studio) in Thane-Bhiwandi, Maharashtra to discuss custom fabric sample books, waterfall hangers, wallpaper catalogs, and project-specific B2B quotations.',
    canonical: `${PREFERRED_ORIGIN}/contact`,
    robots: 'index, follow',
    ogType: 'website',
    ogImage: `${PREFERRED_ORIGIN}/images/wallpaper-catalog-book.jpg`,
    schemaType: 'contact',
    breadcrumbName: 'Contact Us',
  },
  '/privacy': {
    path: '/privacy',
    title: 'Privacy Policy | SamplingHub (Digitex Studio)',
    description:
      'Privacy Policy explaining how SamplingHub (Digitex Studio) collects, uses, and safeguards B2B inquiry and quotation information.',
    canonical: `${PREFERRED_ORIGIN}/privacy`,
    robots: 'index, follow',
    ogType: 'website',
    ogImage: DEFAULT_OG_IMAGE,
    schemaType: 'legal',
    breadcrumbName: 'Privacy Policy',
  },
  '/terms': {
    path: '/terms',
    title: 'Terms of Service | SamplingHub (Digitex Studio)',
    description:
      'Terms of Service governing B2B quotation inquiries, custom specification reviews, prototype approvals, and order coordination with SamplingHub (Digitex Studio).',
    canonical: `${PREFERRED_ORIGIN}/terms`,
    robots: 'index, follow',
    ogType: 'website',
    ogImage: DEFAULT_OG_IMAGE,
    schemaType: 'legal',
    breadcrumbName: 'Terms of Service',
  },
  '/tools/fabric-consumption-calculator': {
    path: '/tools/fabric-consumption-calculator',
    title: 'Fabric Consumption Calculator for Sample Books & Swatch Cutting Layout | SamplingHub',
    description:
      'Free fabric consumption calculator and interactive 2D cutting layout planner for fabric sample books, swatch cards, upholstery swatch books, and curtain fabric sample collections.',
    canonical: `${PREFERRED_ORIGIN}/tools/fabric-consumption-calculator`,
    robots: 'index, follow',
    ogType: 'website',
    ogImage: `${PREFERRED_ORIGIN}/images/upholstery-swatch-book.jpg`,
    schemaType: 'tool',
    breadcrumbName: 'Fabric Consumption Calculator',
  },
  '/admin': {
    path: '/admin',
    title: 'Admin Dashboard | SamplingHub',
    description: 'Authorized SamplingHub administration portal.',
    canonical: null,
    robots: 'noindex, nofollow',
    ogType: 'website',
    ogImage: DEFAULT_OG_IMAGE,
    schemaType: 'none',
  },
  '/admin/login': {
    path: '/admin/login',
    title: 'Admin Sign In | SamplingHub',
    description: 'Authorized SamplingHub administration login.',
    canonical: null,
    robots: 'noindex, nofollow',
    ogType: 'website',
    ogImage: DEFAULT_OG_IMAGE,
    schemaType: 'none',
  },
};

export const NOT_FOUND_SEO_CONFIG: RouteSeoConfig = {
  path: '/404',
  title: 'Page Not Found (404) | SamplingHub',
  description:
    'The requested page could not be found on SamplingHub. Explore our custom fabric sample books, waterfall swatch cards, or contact our team for a project quotation.',
  canonical: null,
  robots: 'noindex, nofollow',
  ogType: 'website',
  ogImage: DEFAULT_OG_IMAGE,
  schemaType: 'none',
};

export const SITEMAP_PUBLIC_PATHS: string[] = [
  '/',
  '/products',
  '/products/wallpaper-catalogs',
  '/products/upholstery-swatch-books',
  '/products/curtain-fabric-books',
  '/products/waterfall-cards',
  '/products/fabric-hangers',
  '/products/ring-swatch-sets',
  '/products/sample-cards',
  '/manufacturing-process',
  '/portfolio',
  '/pricing',
  '/about',
  '/export-markets',
  '/blog',
  '/contact',
  '/privacy',
  '/terms',
  '/tools/fabric-consumption-calculator',
];

export function normalizeRoutePath(pathname: string): string {
  const clean = pathname.split('?')[0].split('#')[0].replace(/\/+$/, '') || '/';
  return clean;
}

export const LEGACY_SEO_REDIRECT_MAP: Record<string, string> = {
  '/gallery': '/portfolio',
  '/products/wallpaper-catalog-manufacturing': '/products/wallpaper-catalogs',
  '/products/curtain-fabric-albums': '/products/curtain-fabric-books',
  '/products/waterfall-swatch-cards': '/products/waterfall-cards',
  '/products/fabric-hanger-swatches': '/products/fabric-hangers',
};

export function getSeoConfigForPath(pathname: string): RouteSeoConfig {
  const normalized = normalizeRoutePath(pathname);
  const mappedLegacy = LEGACY_SEO_REDIRECT_MAP[normalized];
  if (mappedLegacy && ROUTE_SEO_CONFIG[mappedLegacy]) {
    return ROUTE_SEO_CONFIG[mappedLegacy];
  }
  return ROUTE_SEO_CONFIG[normalized] || NOT_FOUND_SEO_CONFIG;
}

export function buildStructuredDataGraph(config: RouteSeoConfig): Record<string, unknown> | null {
  if (config.schemaType === 'none' || !config.canonical) {
    return null;
  }

  const organizationNode = {
    '@type': 'Organization',
    '@id': `${PREFERRED_ORIGIN}/#organization`,
    name: 'SamplingHub (Digitex Studio)',
    alternateName: ['SamplingHub', 'Digitex Studio'],
    url: `${PREFERRED_ORIGIN}/`,
    logo: {
      '@type': 'ImageObject',
      url: `${PREFERRED_ORIGIN}/favicon.svg`,
    },
    image: `${PREFERRED_ORIGIN}/images/wallpaper-catalog-book.jpg`,
    description: APPROVED_BUSINESS_POSITIONING,
    foundingDate: '2011',
    address: {
      '@type': 'PostalAddress',
      streetAddress: '402, 4th Floor, Swojas House, Near Rambaug Lane No. 4, Kalyan Road',
      addressLocality: 'Bhiwandi',
      addressRegion: 'Maharashtra',
      postalCode: '421302',
      addressCountry: 'IN',
    },
    contactPoint: [
      {
        '@type': 'ContactPoint',
        telephone: '+91-9004962871',
        email: 'digitex.studio@gmail.com',
        contactType: 'sales',
        availableLanguage: ['English', 'Hindi', 'Marathi'],
      },
    ],
  };

  const websiteNode = {
    '@type': 'WebSite',
    '@id': `${PREFERRED_ORIGIN}/#website`,
    url: `${PREFERRED_ORIGIN}/`,
    name: 'SamplingHub',
    publisher: {
      '@id': `${PREFERRED_ORIGIN}/#organization`,
    },
    inLanguage: 'en',
  };

  const graph: Record<string, unknown>[] = [organizationNode, websiteNode];

  if (config.path !== '/' && config.breadcrumbName) {
    const items: Record<string, unknown>[] = [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'Home',
        item: `${PREFERRED_ORIGIN}/`,
      },
    ];

    if (config.path.startsWith('/products/')) {
      items.push({
        '@type': 'ListItem',
        position: 2,
        name: 'Products',
        item: `${PREFERRED_ORIGIN}/products`,
      });
      items.push({
        '@type': 'ListItem',
        position: 3,
        name: config.breadcrumbName,
        item: config.canonical,
      });
    } else {
      items.push({
        '@type': 'ListItem',
        position: 2,
        name: config.breadcrumbName,
        item: config.canonical,
      });
    }

    graph.push({
      '@type': 'BreadcrumbList',
      '@id': `${config.canonical}#breadcrumb`,
      itemListElement: items,
    });
  }

  if (config.schemaType === 'product' && config.productMeta) {
    graph.push({
      '@type': 'Product',
      '@id': `${config.canonical}#product`,
      name: config.productMeta.name,
      description: config.description,
      sku: config.productMeta.sku,
      category: config.productMeta.category,
      image: [config.ogImage],
      url: config.canonical,
      brand: {
        '@type': 'Brand',
        name: 'SamplingHub (Digitex Studio)',
      },
    });
  }

  return {
    '@context': 'https://schema.org',
    '@graph': graph,
  };
}

export function applyClientSeoMetadata(pathname: string): void {
  if (typeof document === 'undefined') return;

  const config = getSeoConfigForPath(pathname);
  document.title = config.title;

  const upsertMeta = (attr: 'name' | 'property', key: string, content: string) => {
    let el = document.head.querySelector(`meta[${attr}="${key}"]`) as HTMLMetaElement | null;
    if (!el) {
      el = document.createElement('meta');
      el.setAttribute(attr, key);
      document.head.appendChild(el);
    }
    el.setAttribute('content', content);
  };

  upsertMeta('name', 'description', config.description);
  upsertMeta('name', 'robots', config.robots);
  upsertMeta('name', 'googlebot', config.robots);

  upsertMeta('property', 'og:type', config.ogType);
  upsertMeta('property', 'og:title', config.title);
  upsertMeta('property', 'og:description', config.description);
  upsertMeta('property', 'og:image', config.ogImage);

  upsertMeta('name', 'twitter:card', 'summary_large_image');
  upsertMeta('name', 'twitter:title', config.title);
  upsertMeta('name', 'twitter:description', config.description);
  upsertMeta('name', 'twitter:image', config.ogImage);

  const canonicalLinks = Array.from(document.head.querySelectorAll('link[rel="canonical"]'));
  if (config.canonical) {
    upsertMeta('property', 'og:url', config.canonical);
    upsertMeta('name', 'twitter:url', config.canonical);
    if (canonicalLinks.length === 0) {
      const link = document.createElement('link');
      link.setAttribute('rel', 'canonical');
      link.setAttribute('href', config.canonical);
      document.head.appendChild(link);
    } else {
      canonicalLinks[0].setAttribute('href', config.canonical);
      for (let i = 1; i < canonicalLinks.length; i++) {
        canonicalLinks[i].remove();
      }
    }
  } else {
    canonicalLinks.forEach((link) => link.remove());
  }

  const existingScripts = Array.from(
    document.head.querySelectorAll('script[type="application/ld+json"]')
  );
  const structuredData = buildStructuredDataGraph(config);

  if (structuredData) {
    const jsonString = JSON.stringify(structuredData);
    if (existingScripts.length === 0) {
      const script = document.createElement('script');
      script.type = 'application/ld+json';
      script.textContent = jsonString;
      document.head.appendChild(script);
    } else {
      existingScripts[0].textContent = jsonString;
      for (let i = 1; i < existingScripts.length; i++) {
        existingScripts[i].remove();
      }
    }
  } else {
    existingScripts.forEach((script) => script.remove());
  }
}
