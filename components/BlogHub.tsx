import React, { useState } from 'react';
import BlogCard from './BlogCard.tsx';
import { BlogPostData } from './BlogPost.tsx';

interface BlogHubProps {
  onSelectPost: (post: BlogPostData) => void;
  onQuoteClick: () => void;
}

export const BLOG_POSTS: BlogPostData[] = [
  {
    id: 'fabric-swatch-book-specification-guide',
    title: 'How to Specify Custom Fabric Swatch Books for B2B Showrooms',
    excerpt:
      'A practical technical guide to choosing board weights, spine architectures, cover materials, and swatch edge finishes for upholstery and drapery collections.',
    author: 'SamplingHub Technical Desk',
    date: 'October 2026',
    readTime: '6 min read',
    category: 'Specification Guides',
    tag: 'Book Architecture',
    metaDescription:
      'Technical guide to specifying custom B2B fabric swatch books, including spine construction, board thickness, cover materials, and pinked swatch edges.',
    keywords: ['fabric swatch book specification', 'hardbound sample book', 'upholstery swatch book'],
    content: (
      <div className="space-y-6">
        <p className="text-lg font-semibold text-navy">
          When textile mills, fabric editors, and furnishing distributors launch a new collection, the physical sample book serves as the primary commercial touchpoint in showrooms and design studios.
        </p>
        <p>
          Selecting the right structural specification ensures that sample books lie flat during client presentations, protect fabric swatches from edge fraying, and maintain their spine integrity across repeated handling.
        </p>

        <h2 className="text-2xl font-extrabold text-navy pt-4">1. Matching Format Architecture to Fabric Weight</h2>
        <p>
          Different textile categories place very different mechanical demands on a binder or header:
        </p>
        <ul className="list-disc pl-6 space-y-2">
          <li>
            <strong>Heavy-GSM Upholstery Textiles:</strong> Bouclés, chenilles, velvets, and backed contract fabrics build stack height rapidly. Hardbound library spines or concealed screw-post spines with calibrated spacer bars prevent books from wedging open.
          </li>
          <li>
            <strong>Wide-Width Curtain &amp; Sheer Collections:</strong> Buyers need to lift and drape the fabric against light. Oversized screw-post albums or full-drop showroom hangers allow unobstructed movement.
          </li>
          <li>
            <strong>Multi-Colourway Plains &amp; Basics:</strong> When a single weave is offered in 20 to 40 colourways, a stepped waterfall cascade presents the entire palette simultaneously.
          </li>
        </ul>

        <h2 className="text-2xl font-extrabold text-navy pt-4">2. Cover Materials &amp; Branding Finishes</h2>
        <p>
          Outer covers can be wrapped in woven bookcloth, textured faux leatherette (PU), or matte/gloss laminated printed art paper. Brand identity is typically applied via hot foil stamping, blind debossing, or spot UV coating, paired with printed specification tables on the inside cover.
        </p>

        <h2 className="text-2xl font-extrabold text-navy pt-4">3. Swatch Cutting &amp; Edge Treatment</h2>
        <p>
          Loosely woven fabrics benefit from precision zig-zag pinked edges or overlocked borders to minimize yarn fraying, whereas coated wallcoverings, faux leathers, and tightly backed textiles can be guillotine straight-cut.
        </p>
      </div>
    ),
  },
  {
    id: 'waterfall-swatch-cards-vs-hardbound-books',
    title: 'Waterfall Swatch Hangers vs. Hardbound Sample Books: Choosing the Right Format',
    excerpt:
      'Compare stepped waterfall cascade hangers, bi-fold folders, and hardbound swatch books across showroom display, sales travel, and collection size.',
    author: 'SamplingHub Technical Desk',
    date: 'October 2026',
    readTime: '5 min read',
    category: 'Product Formats',
    tag: 'Format Comparison',
    metaDescription:
      'Compare waterfall fabric swatch hangers and hardbound sample books for B2B textile presentation, showroom racks, and field sales kits.',
    keywords: ['waterfall swatch cards', 'fabric hanger headers', 'hardbound swatch books'],
    content: (
      <div className="space-y-6">
        <p className="text-lg font-semibold text-navy">
          Choosing between a stepped waterfall hanger and a hardbound swatch book depends on how your buyers inspect fabrics and how many colourways or weave structures belong to the collection.
        </p>

        <h2 className="text-2xl font-extrabold text-navy pt-4">When to Choose Waterfall Swatch Hangers</h2>
        <ul className="list-disc pl-6 space-y-2">
          <li>
            <strong>Single-Quality Colour Palettes:</strong> Ideal when showcasing a core plain weave, velvet, or linen across multiple coordinated colourways on a single stepped board.
          </li>
          <li>
            <strong>Showroom Rail Merchandising:</strong> Integrated metal hooks allow hangers to be organized on showroom display rails and lifted off for table review.
          </li>
          <li>
            <strong>Bi-Fold &amp; Tri-Fold Protection:</strong> Folding waterfall architectures enclose the stepped swatches inside a rigid outer cover for courier shipping and sales representative cases.
          </li>
        </ul>

        <h2 className="text-2xl font-extrabold text-navy pt-4">When to Choose Hardbound Sample Books</h2>
        <ul className="list-disc pl-6 space-y-2">
          <li>
            <strong>Multi-Pattern &amp; Mixed-Texture Collections:</strong> Best suited when combining jacquards, plains, stripes, and coordinating textures into a cohesive seasonal book.
          </li>
          <li>
            <strong>Wallcovering &amp; Large-Repeat Collections:</strong> Hardbound catalogs accommodate wide sheet dimensions and interleaved room-scene photography prints.
          </li>
          <li>
            <strong>Design Studio Shelf Libraries:</strong> Rigid spines with clear foil-stamped titles stand upright in architectural and interior design libraries.
          </li>
        </ul>
      </div>
    ),
  },
  {
    id: 'preparing-fabric-rolls-for-sample-production',
    title: 'Pre-Production Checklist: Preparing Fabric Rolls & SKU Lists for Sample Assembly',
    excerpt:
      'How to organize fabric yardage, shade sequences, barcode data, and cover artwork dielines for smooth OEM sample coordination.',
    author: 'SamplingHub Technical Desk',
    date: 'November 2026',
    readTime: '5 min read',
    category: 'Production Planning',
    tag: 'Order Coordination',
    metaDescription:
      'Checklist for preparing fabric rolls, shade sequences, SKU labels, and cover dielines before custom sample book production.',
    keywords: ['fabric sample production checklist', 'swatch book preparation', 'textile sampling workflow'],
    content: (
      <div className="space-y-6">
        <p className="text-lg font-semibold text-navy">
          Well-structured pre-production inputs streamline technical prototyping, prevent shade sequence errors, and ensure uniform swatch presentation across your entire batch.
        </p>

        <h2 className="text-2xl font-extrabold text-navy pt-4">1. Master Shade Sequence &amp; SKU Sheet</h2>
        <p>
          Provide a numbered master spreadsheet listing each pattern name, shade code, fabric composition, width, GSM, and exact mounting position (e.g., Page 1 / Step 1 through Step 24).
        </p>

        <h2 className="text-2xl font-extrabold text-navy pt-4">2. Roll Labelling &amp; Face-Side Identification</h2>
        <p>
          Clearly tag each incoming fabric roll or cut piece with its corresponding shade number and indicate the face side and warp direction—especially for reversible weaves, satins, or directional prints.
        </p>

        <h2 className="text-2xl font-extrabold text-navy pt-4">3. Artwork &amp; Specification Sign-Off</h2>
        <p>
          Before bulk cutting and cover fabrication commence, review the structural dieline proof to confirm spine width, front cover logo placement, and back-cover specification tables.
        </p>
      </div>
    ),
  },
];

