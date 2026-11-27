import React from 'react';

interface LegalPageProps {
  type: 'privacy' | 'terms';
  onBack: () => void;
}

const LegalPage: React.FC<LegalPageProps> = ({ type, onBack }) => {
  return (
    <div className="pt-32 pb-24 bg-white min-h-screen">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <a
          href="/"
          onClick={(e) => {
            if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
            e.preventDefault();
            onBack();
          }}
          className="mb-8 inline-flex items-center text-navy font-bold hover:text-gold transition-colors"
        >
          <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
          </svg>
          Back to Home
        </a>

        {type === 'privacy' ? (
          <div className="prose prose-slate max-w-none">
            <h1 className="text-4xl font-extrabold text-navy mb-8">Privacy Policy</h1>
            <p className="text-gray-500 mb-6 italic">Last Updated: November 2026</p>

            <section className="mb-8">
              <h2 className="text-2xl font-bold text-navy mb-4">1. Introduction</h2>
              <p className="text-gray-600 leading-relaxed">
                SamplingHub (Digitex Studio) (&ldquo;we,&rdquo; &ldquo;our,&rdquo; or &ldquo;us&rdquo;) respects the privacy of our B2B visitors, prospective buyers, and clients. This Privacy Policy describes how we collect, use, and handle business contact and project inquiry information submitted through <a href="https://www.samplinghub.world" className="text-teal underline">https://www.samplinghub.world</a> or shared directly with our coordination team.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-2xl font-bold text-navy mb-4">2. Information We Collect</h2>
              <p className="text-gray-600 leading-relaxed mb-4">
                When you submit a Request for Quote (RFQ), request a reference sample pack, or download a technical specification sheet, we collect the business information you voluntarily provide, including:
              </p>
              <ul className="list-disc pl-6 text-gray-600 space-y-2">
                <li>Contact person name and company/organization name</li>
                <li>Business email address and phone/WhatsApp number</li>
                <li>Country or region and preferred product format</li>
                <li>Project specifications, estimated batch requirements, and inquiry notes</li>
              </ul>
            </section>

            <section className="mb-8">
              <h2 className="text-2xl font-bold text-navy mb-4">3. How We Use Your Information</h2>
              <p className="text-gray-600 leading-relaxed">
                We use the information you submit solely for legitimate B2B commercial purposes: reviewing your project specifications, preparing custom quotations, coordinating sample development or production orders, issuing invoices and shipping documentation, and responding to your inquiries. We do not sell or rent your contact details to third-party marketers.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-2xl font-bold text-navy mb-4">4. Data Handling &amp; Access Controls</h2>
              <p className="text-gray-600 leading-relaxed">
                Inquiry records and project specifications are restricted to authorized personnel at SamplingHub (Digitex Studio) and, only where necessary to fulfill your order, shared on a need-to-know basis with our production or logistics partners. Client artwork, custom dielines, and unreleased textile collection layouts are treated as confidential business materials.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-2xl font-bold text-navy mb-4">5. Contact for Privacy Requests</h2>
              <p className="text-gray-600 leading-relaxed">
                To request an update or deletion of your business inquiry details, please contact SamplingHub (Digitex Studio) at <a href="mailto:digitex.studio@gmail.com" className="text-teal underline">digitex.studio@gmail.com</a> or call +91 9004962871.
              </p>
            </section>
          </div>
        ) : (
          <div className="prose prose-slate max-w-none">
            <h1 className="text-4xl font-extrabold text-navy mb-8">Terms of Service</h1>
            <p className="text-gray-500 mb-6 italic">Last Updated: November 2026</p>

            <section className="mb-8">
              <h2 className="text-2xl font-bold text-navy mb-4">1. Scope of B2B Services</h2>
              <p className="text-gray-600 leading-relaxed">
                SamplingHub (Digitex Studio) is an India-based OEM fabric sampling solutions provider specialising in customised fabric sample books, swatch cards, waterfall hangers, sample headers and textile presentation systems. We manage the complete customer order through specialised manufacturing partners, with centralised product development, production coordination, quality inspection and finished-product supply.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-2xl font-bold text-navy mb-4">2. Project Quotations &amp; Order Confirmation</h2>
              <p className="text-gray-600 leading-relaxed">
                All products coordinated by SamplingHub are custom-specified B2B items. Information displayed on this website is for general specification guidance and does not constitute a binding price offer. Unit pricing, recommended batch quantities, applicable taxes (GST), payment milestones, and estimated production schedules are confirmed in writing on each individual project quotation and proforma invoice.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-2xl font-bold text-navy mb-4">3. Artwork, Dielines &amp; Prototype Approval</h2>
              <p className="text-gray-600 leading-relaxed">
                Clients are responsible for verifying cover artwork, brand logos, text spelling, shade numbering, and technical specification tables on pre-production proofs prior to authorizing bulk production. Once final layout or prototype approval is signed off, material procurement and partner production are executed according to the approved specification.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-2xl font-bold text-navy mb-4">4. Client-Supplied Fabrics &amp; Materials</h2>
              <p className="text-gray-600 leading-relaxed">
                Where the client supplies fabric rolls or wallpaper stock for cutting and mounting, fabrics should be delivered clean, properly tagged by shade/SKU code, and free of weaving defects. Any specific handling instructions (such as face-side indication, nap direction, or pinking vs straight cutting preference) must be confirmed prior to cutting.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-2xl font-bold text-navy mb-4">5. Packing, Dispatch &amp; Governing Law</h2>
              <p className="text-gray-600 leading-relaxed">
                Shipping terms, freight responsibility, and transit insurance options are agreed upon in the written order confirmation. These Terms of Service are governed by the laws of India, with jurisdiction in Thane, Maharashtra.
              </p>
            </section>
          </div>
        )}
      </div>
    </div>
  );
};

export default LegalPage;
