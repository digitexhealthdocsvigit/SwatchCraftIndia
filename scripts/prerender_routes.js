import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const distDir = path.resolve(__dirname, '..', 'dist');

export const PREFERRED_ORIGIN = 'https://www.samplinghub.world';
export const DEFAULT_OG_IMAGE = `${PREFERRED_ORIGIN}/images/wallpaper-catalog-book.jpg`;

export const APPROVED_BUSINESS_POSITIONING =
  'SamplingHub (Digitex Studio) is an India-based OEM fabric sampling solutions provider specialising in customised fabric sample books, swatch cards, waterfall hangers, sample headers and textile presentation systems. We manage the complete customer order through specialised manufacturing partners, with centralised product development, production coordination, quality inspection and finished-product supply. Established in 2011.';

export const ROUTE_SEO_CONFIG = {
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

export const ROUTE_H1_MAP = {
  '/': 'Custom Fabric Sample Books, Waterfall Hangers & Textile Presentation Systems',
  '/products': 'Custom Swatch Books, Waterfall Hangers & Presentation Formats',
  '/products/wallpaper-catalogs': 'Custom Wallpaper Sample Books & Wallcovering Catalogs',
  '/products/upholstery-swatch-books': 'Custom Hardbound Upholstery Fabric Swatch Books',
  '/products/curtain-fabric-books': 'Custom Curtain & Drapery Fabric Sample Albums',
  '/products/waterfall-cards': 'Custom Waterfall Fabric Swatch Cards & Hangers',
  '/products/fabric-hangers': 'Custom Fabric Hanger Headers & Showroom Sample Hangers',
  '/products/ring-swatch-sets': 'Custom Ring Swatch Sets & Portable Fabric Feeler Rings',
  '/products/sample-cards': 'Custom Fabric Sample Cards & Textile Storyboard Folders',
  '/manufacturing-process': 'How We Coordinate Custom Sample Production',
  '/portfolio': 'Product Format Showcase & Presentation Styles',
  '/pricing': 'Custom Quotation & Specification Guide',
  '/about': 'OEM Fabric Sampling & Presentation Solutions',
  '/export-markets': 'Coordinated OEM Fabric Sampling for Domestic & Export Markets',
  '/blog': 'Textile Sampling & Presentation Guides',
  '/contact': 'Discuss Your Custom Sampling Project',
  '/privacy': 'Privacy Policy',
  '/terms': 'Terms of Service',
  '/tools/fabric-consumption-calculator': 'Fabric Consumption Calculator for Sample Books',
  '/admin': 'Admin Dashboard',
  '/admin/login': 'Admin Sign In',
  '/404': 'The Requested Page Could Not Be Found',
};

function buildNoscriptBlock(config) {
  const h1Text = ROUTE_H1_MAP[config.path] || config.title;
  if (config.robots === 'noindex, nofollow') {
    return `    <noscript>
      <main style="max-width: 1120px; margin: 0 auto; padding: 2.5rem 1.25rem; font-family: Inter, system-ui, sans-serif; color: #1A1A1A; line-height: 1.65;">
        <h1>${escapeHtml(h1Text)}</h1>
        <p>${escapeHtml(config.description)}</p>
        <p><a href="/">Return to SamplingHub Homepage</a> | <a href="/products">Browse Product Formats</a></p>
      </main>
    </noscript>`;
  }

  return `    <noscript>
      <main style="max-width: 1120px; margin: 0 auto; padding: 2.5rem 1.25rem; font-family: Inter, system-ui, sans-serif; color: #1A1A1A; line-height: 1.65;">
        <header style="border-bottom: 1px solid #E5E7EB; padding-bottom: 1.5rem; margin-bottom: 2rem;">
          <p style="font-size: 0.75rem; font-weight: 700; letter-spacing: 0.12em; text-transform: uppercase; color: #6E5533; margin: 0 0 0.5rem;">
            SamplingHub • Digitex Studio • Thane-Bhiwandi, Maharashtra, India • Established 2011
          </p>
          <h1 style="font-size: 2.25rem; font-weight: 800; color: #0F172A; margin: 0 0 0.75rem;">
            ${escapeHtml(h1Text)}
          </h1>
          <p style="font-size: 1.05rem; color: #374151; margin: 0 0 0.75rem;">
            ${escapeHtml(config.description)}
          </p>
          <p style="font-size: 0.95rem; color: #374151; margin: 0;">
            ${escapeHtml(APPROVED_BUSINESS_POSITIONING)}
          </p>
        </header>

        <nav aria-label="SamplingHub Primary Navigation" style="margin-bottom: 2rem;">
          <h2 style="font-size: 1.25rem; font-weight: 700; color: #0F172A; margin: 0 0 0.75rem;">
            Core OEM Fabric &amp; Wallcovering Presentation Formats
          </h2>
          <ul style="padding-left: 1.25rem; margin: 0 0 1.5rem;">
            <li><a href="/">SamplingHub Homepage</a></li>
            <li><a href="/products">All 7 OEM Fabric Sampling Formats Overview</a></li>
            <li><a href="/products/wallpaper-catalogs">Custom Wallpaper Sample Books &amp; Wallcovering Catalogs</a></li>
            <li><a href="/products/upholstery-swatch-books">Custom Hardbound Upholstery Fabric Swatch Books</a></li>
            <li><a href="/products/curtain-fabric-books">Custom Curtain &amp; Drapery Fabric Sample Albums</a></li>
            <li><a href="/products/waterfall-cards">Waterfall Fabric Swatch Hangers &amp; Stepped Sample Cards</a></li>
            <li><a href="/products/fabric-hangers">Custom Fabric Hanger Headers &amp; Showroom Sample Hangers</a></li>
            <li><a href="/products/ring-swatch-sets">Custom Ring Swatch Sets &amp; Portable Fabric Feeler Rings</a></li>
            <li><a href="/products/sample-cards">Custom Fabric Sample Cards &amp; Textile Storyboard Folders</a></li>
          </ul>
          <h2 style="font-size: 1.25rem; font-weight: 700; color: #0F172A; margin: 0 0 0.75rem;">
            Company, Process &amp; B2B Buyer Resources
          </h2>
          <ul style="padding-left: 1.25rem; margin: 0;">
            <li><a href="/manufacturing-process">5-Stage OEM Production Coordination &amp; Centralised Quality Inspection</a></li>
            <li><a href="/portfolio">Portfolio &amp; Product Format Showcase</a></li>
            <li><a href="/pricing">Custom Quotation &amp; Technical Specification Guide</a></li>
            <li><a href="/tools/fabric-consumption-calculator">Fabric Consumption Calculator for Sample Books</a></li>
            <li><a href="/about">About SamplingHub (Digitex Studio) — Established 2011</a></li>
            <li><a href="/export-markets">Domestic &amp; International B2B Export Coordination</a></li>
            <li><a href="/blog">Textile Sampling &amp; Presentation Guides (B2B Resource Hub)</a></li>
            <li><a href="/contact">Contact &amp; Technical RFQ Submission Desk</a></li>
            <li><a href="/privacy">Privacy Policy</a></li>
            <li><a href="/terms">Terms of Service</a></li>
          </ul>
        </nav>

        <section aria-label="Managed OEM Coordination & Contact" style="border-top: 1px solid #E5E7EB; padding-top: 1.5rem;">
          <h2 style="font-size: 1.25rem; font-weight: 700; color: #0F172A; margin: 0 0 0.5rem;">
            Request a Custom B2B Quotation
          </h2>
          <p style="margin: 0 0 0.5rem;">
            <strong>Registered Office:</strong> 402, 4th Floor, Swojas House, Near Rambaug Lane No. 4, Kalyan Road, Bhiwandi - 421302, Dist. Thane, Maharashtra, India
          </p>
          <p style="margin: 0;">
            <strong>Phone / WhatsApp:</strong> <a href="tel:+919004962871">+91 9004962871</a> |
            <strong>Email:</strong> <a href="mailto:digitex.studio@gmail.com">digitex.studio@gmail.com</a>
          </p>
        </section>
      </main>
    </noscript>`;
}

export const NOT_FOUND_SEO_CONFIG = {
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

export function buildStructuredDataGraph(config) {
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

  const graph = [organizationNode, websiteNode];

  if (config.path !== '/' && config.breadcrumbName) {
    const items = [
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

  if (config.schemaType === 'tool') {
    graph.push({
      '@type': 'WebApplication',
      '@id': `${config.canonical}#webapp`,
      name: 'Fabric Consumption & Cutting Layout Calculator',
      description: config.description,
      url: config.canonical,
      applicationCategory: 'BusinessApplication',
      operatingSystem: 'Any',
      isAccessibleForFree: true,
      provider: {
        '@id': `${PREFERRED_ORIGIN}/#organization`,
      },
    });
  }

  return {
    '@context': 'https://schema.org',
    '@graph': graph,
  };
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function injectSeoIntoHtml(baseHtml, config) {
  let html = baseHtml;

  html = html.replace(
    /<title>[\s\S]*?<\/title>/i,
    `<title>${escapeHtml(config.title)}</title>`
  );

  html = html.replace(/<link\s+rel=["']canonical["'][^>]*>\s*/gi, '');

  const metaReplacements = [
    ['name', 'description', config.description],
    ['name', 'robots', config.robots],
    ['name', 'googlebot', config.robots],
    ['property', 'og:type', config.ogType],
    ['property', 'og:title', config.title],
    ['property', 'og:description', config.description],
    ['property', 'og:image', config.ogImage],
    ['name', 'twitter:card', 'summary_large_image'],
    ['name', 'twitter:title', config.title],
    ['name', 'twitter:description', config.description],
    ['name', 'twitter:image', config.ogImage],
  ];

  for (const [attr, key, value] of metaReplacements) {
    const regex = new RegExp(
      `<meta\\s+${attr}=["']${key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}["'][^>]*>`,
      'gi'
    );
    const replacement = `<meta ${attr}="${key}" content="${escapeHtml(value)}" />`;
    if (regex.test(html)) {
      html = html.replace(regex, replacement);
    } else {
      html = html.replace('</head>', `  ${replacement}\n</head>`);
    }
  }

  html = html.replace(/<meta\s+property=["']og:url["'][^>]*>\s*/gi, '');
  html = html.replace(/<meta\s+name=["']twitter:url["'][^>]*>\s*/gi, '');

  if (config.canonical) {
    const canonicalTag = `  <link rel="canonical" href="${escapeHtml(config.canonical)}" />\n  <meta property="og:url" content="${escapeHtml(config.canonical)}" />\n  <meta name="twitter:url" content="${escapeHtml(config.canonical)}" />\n`;
    html = html.replace('</head>', `${canonicalTag}</head>`);
  }

  const routeLcpBase = config.ogImage
    ? config.ogImage.replace(/^https:\/\/www\.samplinghub\.world/, '').replace(/\.jpg$/, '')
    : '/images/wallpaper-catalog-book';
  const routeLcpSrcSet = [480, 960, 1440]
    .map((width) => `${routeLcpBase}-${width}.webp ${width}w`)
    .join(', ');
  html = html.replace(
    /<link\s+rel=["']preload["']\s+as=["']image["'][^>]*>\s*/gi,
    `  <link rel="preload" as="image" href="${routeLcpBase}-960.webp" type="image/webp" imagesrcset="${routeLcpSrcSet}" imagesizes="(max-width: 1024px) 100vw, 460px" fetchpriority="high" />\n`
  );

  html = html.replace(
    /<script\s+type=["']application\/ld\+json["'][^>]*>[\s\S]*?<\/script>\s*/gi,
    ''
  );

  const structuredData = buildStructuredDataGraph(config);
  if (structuredData) {
    const scriptBlock = `  <script type="application/ld+json">\n${JSON.stringify(structuredData, null, 2)}\n  </script>\n`;
    html = html.replace('</head>', `${scriptBlock}</head>`);
  }

  html = html.replace(/<noscript>[\s\S]*?<\/noscript>/i, buildNoscriptBlock(config));

  return html;
}

function run() {
  const indexHtmlPath = path.join(distDir, 'index.html');
  if (!fs.existsSync(indexHtmlPath)) {
    throw new Error(`dist/index.html not found at ${indexHtmlPath}. Run vite build first.`);
  }

  const baseHtml = fs.readFileSync(indexHtmlPath, 'utf8');

  for (const [routePath, config] of Object.entries(ROUTE_SEO_CONFIG)) {
    const routeHtml = injectSeoIntoHtml(baseHtml, config);
    if (routePath === '/') {
      fs.writeFileSync(indexHtmlPath, routeHtml, 'utf8');
    } else {
      const relativeDir = routePath.replace(/^\/+/, '');
      const targetDir = path.join(distDir, relativeDir);
      fs.mkdirSync(targetDir, { recursive: true });
      fs.writeFileSync(path.join(targetDir, 'index.html'), routeHtml, 'utf8');
    }
  }

  const notFoundHtml = injectSeoIntoHtml(baseHtml, NOT_FOUND_SEO_CONFIG);
  fs.writeFileSync(path.join(distDir, '404.html'), notFoundHtml, 'utf8');

  console.log(
    `[prerender_routes] Generated static route HTML for ${Object.keys(ROUTE_SEO_CONFIG).length} routes + dist/404.html`
  );
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  run();
}