const BlogHub: React.FC<BlogHubProps> = ({ onSelectPost, onQuoteClick }) => {
  const [selectedCategory, setSelectedCategory] = useState('All');

  const categories = ['All', 'Specification Guides', 'Product Formats', 'Production Planning'];

  const filteredPosts =
    selectedCategory === 'All'
      ? BLOG_POSTS
      : BLOG_POSTS.filter((p) => p.category === selectedCategory);

  return (
    <div className="pt-28 pb-24 bg-softgray min-h-screen">
      {/* Header */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-14 text-center">
        <span className="text-gold font-bold text-xs uppercase tracking-[0.25em] mb-3 block">
          SamplingHub B2B Resource Hub
        </span>
        <h1 className="text-3xl md:text-5xl font-extrabold text-navy mb-4 leading-tight">
          Textile Sampling &amp; Presentation Guides
        </h1>
        <p className="text-gray-600 text-base max-w-2xl mx-auto">
          Technical references on fabric sample book construction, waterfall hanger layouts, cover branding options, and pre-production specification planning.
        </p>
      </section>

      {/* Category Filter */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-10">
        <div className="flex flex-wrap justify-center gap-2">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-5 py-2.5 rounded-full text-xs font-bold uppercase tracking-widest transition-all ${
                selectedCategory === cat
                  ? 'bg-navy text-gold-light shadow'
                  : 'bg-white text-gray-600 hover:bg-gray-100 border border-gray-200'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </section>

      {/* Blog Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-20">
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
          {filteredPosts.map((post) => (
            <BlogCard key={post.id} post={post} onSelect={onSelectPost} />
          ))}
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-navy rounded-2xl p-8 sm:p-12 text-white text-center shadow-xl">
          <span className="text-gold-light font-bold text-xs uppercase tracking-widest mb-2 block">
            Custom Project Scoping
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold mb-4">
            Need Help Specifying Your Next Sample Collection?
          </h2>
          <p className="text-gray-300 text-sm max-w-xl mx-auto mb-8 leading-relaxed">
            Contact our Thane-Bhiwandi coordination desk to discuss structural formats, cover finishes, and project-specific quotations.
          </p>
          <button
            onClick={onQuoteClick}
            className="bg-gold hover:bg-gold/90 text-white font-bold px-8 py-4 rounded-lg text-xs uppercase tracking-wider shadow-md transition-all"
          >
            Request Custom Quotation
          </button>
        </div>
      </section>
    </div>
  );
};

export default BlogHub;
