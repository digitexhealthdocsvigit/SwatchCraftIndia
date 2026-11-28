import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  ROUTE_SEO_CONFIG,
  NOT_FOUND_SEO_CONFIG,
  PREFERRED_ORIGIN,
  APPROVED_BUSINESS_POSITIONING,
} from './prerender_routes.js';

const SITEMAP_PUBLIC_PATHS = Object.keys(ROUTE_SEO_CONFIG).filter(
  (p) => ROUTE_SEO_CONFIG[p].robots === 'index, follow'
);

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist');

let passed = 0;
let failed = 0;

function assert(condition, message) {
  if (condition) {
    passed++;
    console.log(`  [PASS] ${message}`);
  } else {
    failed++;
    console.error(`  [FAIL] ${message}`);
  }
}

function readUtf8(relPath) {
  return fs.readFileSync(path.join(rootDir, relPath), 'utf8');
}

function runSuite() {
  console.log('=== SAMPLINGHUB PROMPT 19: CONTENT ACCURACY & TECHNICAL SEO VERIFICATION ===\n');

  // Check 3: Sitemap & 19 Public Routes
  console.log('1. Checking Sitemap & 19 Public Indexable Routes...');
  const sitemapXml = readUtf8('public/sitemap.xml');
  const locMatches = [...sitemapXml.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]);
  assert(locMatches.length === 19, `sitemap.xml contains exactly 19 public URLs (found ${locMatches.length})`);
  assert(
    locMatches.includes('https://www.samplinghub.world/privacy') &&
      locMatches.includes('https://www.samplinghub.world/terms'),
    'sitemap.xml includes /privacy and /terms as public indexable routes'
  );
  assert(
    !sitemapXml.includes('/admin') && !sitemapXml.includes('/gallery'),
    'sitemap.xml excludes /admin, /admin/login, and /gallery'
  );

  for (const routePath of SITEMAP_PUBLIC_PATHS) {
    const expectedLoc = routePath === '/' ? `${PREFERRED_ORIGIN}/` : `${PREFERRED_ORIGIN}${routePath}`;
    assert(locMatches.includes(expectedLoc), `sitemap.xml includes ${expectedLoc}`);

    const htmlFile =
      routePath === '/'
        ? path.join(distDir, 'index.html')
        : path.join(distDir, routePath.replace(/^\/+/, ''), 'index.html');
    assert(fs.existsSync(htmlFile), `Prerendered HTML exists for ${routePath} at ${path.relative(rootDir, htmlFile)}`);

    if (fs.existsSync(htmlFile)) {
      const html = fs.readFileSync(htmlFile, 'utf8');
      const canonicalMatches = [...html.matchAll(/<link\s+rel=["']canonical["']\s+href=["']([^"']+)["']\s*\/?>/gi)];
      assert(
        canonicalMatches.length === 1 && canonicalMatches[0][1] === expectedLoc,
        `${routePath} has exactly 1 self-referencing canonical (${expectedLoc})`
      );
      assert(
        /<meta\s+name=["']robots["']\s+content=["']index,\s*follow["']\s*\/?>/i.test(html),
        `${routePath} has meta robots="index, follow"`
      );
    }
  }

  // Check 4: /gallery fix
  console.log('\n2. Checking /gallery Navigation & Redirect Fix...');
  const headerSource = readUtf8('components/Header.tsx');
  assert(!/>Gallery</.test(headerSource), 'Header.tsx no longer displays "Gallery" as a navigation label');
  assert(/>Portfolio</.test(headerSource), 'Header.tsx displays "Portfolio" matching /portfolio');

  const vercelJson = JSON.parse(readUtf8('vercel.json'));
  const galleryRedirect = (vercelJson.redirects || []).find((r) => r.source === '/gallery');
  assert(
    Boolean(galleryRedirect && galleryRedirect.destination === 'https://www.samplinghub.world/portfolio' && galleryRedirect.statusCode === 301),
    'vercel.json configures a 301 redirect from /gallery to https://www.samplinghub.world/portfolio'
  );
  const appSource = readUtf8('App.tsx');
  assert(appSource.includes("'/gallery': 'portfolio'"), 'App.tsx maps /gallery to portfolio view as SPA fallback');

  // Check 6 & 7: 404 and Admin Routes
  console.log('\n3. Checking 404 & Admin Route Isolation...');
  const notFoundHtmlPath = path.join(distDir, '404.html');
  assert(fs.existsSync(notFoundHtmlPath), 'dist/404.html exists for genuine HTTP 404 responses');
  if (fs.existsSync(notFoundHtmlPath)) {
    const html404 = fs.readFileSync(notFoundHtmlPath, 'utf8');
    assert(
      /<meta\s+name=["']robots["']\s+content=["']noindex,\s*nofollow["']\s*\/?>/i.test(html404),
      'dist/404.html has meta robots="noindex, nofollow"'
    );
    assert(!/<link\s+rel=["']canonical["']/i.test(html404), 'dist/404.html has zero canonical tags');
  }

  const hasCatchAllRewrite = (vercelJson.rewrites || []).some(
    (r) => r.source.includes('((?!api/).*)') || r.destination === '/index.html'
  );
  assert(!hasCatchAllRewrite, 'vercel.json has no catch-all rewrite to /index.html');

  for (const adminRoute of ['/admin', '/admin/login']) {
    const adminHtmlPath = path.join(distDir, adminRoute.replace(/^\/+/, ''), 'index.html');
    assert(fs.existsSync(adminHtmlPath), `Prerendered HTML exists for ${adminRoute}`);
    if (fs.existsSync(adminHtmlPath)) {
      const adminHtml = fs.readFileSync(adminHtmlPath, 'utf8');
      assert(
        /<meta\s+name=["']robots["']\s+content=["']noindex,\s*nofollow["']\s*\/?>/i.test(adminHtml),
        `${adminRoute} has meta robots="noindex, nofollow"`
      );
      assert(!/<link\s+rel=["']canonical["']/i.test(adminHtml), `${adminRoute} has zero canonical tags`);
    }
  }

  // Check 8-19: Content Accuracy Across Public Components & HTML
  console.log('\n4. Scanning All Public Components, Config, and Prerendered HTML for Prohibited Claims...');
  const publicSourceFiles = [
    'App.tsx',
    'index.html',
    'config/mediaAssets.ts',
    'utils/seoMetadata.ts',
    'components/Header.tsx',
    'components/Footer.tsx',
    'components/Hero.tsx',
    'components/TrustBar.tsx',
    'components/ValueProps.tsx',
    'components/ProcessTimeline.tsx',
    'components/FeaturedProducts.tsx',
    'components/QualityCertifications.tsx',
    'components/ExportMarkets.tsx',
    'components/ExportMarketsPage.tsx',
    'components/Gallery.tsx',
    'components/PortfolioPage.tsx',
    'components/Testimonials.tsx',
    'components/AboutPage.tsx',
    'components/ManufacturingProcessPage.tsx',
    'components/PricingPage.tsx',
    'components/ProductsOverview.tsx',
    'components/ProductWallpaperCatalog.tsx',
    'components/ProductUpholstery.tsx',
    'components/ProductCurtain.tsx',
    'components/ProductWaterfall.tsx',
    'components/ProductHanger.tsx',
    'components/ProductRingSwatch.tsx',
    'components/ProductSampleCards.tsx',
    'components/ProductMediaCarousel.tsx',
    'components/BlogHub.tsx',
    'components/BlogPost.tsx',
    'components/BlogCard.tsx',
    'components/Contact.tsx',
    'components/LeadCaptureModal.tsx',
    'components/LegalPage.tsx',
    'components/WhatsAppFloatingCTA.tsx',
    'components/GoogleBusinessProfile.tsx',
    'components/OutreachTemplates.tsx',
    'components/FabricConsumptionCalculatorPage.tsx',
    'components/FabricCuttingDiagram.tsx',
  ];

  const combinedSource = publicSourceFiles.map((f) => readUtf8(f)).join('\n');

  const prohibitedPatterns = [
    { label: 'Check 8: Bracketed UI placeholders', regex: /\[(European furniture showroom|American furniture store|Dubai luxury showroom|Export-grade packaging|Shipping container|Timeline graphic|Custom cover examples|Label examples|Flat Pack|Shrink-wrapped|Corrugated Box|Palletized|Sheer voile sample|Silk velvet album|Blackout curtain album|Linen blend catalog|Bi-fold Closed|Tri-fold Open|Visual:|Chrome hanger visual|Wooden hanger visual|Clip hanger visual|Die-cut hanger visual|Landscape ring set|Portrait ring set|Square ring set|Swatches attached to card|Swatches in die-cut|Folded card with swatches|\s*Featured Image:)/i },
    { label: 'Check 9: Unverified review counts & star ratings', regex: /(4\.[789]\/5|42 Export Client Reviews|32 reviews|28 reviews|45 reviews|37 reviews|52 reviews)/i },
    { label: 'Check 10: Fictional testimonial & client attributions', regex: /(Premium Sofa Group|Urban Textiles LLC|Luxury Curtains Dubai|Decor Fabrics India|HomeStyle Exports|Textile House Mumbai|Boutique Fabrics|European Wallcovering Editor|Hospitality Decor Distributor UAE|Premium Furniture Italy|Dubai Hotel Drapery|Delhi Design Studio|Boutique Interiors UK)/i },
    { label: 'Check 11: Unverified equipment & competitor claims', regex: /(Polytex|VIP Samples|Harris Sample Book|factory-bhiwandi-production\.jpg|hero-main-showcase\.jpg|China Suppliers|USA Suppliers)/i },
    { label: 'Check 12: Unverified shipping carrier claims', regex: /(MSC,\s*Maersk|CMA CGM|DHL,\s*FedEx|Aramex)/i },
    { label: 'Check 13: Conflicting establishment years', regex: /(Since 2005|Since 2015|20\+\s*years|30\+\s*years|10\+\s*Years)/i },
    { label: 'Check 15: Unverified 100% QC / Zero-Defect / 98% On-Time / 95% Retention claims', regex: /(100%\s*(Manual\s*)?QC|100%\s*Inspection|Zero-Defect|98%|95%\s*International)/i },
    { label: 'Check 16: Unverified country counts & production volume claims', regex: /(15\+\s*Countries|12\+\s*Countries|15\+\s*Global Markets|3,000\+\s*Units|500\+\s*Units Daily|1000\+\s*Export Orders|Over 500 fabric and wallpaper|Join 500\+\s*global brands)/i },
    { label: 'Check 17: Unverified static prices, MOQs, credit-back & payment terms', regex: /(₹\s*\d+|€4-8|\$4-8|\$150-300|\$5-8\/kg|MOQ:\s*\d+|MOQ\s*500\+|50\s*pcs\s*MOQ|50\s*piece\s*MOQ|credited back|30%\s*Advance|50%\s*advance payment|Net 30-60 days|India's most competitive B2B rates|Live Rates in)/i },
    { label: 'Check 17b: Unverified fixed delivery day promises & response guarantees', regex: /(21-28\s*Day|21–28\s*day|15-20\s*Day|15–20\s*day|15-25\s*Days|12-18\s*Days|10-15\s*Days|10-14\s*Days|21-day express|within 24 hours|replies in 15 mins|<12h response)/i },
    { label: 'Check 18: "Request Case Study" buttons', regex: /Request Case Study/i },
    { label: 'Check 19: Unverified schema/factory ownership claims', regex: /(Global Leaders in Fabric Swatch Manufacturing|Direct Factory Contact|Thane-Bhiwandi Export Headquarters|SamplingHub Factory|imported 3mm|imported kappa board|stored in encrypted databases|"@type":\s*"Manufacturer"|"@type":\s*"ManufacturingBusiness"|"Offer"|"lowPrice"|"highPrice"|"eligibleQuantity"|"deliveryLeadTime")/i },
  ];

  for (const check of prohibitedPatterns) {
    const match = combinedSource.match(check.regex);
    assert(!match, `${check.label} — zero occurrences (matched: ${match ? match[0] : 'none'})`);
  }

  // Check 14: Process step label alignment between ProcessTimeline.tsx and ManufacturingProcessPage.tsx
  console.log('\n5. Checking Process Step Alignment Between Homepage and /manufacturing-process...');
  const timelineSource = readUtf8('components/ProcessTimeline.tsx');
  const processPageSource = readUtf8('components/ManufacturingProcessPage.tsx');
  const expectedSteps = [
    'Inquiry & Specification Review',
    'Technical Prototype & Layout',
    'Partner Production Coordination',
    'Centralised Quality Inspection',
    'Export Packing & Dispatch',
  ];
  for (const stepTitle of expectedSteps) {
    assert(
      timelineSource.includes(stepTitle) && processPageSource.includes(stepTitle),
      `Both ProcessTimeline.tsx and ManufacturingProcessPage.tsx contain aligned step "${stepTitle}"`
    );
  }

  // Approved business positioning present
  assert(
    combinedSource.includes(APPROVED_BUSINESS_POSITIONING),
    'Approved business positioning statement is present verbatim in source'
  );

  // Check 10 (Image Integrity): Verify below-fold lazy-loading on FeaturedProducts/Gallery, eager Hero slide 0, and all referenced images exist
  console.log('\n6. Checking Image & Asset Integrity...');
  const featuredProductsSource = readUtf8('components/FeaturedProducts.tsx');
  const gallerySource = readUtf8('components/Gallery.tsx');
  const carouselSource = readUtf8('components/ProductMediaCarousel.tsx');
  assert(
    featuredProductsSource.includes('loading="lazy"') &&
      gallerySource.includes('loading="lazy"') &&
      carouselSource.includes("loading={safeIndex === 0 ? 'eager' : 'lazy'}"),
    'Homepage below-fold FeaturedProducts and Gallery images use loading="lazy" while Hero slide 0 loads eagerly'
  );

  const mediaAssetsSource = readUtf8('config/mediaAssets.ts');
  const imageRefs = [...mediaAssetsSource.matchAll(/\/images\/[a-z0-9-]+\.jpg/gi)].map((m) => m[0]);
  for (const imgRef of new Set(imageRefs)) {
    const diskPath = path.join(rootDir, 'public', imgRef.replace(/^\//, ''));
    assert(fs.existsSync(diskPath) && fs.statSync(diskPath).size > 0, `Referenced image ${imgRef} exists in public/images/`);
  }

  // Check 20: Secret Scan across dist/
  console.log('\n7. Scanning dist/ Bundle Output for Secrets or Private Tokens...');
  const distFiles = [];
  function walk(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (/\.(html|js|css|json|xml|txt)$/i.test(entry.name)) distFiles.push(full);
    }
  }
  walk(distDir);
  const distContent = distFiles.map((f) => fs.readFileSync(f, 'utf8')).join('\n');
  const secretRegex = /(UPSTASH_REDIS_REST_TOKEN|ADMIN_PASSWORD_HASH|ADMIN_SESSION_SECRET|KV_REST_API_TOKEN|sk_live_|ghp_[A-Za-z0-9]+)/;
  assert(!secretRegex.test(distContent), 'Zero secrets, tokens, or password hashes in dist/ build output');

  // Check 21 (Prompt 58): Lighthouse Audit Part 1 & Part 2 Quality Gates
  console.log('\n8. Checking Lighthouse Part 1 & Part 2 Quality Gates (CLS, SVG, Contrast, Headers, ARD/llms.txt)...');
  const whatsappSource = readUtf8('components/WhatsAppFloatingCTA.tsx');
  assert(
    !whatsappSource.includes('5.794-5.794zm') &&
      whatsappSource.includes('.001-3.187-2.575-5.77-5.764-5.771zm'),
    'WhatsAppFloatingCTA.tsx SVG path has valid 6-argument cubic Bezier coordinates (zero console SVG errors)'
  );
  assert(
    !whatsappSource.includes('bg-[#25D366] text-white'),
    'WhatsAppFloatingCTA.tsx uses high-contrast text-navy on #25D366 (5.80:1 WCAG AA)'
  );

  const tailwindConfigSource = readUtf8('tailwind.config.js');
  assert(
    tailwindConfigSource.includes('charcoal:') &&
      tailwindConfigSource.includes('softgray:') &&
      tailwindConfigSource.includes("DEFAULT: '#846942'"),
    'tailwind.config.js defines charcoal, softgray, and WCAG AA compliant gold (#846942)'
  );

  assert(
    appSource.includes('<main className="flex-grow min-h-screen">'),
    'App.tsx reserves min-h-screen on <main> to prevent Footer CLS during mount and lazy route resolution'
  );

  const publicContrastFiles = [
    'components/Footer.tsx',
    'components/TrustBar.tsx',
    'components/AboutPage.tsx',
    'components/BlogCard.tsx',
    'components/BlogPost.tsx',
    'components/VideoPhotoRFQ.tsx',
    'components/LeadCaptureModal.tsx',
    'components/FabricConsumptionCalculatorPage.tsx',
    'components/FabricCuttingDiagram.tsx',
  ];
  for (const relFile of publicContrastFiles) {
    const src = readUtf8(relFile);
    assert(!src.includes('text-gray-400'), `${relFile} has zero low-contrast text-gray-400 classes`);
  }

  const ardJson = JSON.parse(readUtf8('public/.well-known/ard.json'));
  const llmsTxt = readUtf8('public/llms.txt');
  const vercelCfg = JSON.parse(readUtf8('vercel.json'));
  const globalHeaders = vercelCfg.headers?.[0]?.headers || [];
  const hstsHeader = globalHeaders.find((h) => h.key === 'Strict-Transport-Security');
  const cspHeader = globalHeaders.find((h) => h.key === 'Content-Security-Policy');
  const xfoHeader = globalHeaders.find((h) => h.key === 'X-Frame-Options');

  assert(
    ardJson.specVersion === '0.91' && Array.isArray(ardJson.entries) && ardJson.entries.length >= 4,
    'public/.well-known/ard.json conforms to ARD v0.91 specification'
  );
  assert(
    llmsTxt.includes('# SamplingHub') && llmsTxt.includes('https://www.samplinghub.world/products'),
    'public/llms.txt provides structured Markdown overview and canonical product links'
  );
  assert(
    Boolean(hstsHeader?.value?.includes('includeSubDomains') && hstsHeader?.value?.includes('preload')) &&
      Boolean(cspHeader?.value?.includes("frame-ancestors 'none'")) &&
      xfoHeader?.value === 'DENY',
    'vercel.json enforces HSTS (includeSubDomains; preload), CSP (frame-ancestors none), and X-Frame-Options: DENY'
  );

  // Check 22 (Prompt 59): Crawlable Internal <a href> Links, Per-Route Prerendered H1s, Legacy 301 Slugs & Duplicate Host Redirect
  console.log('\n9. Checking Prompt 59 Crawlability, Per-Route Prerendered H1s, Internal Link Graph & Legacy 301 Redirects...');
  const expectedRouteH1s = {
    '/': 'Custom Fabric Sample Books, Waterfall Hangers &amp; Textile Presentation Systems',
    '/products': 'Custom Swatch Books, Waterfall Hangers &amp; Presentation Formats',
    '/products/wallpaper-catalogs': 'Custom Wallpaper Sample Books &amp; Wallcovering Catalogs',
    '/products/upholstery-swatch-books': 'Custom Hardbound Upholstery Fabric Swatch Books',
    '/products/curtain-fabric-books': 'Custom Curtain &amp; Drapery Fabric Sample Albums',
    '/products/waterfall-cards': 'Custom Waterfall Fabric Swatch Cards &amp; Hangers',
    '/products/fabric-hangers': 'Custom Fabric Hanger Headers &amp; Showroom Sample Hangers',
    '/products/ring-swatch-sets': 'Custom Ring Swatch Sets &amp; Portable Fabric Feeler Rings',
    '/products/sample-cards': 'Custom Fabric Sample Cards &amp; Textile Storyboard Folders',
    '/manufacturing-process': 'How We Coordinate Custom Sample Production',
    '/portfolio': 'Product Format Showcase &amp; Presentation Styles',
    '/pricing': 'Custom Quotation &amp; Specification Guide',
    '/about': 'OEM Fabric Sampling &amp; Presentation Solutions',
    '/export-markets': 'Coordinated OEM Fabric Sampling for Domestic &amp; Export Markets',
    '/blog': 'Textile Sampling &amp; Presentation Guides',
    '/contact': 'Discuss Your Custom Sampling Project',
    '/privacy': 'Privacy Policy',
    '/terms': 'Terms of Service',
    '/tools/fabric-consumption-calculator': 'Fabric Consumption Calculator for Sample Books',
  };

  for (const [routePath, expectedH1] of Object.entries(expectedRouteH1s)) {
    const htmlFile =
      routePath === '/'
        ? path.join(distDir, 'index.html')
        : path.join(distDir, routePath.replace(/^\//, ''), 'index.html');
    const html = fs.readFileSync(htmlFile, 'utf8');
    assert(
      html.includes(`${expectedH1}`),
      `Prerendered HTML for ${routePath} contains route-specific H1 "${expectedH1}"`
    );
    assert(
      html.includes('href="/products"') &&
        html.includes('href="/products/wallpaper-catalogs"') &&
        html.includes('href="/contact"'),
      `Prerendered HTML for ${routePath} contains crawlable internal <a href> navigation links`
    );
  }

  const crawlableNavComponents = [
    ['components/Header.tsx', 'href={VIEW_TO_PATH['],
    ['components/Footer.tsx', 'href={VIEW_TO_PATH['],
    ['components/FeaturedProducts.tsx', 'href="/products"'],
    ['components/ProductsOverview.tsx', 'href={VIEW_TO_PATH[p.id]}'],
    ['components/ProductWallpaperCatalog.tsx', 'href="/products"'],
    ['components/ProductUpholstery.tsx', 'href="/products"'],
    ['components/ProductCurtain.tsx', 'href="/products"'],
    ['components/ProductWaterfall.tsx', 'href="/products"'],
    ['components/ProductHanger.tsx', 'href="/products"'],
    ['components/ProductRingSwatch.tsx', 'href="/products"'],
    ['components/ProductSampleCards.tsx', 'href="/products"'],
    ['components/ValueProps.tsx', 'href="/about"'],
    ['components/ProcessTimeline.tsx', 'href="/manufacturing-process"'],
    ['components/ExportMarkets.tsx', 'href="/export-markets"'],
    ['components/Gallery.tsx', 'href="/portfolio"'],
    ['components/LegalPage.tsx', 'href="/"'],
    ['components/NotFound.tsx', 'href="/products"'],
  ];
  for (const [compFile, expectedHrefPattern] of crawlableNavComponents) {
    const compSrc = readUtf8(compFile);
    assert(
      compSrc.includes(expectedHrefPattern),
      `${compFile} renders real crawlable <a href> links (${expectedHrefPattern})`
    );
  }

  const redirects = vercelCfg.redirects || [];
  const legacyRedirectPairs = [
    ['/products/wallpaper-catalog-manufacturing', 'https://www.samplinghub.world/products/wallpaper-catalogs', '/products/wallpaper-catalogs'],
    ['/products/curtain-fabric-albums', 'https://www.samplinghub.world/products/curtain-fabric-books', '/products/curtain-fabric-books'],
    ['/products/waterfall-swatch-cards', 'https://www.samplinghub.world/products/waterfall-cards', '/products/waterfall-cards'],
    ['/products/fabric-hanger-swatches', 'https://www.samplinghub.world/products/fabric-hangers', '/products/fabric-hangers'],
  ];
  const seoMetaSource = readUtf8('utils/seoMetadata.ts');
  for (const [srcSlug, destUrl, canonicalPath] of legacyRedirectPairs) {
    const foundRedirect = redirects.find(
      (r) => r.source === srcSlug && r.destination === destUrl && r.statusCode === 301
    );
    assert(
      Boolean(foundRedirect),
      `vercel.json configures HTTP 301 redirect from legacy slug ${srcSlug} to ${destUrl}`
    );
    assert(
      appSource.includes(`'${srcSlug}'`) && appSource.includes(`canonicalPath: '${canonicalPath}'`),
      `App.tsx normalizes legacy GSC slug ${srcSlug} to ${canonicalPath}`
    );
    assert(
      seoMetaSource.includes(`'${srcSlug}': '${canonicalPath}'`),
      `utils/seoMetadata.ts maps legacy GSC slug ${srcSlug} to ${canonicalPath}`
    );
  }

  // Prompt 60: Verify all 18 canonical sitemap paths are linked via <a href> in prerendered dist/index.html
  // and that all 18 routes have globally unique <title>, <meta name="description">, and <h1>
  const homeDistHtml = fs.readFileSync(path.join(distDir, 'index.html'), 'utf8');
  const seenTitles = new Set();
  const seenDescriptions = new Set();
  const seenH1s = new Set();

  for (const routePath of Object.keys(expectedRouteH1s)) {
    assert(
      homeDistHtml.includes(`href="${routePath}"`),
      `Prerendered site graph (dist/index.html) links to canonical route ${routePath} via <a href="${routePath}">`
    );
    const htmlFile =
      routePath === '/'
        ? path.join(distDir, 'index.html')
        : path.join(distDir, routePath.replace(/^\//, ''), 'index.html');
    const html = fs.readFileSync(htmlFile, 'utf8');
    const titleMatch = html.match(/<title>([\s\S]*?)<\/title>/i);
    const descMatch = html.match(/<meta\s+name="description"\s+content="([^"]+)"/i);
    const h1Match = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
    if (titleMatch) seenTitles.add(titleMatch[1].trim());
    if (descMatch) seenDescriptions.add(descMatch[1].trim());
    if (h1Match) seenH1s.add(h1Match[1].trim());
  }

  assert(
    seenTitles.size === 19 && seenDescriptions.size === 19 && seenH1s.size === 19,
    `All 19 canonical routes in dist/ have 19 unique <title> (${seenTitles.size}), 19 unique meta descriptions (${seenDescriptions.size}), and 19 unique <h1> (${seenH1s.size})`
  );

  const duplicateVercelRedirect = redirects.find(
    (r) =>
      Array.isArray(r.has) &&
      r.has.some((h) => h.type === 'host' && h.value === 'swatch-craft-india.vercel.app') &&
      r.destination === 'https://www.samplinghub.world/:path*' &&
      r.statusCode === 301
  );
  assert(
    Boolean(duplicateVercelRedirect),
    'vercel.json configures HTTP 301 host redirect from swatch-craft-india.vercel.app to https://www.samplinghub.world/:path*'
  );

  console.log(`\n=== SUMMARY: ${passed} PASSED, ${failed} FAILED ===`);
  if (failed > 0) {
    process.exit(1);
  }
}

runSuite();
