import React, { useState, useEffect } from 'react';

interface LeadCaptureModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialType: 'quote' | 'sample' | 'download';
}

const LeadCaptureModal: React.FC<LeadCaptureModalProps> = ({ isOpen, onClose, initialType }) => {
  const [formType, setFormType] = useState(initialType);
  const [submitted, setSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [refId, setRefId] = useState('');

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [company, setCompany] = useState('');
  const [country, setCountry] = useState('India');
  const [quantity, setQuantity] = useState('Project-Specific Quotation');
  const [productCategory, setProductCategory] = useState('Wallpaper Sample Books');

  useEffect(() => {
    setFormType(initialType);
    setSubmitted(false);
    setErrorMessage('');
    setRefId('');
  }, [initialType, isOpen]);

  if (!isOpen) return null;

  const triggerSpecSheetDownload = () => {
    const specContent = `====================================================================
SAMPLINGHUB (DIGITEX STUDIO) — B2B TECHNICAL SPECIFICATION GUIDE
====================================================================
Registered Office: 402, 4th Floor, Swojas House, Near Rambaug Lane No. 4,
Kalyan Road, Bhiwandi - 421302, Dist. Thane, Maharashtra, India
Phone / WhatsApp: +91 9004962871 | Email: digitex.studio@gmail.com
Website: https://www.samplinghub.world
Established: 2011

ABOUT SAMPLINGHUB (DIGITEX STUDIO)
--------------------------------------------------------------------
SamplingHub (Digitex Studio) is an India-based OEM fabric sampling
solutions provider specialising in customised fabric sample books,
swatch cards, waterfall hangers, sample headers and textile
presentation systems. We manage the complete customer order through
specialised manufacturing partners, with centralised product
development, production coordination, quality inspection and
finished-product supply.

CORE PRESENTATION FORMATS
--------------------------------------------------------------------
1. Wallpaper Sample Books & Wallcovering Catalogs
   - Binding: Concealed screw-post or heavy-duty hardbound spine
   - Cover Options: Matte/Gloss lamination, linen cloth, PU leatherette, foil stamping

2. Hardbound Upholstery Fabric Swatch Books
   - Binding: Reinforced library-style hardbound spine or screw-post construction
   - Swatch Edge: Precision pinked (zig-zag) or overlocked edges per fabric weave

3. Curtain & Drapery Sample Albums
   - Format: Oversized drop format to display true fabric drape and light filtration
   - Hardware: Brass or nickel screw-post binding with individual shade header tags

4. Waterfall Swatch Hangers & Stepped Cards
   - Layout: Single-header, bi-fold, or tri-fold stepped cascade presentation
   - Hardware: Integrated metal hook, cord handle, or die-cut hand grip

5. Fabric Hanger Swatch Headers
   - Format: Rigid board header card with metal hook hardware for showroom racks
   - Options: Double-sided branding, barcode/spec tables, and screw-fastened grip

6. Portable Ring Swatch Sets
   - Hardware: Snap-lock metal ring with reinforced eyelet grommets on each swatch
   - Identification: Individual printed specification backing labels or top header tag

7. Mounted Fabric Sample Cards & Storyboard Folders
   - Format: Flat A4/A3 cards or bi-fold architectural folders
   - Mounting: Die-cut window mounts or precision surface-tipped swatches

QUOTATION & ORDER COORDINATION
--------------------------------------------------------------------
- Pricing & MOQ: Custom-quoted per project based on format dimensions,
  board weight, cover material, swatch count, and order volume.
- Production Schedule: Confirmed at quotation stage based on technical
  specification and prototype sign-off.
====================================================================`;

    const blob = new Blob([specContent], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'SamplingHub_B2B_Technical_Spec_Sheet.txt';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrorMessage('');

    const payload = {
      fullName,
      companyName: company,
      email,
      phone,
      exportMarket: country,
      productType: productCategory,
      quantity,
      specifications:
        formType === 'quote'
          ? 'Modal - Custom Quote'
          : formType === 'sample'
            ? 'Modal - Sample Pack'
            : 'Modal - Spec Sheet Download',
      source:
        formType === 'download' ? 'Catalog Download' : formType === 'sample' ? 'Sample Pack Request' : 'Quote Modal',
    };

    // Server-side persistence is the only system of record. Fail closed: no success state,
    // no reference ID and no download unless the server confirms a durable record.
    try {
      const res = await fetch('/api/rfq/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const json = await res.json().catch(() => ({}));

      if (!res.ok || !json?.success || !json?.rfq?.id) {
        setErrorMessage(
          (typeof json?.error === 'string' && json.error) ||
            'We could not record your request right now. Please contact our export desk on WhatsApp at +91 90049 62871 or email digitex.studio@gmail.com.'
        );
        return;
      }

      setRefId(String(json.rfq.id));

      if (formType === 'download') {
        triggerSpecSheetDownload();
      }

      setSubmitted(true);
    } catch {
      setErrorMessage(
        'Network error: we could not reach the request service. Please contact our export desk on WhatsApp at +91 90049 62871 or email digitex.studio@gmail.com.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleWhatsAppDirect = () => {
    const text = encodeURIComponent(
      `Hello SamplingHub, I would like to discuss ${productCategory} for ${company || 'our company'} (${email || 'email not provided'}).`
    );
    window.open(`https://wa.me/919004962871?text=${text}`, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-navy/85 backdrop-blur-md">
      <div className="bg-white w-full max-w-xl rounded-2xl shadow-2xl overflow-hidden relative border border-gray-200">
        {/* Close Button */}
        <button
          onClick={onClose}
          aria-label="Close modal"
          className="absolute top-5 right-5 text-gray-400 hover:text-navy transition-colors p-2 z-10"
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>

        {!submitted ? (
          <div className="p-6 sm:p-10">
            {/* Switcher Tabs */}
            <div className="flex bg-softgray p-1 rounded-xl mb-6 w-fit">
              <button
                type="button"
                onClick={() => setFormType('quote')}
                className={`px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-all ${
                  formType === 'quote' ? 'bg-navy text-white shadow' : 'text-gray-600 hover:text-navy'
                }`}
              >
                Custom Quote
              </button>
              <button
                type="button"
                onClick={() => setFormType('sample')}
                className={`px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-all ${
                  formType === 'sample' ? 'bg-navy text-white shadow' : 'text-gray-600 hover:text-navy'
                }`}
              >
                Sample Pack
              </button>
              <button
                type="button"
                onClick={() => setFormType('download')}
                className={`px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-all ${
                  formType === 'download' ? 'bg-navy text-white shadow' : 'text-gray-600 hover:text-navy'
                }`}
              >
                Spec Sheet
              </button>
            </div>

            <div className="mb-6">
              <h3 className="text-2xl font-extrabold text-navy mb-1.5">
                {formType === 'quote' && 'Request a Custom B2B Quotation'}
                {formType === 'sample' && 'Order a Reference Sample Evaluation Pack'}
                {formType === 'download' && 'Download B2B Technical Specification Sheet'}
              </h3>
              <p className="text-gray-600 text-xs sm:text-sm">
                {formType === 'quote' &&
                  'Share your project requirements and our Thane-Bhiwandi coordination desk will prepare a tailored specification quote.'}
                {formType === 'sample' &&
                  'Evaluate our binding construction, cover finishes, and pinking quality before confirming your custom production run.'}
                {formType === 'download' &&
                  'Get instant access to our technical specification guide covering formats, materials, and order coordination.'}
              </p>
            </div>

            {errorMessage && (
              <div role="alert" className="bg-red-50 border border-red-200 rounded-xl p-4 mb-4 space-y-3">
                <p className="text-red-800 font-bold text-xs uppercase tracking-wider">Request Not Recorded</p>
                <p className="text-red-700 text-xs leading-relaxed">{errorMessage}</p>
                <button
                  type="button"
                  onClick={handleWhatsAppDirect}
                  className="w-full bg-[#25D366] text-white font-bold py-3 px-4 rounded-lg text-xs uppercase tracking-wider"
                >
                  Contact Export Desk on WhatsApp (+91 90049 62871)
                </button>
              </div>
            )}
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
                    placeholder="e.g. Rajesh Sharma"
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
                    placeholder="Textile Mill / Furnishing Brand"
                    className="w-full px-3.5 py-2.5 bg-softgray border border-gray-200 rounded-lg focus:outline-none focus:border-gold text-sm"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-bold text-navy uppercase tracking-wider mb-1">
                    Work Email *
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
                    placeholder="+91 / Country Code"
                    className="w-full px-3.5 py-2.5 bg-softgray border border-gray-200 rounded-lg focus:outline-none focus:border-gold text-sm"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-bold text-navy uppercase tracking-wider mb-1">
                    Primary Product Format
                  </label>
                  <select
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
                    Country / Region
                  </label>
                  <select
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-softgray border border-gray-200 rounded-lg focus:outline-none focus:border-gold text-sm"
                  >
                    <option>India</option>
                    <option>United Arab Emirates (UAE)</option>
                    <option>United Kingdom</option>
                    <option>European Union (Germany / Italy / France)</option>
                    <option>United States / Canada</option>
                    <option>Saudi Arabia / GCC</option>
                    <option>Other International Market</option>
                  </select>
                </div>
              </div>

              {formType !== 'download' && (
                <div>
                  <label className="block text-[11px] font-bold text-navy uppercase tracking-wider mb-1">
                    Estimated Batch Volume
                  </label>
                  <select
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
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3.5 bg-gold hover:bg-gold/90 disabled:opacity-60 text-navy font-bold rounded-lg shadow-md transition-all uppercase tracking-wider text-xs mt-2"
              >
                {isSubmitting && 'Submitting Request...'}
                {!isSubmitting && formType === 'quote' && 'Submit RFQ Inquiry'}
                {!isSubmitting && formType === 'sample' && 'Request Reference Sample Pack'}
                {!isSubmitting && formType === 'download' && 'Download Technical Spec Sheet'}
              </button>
            </form>
          </div>
        ) : (
          <div className="p-10 text-center space-y-5">
            <div className="w-16 h-16 bg-teal/10 text-teal rounded-full flex items-center justify-center mx-auto">
              <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <h3 className="text-2xl font-extrabold text-navy">
              {formType === 'download' ? 'Specification Sheet Downloaded' : 'RFQ Logged Successfully'}
            </h3>
            <p className="text-gray-600 text-sm max-w-md mx-auto leading-relaxed">
              Thank you, <span className="font-bold text-navy">{fullName}</span>. Your request for{' '}
              <span className="font-bold text-navy">{company}</span> has been recorded. Our B2B coordination desk will review your project specifications and respond via email or WhatsApp.{refId && <span className="block mt-3 font-mono text-xs text-gray-500">Reference: {refId}</span>}
            </p>
            <div className="pt-2 flex flex-col sm:flex-row gap-3 justify-center">
              <a
                href={`https://wa.me/919004962871?text=${encodeURIComponent(
                  `Hi SamplingHub, I just submitted an inquiry (${fullName} - ${company}) for ${productCategory}.`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="px-6 py-3 bg-[#25D366] text-white font-bold rounded-lg text-xs uppercase tracking-wider"
              >
                Message on WhatsApp
              </a>
              <button
                onClick={onClose}
                className="px-6 py-3 bg-navy text-white font-bold rounded-lg text-xs uppercase tracking-wider"
              >
                Back to Website
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default LeadCaptureModal;
