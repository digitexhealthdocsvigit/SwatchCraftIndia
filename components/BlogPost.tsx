import React from 'react';

export interface BlogPostData {
  id: string;
  title: string;
  excerpt: string;
  content: React.ReactNode;
  author: string;
  date: string;
  readTime: string;
  category: string;
  tag: string;
  metaDescription: string;
  keywords: string[];
}

interface BlogPostProps {
  post: BlogPostData;
  onBack: () => void;
  onQuoteClick: () => void;
  onSelectRelated: (post: BlogPostData) => void;
}

const BlogPost: React.FC<BlogPostProps> = ({ post, onBack, onQuoteClick }) => {
  return (
    <div className="pt-28 pb-24 bg-white min-h-screen">
      {/* Breadcrumbs */}
      <div className="max-w-4xl mx-auto px-4 mb-8">
        <nav className="flex items-center space-x-2 text-xs font-bold uppercase tracking-widest text-gray-600">
          <button onClick={onBack} className="hover:text-gold transition-colors">
            Resource Hub
          </button>
          <span>/</span>
          <span className="text-gold">{post.category}</span>
          <span>/</span>
          <span className="text-navy truncate max-w-[200px] sm:max-w-xs">{post.title}</span>
        </nav>
      </div>

      {/* Article Header */}
      <header className="max-w-4xl mx-auto px-4 mb-12">
        <div className="inline-block bg-softgray text-teal font-bold text-[10px] px-3 py-1 rounded-full uppercase tracking-widest mb-4 border border-teal/20">
          {post.tag}
        </div>
        <h1 className="text-3xl md:text-5xl font-extrabold text-navy leading-tight mb-6">
          {post.title}
        </h1>
        <div className="flex flex-wrap items-center gap-6 text-gray-500 text-xs border-y border-gray-100 py-5">
          <div className="flex items-center space-x-3">
            <div className="w-9 h-9 bg-navy rounded-full flex items-center justify-center text-gold-light font-bold text-xs">
              SH
            </div>
            <div>
              <p className="text-navy font-bold">{post.author}</p>
              <p className="text-[10px] uppercase tracking-wider text-gray-600">
                SamplingHub (Digitex Studio)
              </p>
            </div>
          </div>
          <div className="flex items-center space-x-4 ml-auto">
            <span>Published: {post.date}</span>
            <span>•</span>
            <span className="bg-softgray px-3 py-1 rounded text-navy font-bold">{post.readTime}</span>
          </div>
        </div>
      </header>

      {/* Main Content Layout */}
      <div className="max-w-7xl mx-auto px-4 grid lg:grid-cols-12 gap-12">
        {/* Article Body */}
        <article className="lg:col-span-8 prose prose-slate max-w-none">
          <div className="bg-navy rounded-2xl p-8 mb-10 text-white border border-white/10">
            <p className="text-xs font-bold text-gold-light uppercase tracking-widest mb-2">
              B2B Specification Reference
            </p>
            <p className="text-sm text-gray-200 leading-relaxed m-0">{post.excerpt}</p>
          </div>

          <div className="text-charcoal leading-relaxed space-y-6 text-base">{post.content}</div>

          {/* Bottom Callout */}
          <div className="mt-14 p-8 sm:p-10 bg-navy rounded-2xl text-white relative overflow-hidden shadow-xl">
            <div className="relative z-10">
              <span className="text-gold-light font-bold text-xs uppercase tracking-widest mb-2 block">
                Project-Specific Consultation
              </span>
              <h3 className="text-2xl font-extrabold mb-3">
                Planning a Custom Swatch Book or Hanger Launch?
              </h3>
              <p className="text-gray-300 mb-6 max-w-xl text-sm leading-relaxed">
                Share your fabric count, preferred format dimensions, and branding requirements with our Thane-Bhiwandi coordination desk for a tailored quotation.
              </p>
              <div className="flex flex-wrap gap-4">
                <button
                  onClick={onQuoteClick}
                  className="px-7 py-3.5 bg-gold text-white font-bold rounded-lg uppercase tracking-wider text-xs hover:bg-gold/90 transition-all shadow-md"
                >
                  Request Custom Quotation
                </button>
                <button
                  onClick={onBack}
                  className="px-7 py-3.5 bg-white/10 text-white font-bold rounded-lg uppercase tracking-wider text-xs hover:bg-white/20 transition-all"
                >
                  Back to Resource Hub
                </button>
              </div>
            </div>
          </div>
        </article>

        {/* Sidebar */}
        <aside className="lg:col-span-4 space-y-8">
          <div className="bg-softgray p-7 rounded-2xl border border-gray-200 sticky top-28">
            <h4 className="font-extrabold text-navy uppercase tracking-widest text-xs mb-5 border-b border-gray-200 pb-3">
              B2B Specification Checklist
            </h4>
            <ul className="space-y-3 text-xs text-charcoal/80 mb-6">
              <li>• Define presentation format (book, waterfall hanger, ring set, or card)</li>
              <li>• Confirm swatch count and dimensions per unit</li>
              <li>• Specify fabric GSM and preferred edge cut (pinked vs straight)</li>
              <li>• Choose cover wrap material and foil/UV branding</li>
              <li>• Confirm target batch quantity and destination</li>
            </ul>

            <div className="p-5 bg-white rounded-xl border border-gray-200">
              <p className="text-xs font-bold text-navy mb-2">Need Technical Guidance?</p>
              <p className="text-xs text-gray-500 mb-4 leading-relaxed">
                Connect with our coordination team to review structural options for your textile range.
              </p>
              <button
                onClick={onQuoteClick}
                className="w-full py-3 bg-teal text-white font-bold rounded-lg text-xs uppercase tracking-widest shadow hover:bg-teal/90 transition-all"
              >
                Submit Project Specs
              </button>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
};

export default BlogPost;
