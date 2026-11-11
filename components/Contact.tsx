import React, { useState } from 'react';
import { useRFQ } from '../hooks/useRFQ.ts';
import VideoPhotoRFQ, { RFQAttachment } from './VideoPhotoRFQ.tsx';

interface ContactProps {
  isCompact?: boolean;
}

const Contact: React.FC<ContactProps> = ({ isCompact = false }) => {
  const { submitRFQ, loading, success, error, submittedRfqId, resetStatus } = useRFQ();
  const [attachments, setAttachments] = useState<RFQAttachment[]>([]);

  const [fullName, setFullName] = useState('');
  const [company, setCompany] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [country, setCountry] = useState('India');
  const [productCategory, setProductCategory] = useState('Wallpaper Sample Books');
  const [quantity, setQuantity] = useState('Project-Specific Quotation');
  const [notes, setNotes] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Fail-closed: the confirmation screen is driven exclusively by the `success` flag from useRFQ,
    // which is only set after the server confirms a durable record.
    await submitRFQ({
      fullName,
      companyName: company,
      email,
      phone,
      exportMarket: country,
      productType: productCategory,
      quantity,
      specifications: notes,
      source: 'Website RFQ Form',
      attachments: attachments.map((a) => ({
        id: a.id,
        name: a.name,
        type: a.type,
        sizeFormatted: a.sizeFormatted,
        file: a.file,
      })),
    });
  };

  const errorBanner = error ? (
    <div role="alert" className="p-4 bg-red-50 border border-red-200 rounded-xl text-left space-y-2">
      <p className="text-red-800 font-bold text-xs uppercase tracking-wider">Inquiry Not Recorded</p>
      <p className="text-red-700 text-xs leading-relaxed">{error}</p>
      <a
        href={`https://wa.me/919004962871?text=${encodeURIComponent(
          `Hello SamplingHub, I would like to discuss ${productCategory} for ${company || 'our company'}.`
        )}`}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-block bg-[#25D366] text-navy px-4 py-2 rounded-lg font-bold text-[11px] uppercase tracking-wider"
      >
        Contact Export Desk on WhatsApp
      </a>
    </div>
  ) : null;

  if (success) {
    return (
      <div className="bg-white rounded-2xl p-8 sm:p-10 text-center border border-gray-200 shadow-lg">
        <div className="w-16 h-16 bg-teal/10 text-teal rounded-full flex items-center justify-center mx-auto mb-5">
          <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <h3 className="text-2xl font-extrabold text-navy mb-2">B2B Inquiry Received</h3>
        <p className="text-gray-600 text-sm mb-6 leading-relaxed">
          Thank you, <span className="font-bold text-navy">{fullName}</span>. Our Thane-Bhiwandi coordination desk has received your specifications for <span className="font-bold text-navy">{company}</span> and will follow up with a tailored project quotation.{submittedRfqId && <span className="block mt-3 font-mono text-xs text-gray-500">Reference: {submittedRfqId}</span>}
        </p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <a
            href={`https://wa.me/919004962871?text=${encodeURIComponent(
              `Hello SamplingHub, following up on my RFQ for ${productCategory} (${company}).`
            )}`}
            target="_blank"
            rel="noopener noreferrer"
            className="bg-[#25D366] text-navy px-6 py-3 rounded-lg font-bold text-xs uppercase tracking-wider"
          >
            Connect on WhatsApp
          </a>
          <button
            onClick={() => {
              resetStatus();
              setNotes('');
              setAttachments([]);
            }}
            className="bg-navy text-white px-6 py-3 rounded-lg font-bold text-xs uppercase tracking-wider"
          >
            Submit Another Inquiry
          </button>
        </div>
      </div>
    );
  }

  if (isCompact) {
    return (
      <div className="bg-white rounded-2xl shadow-lg p-8 border border-gray-200">
        <h3 className="text-2xl font-extrabold text-navy mb-1">Request a Custom B2B Quote</h3>
        <p className="text-gray-500 text-xs mb-6">
          Share your format, swatch count, and branding requirements for a project-specific quotation.
        </p>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[11px] font-bold text-navy uppercase tracking-wider mb-1">
                Full Name *
              </label>
              <input
                required
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Your Name"
                className="w-full px-3.5 py-2.5 bg-softgray border border-gray-200 rounded-lg focus:outline-none focus:border-gold text-sm"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-navy uppercase tracking-wider mb-1">
                Company Name *
              </label>
              <input
                required
                type="text"
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                placeholder="Company / Mill Name"
                className="w-full px-3.5 py-2.5 bg-softgray border border-gray-200 rounded-lg focus:outline-none focus:border-gold text-sm"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[11px] font-bold text-navy uppercase tracking-wider mb-1">
                Business Email *
              </label>
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@company.com"
                className="w-full px-3.5 py-2.5 bg-softgray border border-gray-200 rounded-lg focus:outline-none focus:border-gold text-sm"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-navy uppercase tracking-wider mb-1">
                Phone / WhatsApp *
              </label>
              <input
                required
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 9004962871"
                className="w-full px-3.5 py-2.5 bg-softgray border border-gray-200 rounded-lg focus:outline-none focus:border-gold text-sm"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[11px] font-bold text-navy uppercase tracking-wider mb-1">
                Product Format
              </label>
              <select
                aria-label="Product Format"
                value={productCategory}
                onChange={(e) => setProductCategory(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-softgray border border-gray-200 rounded-lg focus:outline-none focus:border-gold text-sm"
              >
                <option>Wallpaper Sample Books</option>
                <option>Upholstery Swatch Books</option>
                <option>Waterfall Swatch Hangers</option>
                <option>Curtain &amp; Drapery Albums</option>
                <option>Fabric Hanger Headers</option>
                <option>Ring Swatch Sets</option>
                <option>Fabric Sample Storyboard Cards</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-navy uppercase tracking-wider mb-1">
                Batch Requirement
              </label>
              <select
                aria-label="Batch Requirement"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-softgray border border-gray-200 rounded-lg focus:outline-none focus:border-gold text-sm"
              >
                <option>Project-Specific Quotation</option>
                <option>Pilot / Boutique Collection Batch</option>
                <option>Standard Commercial Production Run</option>
                <option>Multi-Collection Rollout</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-navy uppercase tracking-wider mb-1">
              Project Specifications (Swatches per book, size, branding)
            </label>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. 35 upholstery fabrics per book, A4 landscape, foil-stamped linen cover..."
              className="w-full px-3.5 py-2.5 bg-softgray border border-gray-200 rounded-lg focus:outline-none focus:border-gold text-sm"
            />
          </div>

          {errorBanner}
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 bg-gold hover:bg-gold/90 text-white font-bold rounded-lg shadow transition-all uppercase tracking-wider text-xs"
          >
            {loading ? 'Submitting RFQ...' : 'Submit Custom Quote Request'}
          </button>
        </form>
      </div>
    );
  }

  return (
    <section className="py-16 bg-softgray">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white rounded-2xl shadow-xl overflow-hidden grid lg:grid-cols-12 border border-gray-200">
          {/* Left Column: Direct Coordination Info */}
          <div className="lg:col-span-5 bg-navy p-8 sm:p-12 text-white flex flex-col justify-between">
            <div>
              <span className="text-gold-light font-bold text-xs uppercase tracking-widest block mb-3">
                Thane-Bhiwandi Coordination Office
              </span>
              <h1 className="text-3xl font-extrabold mb-4 leading-tight">
                Discuss Your Custom Sampling Project
              </h1>
              <p className="text-gray-300 text-sm mb-8 leading-relaxed">
                Connect directly with our B2B coordination team in Bhiwandi, Maharashtra for technical specification reviews, prototype planning, and project quotations.
              </p>

              <div className="space-y-6">
                <div>
                  <h4 className="text-xs font-bold text-gold-light uppercase tracking-wider mb-1">
                    Registered Office Address
                  </h4>
                  <p className="text-sm text-gray-200 leading-relaxed">
                    Digitex Studio (SamplingHub)
                    <br />
                    402, 4th Floor, Swojas House, Near Rambaug Lane No. 4,
                    <br />
                    Kalyan Road, Bhiwandi - 421302, Dist. Thane, Maharashtra, India
                  </p>
                </div>

                <div>
                  <h4 className="text-xs font-bold text-gold-light uppercase tracking-wider mb-1">
                    Direct B2B Desk
                  </h4>
                  <p className="text-sm text-gray-200">Phone / WhatsApp: +91 9004962871</p>
                  <p className="text-sm text-gray-200">Email: digitex.studio@gmail.com</p>
                </div>

                <div>
                  <h4 className="text-xs font-bold text-gold-light uppercase tracking-wider mb-1">
                    Operating Hours
                  </h4>
                  <p className="text-sm text-gray-200">Monday – Saturday: 9:30 AM – 6:30 PM IST</p>
                </div>
              </div>
            </div>

            <div className="mt-10 pt-6 border-t border-white/10">
              <div className="grid grid-cols-2 gap-4 text-xs text-gray-300">
                <div>✓ GST Compliant B2B Billing</div>
                <div>✓ Export Documentation Support</div>
                <div>✓ Centralised Quality Inspection</div>
                <div>✓ Custom White-Label Branding</div>
              </div>
            </div>
          </div>

          {/* Right Column: Full RFQ Form */}
          <div className="lg:col-span-7 p-8 sm:p-12">
            <h2 className="text-2xl font-extrabold text-navy mb-2">Submit a Technical RFQ</h2>
            <p className="text-gray-500 text-sm mb-8">
              Provide your collection details below for a custom B2B quotation.
            </p>
            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="grid sm:grid-cols-2 gap-5">
                <div>
                  <label className="block text-xs font-bold text-navy uppercase tracking-wider mb-1.5">
                    Full Name *
                  </label>
                  <input
                    required
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Your Full Name"
                    className="w-full px-4 py-3 bg-softgray border border-gray-200 rounded-lg focus:outline-none focus:border-gold text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-navy uppercase tracking-wider mb-1.5">
                    Company / Mill Name *
                  </label>
                  <input
                    required
                    type="text"
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    placeholder="Organization Name"
                    className="w-full px-4 py-3 bg-softgray border border-gray-200 rounded-lg focus:outline-none focus:border-gold text-sm"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-5">
                <div>
                  <label className="block text-xs font-bold text-navy uppercase tracking-wider mb-1.5">
                    Work Email *
                  </label>
                  <input
                    required
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@company.com"
                    className="w-full px-4 py-3 bg-softgray border border-gray-200 rounded-lg focus:outline-none focus:border-gold text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-navy uppercase tracking-wider mb-1.5">
                    Phone / WhatsApp *
                  </label>
                  <input
                    required
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 / Country Code"
                    className="w-full px-4 py-3 bg-softgray border border-gray-200 rounded-lg focus:outline-none focus:border-gold text-sm"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-3 gap-5">
                <div>
                  <label className="block text-xs font-bold text-navy uppercase tracking-wider mb-1.5">
                    Product Format
                  </label>
                  <select
                aria-label="Product Format"
                    value={productCategory}
                    onChange={(e) => setProductCategory(e.target.value)}
                    className="w-full px-4 py-3 bg-softgray border border-gray-200 rounded-lg focus:outline-none focus:border-gold text-sm"
                  >
                    <option>Wallpaper Sample Books</option>
                    <option>Upholstery Swatch Books</option>
                    <option>Waterfall Swatch Hangers</option>
                    <option>Curtain &amp; Drapery Albums</option>
                    <option>Fabric Hanger Headers</option>
                    <option>Ring Swatch Sets</option>
                    <option>Fabric Sample Storyboard Cards</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-navy uppercase tracking-wider mb-1.5">
                    Batch Requirement
                  </label>
                  <select
                aria-label="Batch Requirement"
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    className="w-full px-4 py-3 bg-softgray border border-gray-200 rounded-lg focus:outline-none focus:border-gold text-sm"
                  >
                    <option>Project-Specific Quotation</option>
                    <option>Pilot / Boutique Collection Batch</option>
                    <option>Standard Commercial Production Run</option>
                    <option>Multi-Collection Rollout</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-navy uppercase tracking-wider mb-1.5">
                    Destination Country
                  </label>
                  <select
                aria-label="Destination Country"
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    className="w-full px-4 py-3 bg-softgray border border-gray-200 rounded-lg focus:outline-none focus:border-gold text-sm"
                  >
                    <option>India</option>
                    <option>United Arab Emirates (UAE)</option>
                    <option>United Kingdom</option>
                    <option>European Union</option>
                    <option>United States / Canada</option>
                    <option>Saudi Arabia / GCC</option>
                    <option>Other International</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-navy uppercase tracking-wider mb-1.5">
                  Project Specifications &amp; Notes
                </label>
                <textarea
                  rows={4}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Describe your fabric GSM/type, number of swatches per book/hanger, preferred dimensions, and cover branding requirements..."
                  className="w-full px-4 py-3 bg-softgray border border-gray-200 rounded-lg focus:outline-none focus:border-gold text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-navy uppercase tracking-wider mb-1.5">
                  Reference Photos or Video (Optional)
                </label>
                <VideoPhotoRFQ attachments={attachments} onChange={setAttachments} maxFiles={5} />
              </div>

              {errorBanner}

              <button
                type="submit"
                disabled={loading}
                className="w-full py-4 bg-gold hover:bg-gold/90 text-white font-bold rounded-lg shadow-md transition-all uppercase tracking-wider text-xs"
              >
                {loading ? 'Submitting RFQ...' : 'Send Custom Quotation Request'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Contact;
