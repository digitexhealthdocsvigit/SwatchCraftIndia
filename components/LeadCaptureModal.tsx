import React, { useState } from 'react';
import { saveRFQLocally } from '../hooks/useRFQ.ts';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  assetName: string;
}

const triggerSpecSheetDownload = (
  assetName: string,
  company: string,
  email: string,
  referenceId: string
) => {
  const content = [
    '====================================================================',
    'SAMPLINGHUB (DIGITEX STUDIO) — B2B TECHNICAL SPECIFICATION BRIEF',
    '====================================================================',
    `Reference ID    : ${referenceId}`,
    `Requested Asset : ${assetName}`,
    `Prepared For    : ${company} (${email})`,
    `Date Issued     : ${new Date().toISOString().slice(0, 10)}`,
    `Factory Address : Thane Bhiwandi, PIN: 421302, Maharashtra, India`,
    `Direct WhatsApp : +91 90049 62871`,
    `Factory Email   : digitex.studio@gmail.com`,
    `Website         : https://www.samplinghub.world/`,
    '--------------------------------------------------------------------',
    'CORE PRODUCT LINES & EXPORT SPECIFICATIONS:',
    '1. Custom Upholstery Swatch Books',
    '   - Target MOQ : 50 Books (custom pilot runs available)',
    '   - Board      : 2.5mm - 3.0mm high-density imported kappa board',
    '   - Finishes   : Gold/Silver foil stamping, blind debossing, spot UV',
    '   - Lead Time  : 21-28 days export dispatch after swatch receipt',
    '',
    '2. Curtain & Drapery Fabric Albums',
    '   - Target MOQ : 40 Albums',
    '   - Formats    : A3+ oversized portrait/landscape, concealed screw post',
    '   - Lead Time  : 21-28 days export dispatch after swatch receipt',
    '',
    '3. Waterfall Swatch Hangers & Showroom Hangers',
    '   - Target MOQ : 100 Hangers',
    '   - Hardware   : Chrome/Matte Black swivel hook or solid wood bar',
    '   - Lead Time  : 14-21 days export dispatch after swatch receipt',
    '',
    '4. Portable Ring Swatch Sets',
    '   - Target MOQ : 75-100 Sets',
    '   - Mechanism  : Heavy-duty 2-ring, 3-ring, or snap split-ring',
    '   - Lead Time  : 14-21 days export dispatch after swatch receipt',
    '',
    '5. Rigid Sample Cards & Memo Storyboards',
    '   - Target MOQ : 200 Cards',
    '   - Stock      : 350-400 GSM art card or 1.5mm rigid board',
    '   - Lead Time  : 14-21 days export dispatch after swatch receipt',
    '--------------------------------------------------------------------',
    'For custom dielines (PDF/AI) and physical sample kits, message our',
    'export desk on WhatsApp: https://wa.me/919004962871',
    '====================================================================',
  ].join('\r\n');

  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const safeSlug = assetName.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  a.href = url;
  a.download = `samplinghub-${safeSlug}-spec-sheet.txt`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 2000);
};

const LeadCaptureModal: React.FC<Props> = ({ isOpen, onClose, assetName }) => {
  const [status, setStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState('');
  const [email, setEmail] = useState('');
  const [company, setCompany] = useState('');
  const [generatedRefId, setGeneratedRefId] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus('submitting');
    setErrorMessage('');

    // 1. Submit to serverless persistent backend with fail-closed enforcement
    try {
      const res = await fetch('/api/rfq/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: company,
          companyName: company,
          email,
          productType: `Catalog Download: ${assetName}`,
          quantity: 'Custom Export Volume',
          exportMarket: 'International Export',
          specifications: `Requested technical asset download: ${assetName}`,
          source: 'Catalog Download',
        }),
      });

      if (!res.ok) {
        const errorJson = await res.json().catch(() => ({}));
        setErrorMessage(
          errorJson.error ||
            'Persistent lead storage is temporarily unconfigured. Please request specs on WhatsApp.'
        );
        setStatus('error');
        return; // Fail-closed
      }

      const json = await res.json();
      if (!json?.rfq?.id) {
        setErrorMessage('Verification failed. Please message our export desk directly.');
        setStatus('error');
        return; // Fail-closed
      }

      const refId = json.rfq.id;
      setGeneratedRefId(refId);

      // 2. Save locally only after genuine server persistence confirmation
      saveRFQLocally({
        id: refId,
        fullName: company,
        companyName: company,
        email,
        productType: `Catalog Download: ${assetName}`,
        quantity: 'Custom Export Volume',
        exportMarket: 'International Export',
        specifications: `Requested technical asset download: ${assetName}`,
        source: 'Catalog Download',
      });

      triggerSpecSheetDownload(assetName, company, email, refId);
      setStatus('success');

      setTimeout(() => {
        onClose();
        setStatus('idle');
        setEmail('');
        setCompany('');
        setGeneratedRefId('');
      }, 2500);
    } catch {
      setErrorMessage(
        'Network error reaching persistence backend. Please contact our export desk on WhatsApp: +91 90049 62871.'
      );
      setStatus('error');
    }
  };

  const handleWhatsAppDirect = () => {
    const text = encodeURIComponent(
      `Hello SamplingHub, I would like to receive the technical specification brief for ${assetName} for ${company || 'our company'} (${email || 'email not provided'}).`
    );
    window.open(`https://wa.me/919004962871?text=${text}`, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-navy/90 backdrop-blur-sm animate-fadeIn">
      <div className="bg-white rounded-[2.5rem] w-full max-w-lg overflow-hidden shadow-2xl relative">
        <button
          onClick={onClose}
          aria-label="Close modal"
          className="absolute top-6 right-6 text-gray-600 hover:text-navy transition-colors z-10"
        >
          <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>

        <div className="p-8 md:p-10">
          <div className="w-12 h-12 bg-gold/10 text-gold rounded-2xl flex items-center justify-center mb-6">
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
              />
            </svg>
          </div>

          <h3 className="text-2xl font-black text-navy mb-2 tracking-tight">Download Technical Specs</h3>
          <p className="text-gray-600 text-sm mb-6 leading-relaxed">
            Instant export specifications, material breakdowns, and engineering guidelines for{' '}
            <span className="font-bold text-navy">{assetName}</span>.
          </p>

          {status === 'success' && (
            <div className="bg-green-50 border border-green-200 rounded-2xl p-6 text-center space-y-2 animate-fadeIn">
              <div className="w-10 h-10 bg-green-500 text-white rounded-full flex items-center justify-center mx-auto mb-2">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <p className="text-green-800 font-bold text-sm">Download Verified!</p>
              <p className="text-green-600 text-xs">
                Your technical specification file is downloading now.
              </p>
              {generatedRefId && (
                <p className="text-gray-500 font-mono text-[11px] pt-1">Ref: {generatedRefId}</p>
              )}
            </div>
          )}

          {status === 'error' && (
            <div className="bg-red-50 border border-red-200 rounded-2xl p-6 text-left space-y-3 animate-fadeIn mb-4">
              <p className="text-red-800 font-bold text-xs uppercase tracking-wider">
                Registration Unavailable
              </p>
              <p className="text-red-700 text-xs leading-relaxed">{errorMessage}</p>
              <button
                type="button"
                onClick={handleWhatsAppDirect}
                className="w-full bg-[#25D366] hover:bg-[#20ba59] text-white font-bold py-3 px-4 rounded-xl text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all shadow-md"
              >
                <span>Request Specs via WhatsApp (+91 90049 62871)</span>
              </button>
            </div>
          )}

          {status !== 'success' && (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-black text-navy uppercase tracking-wider mb-2">
                  Company / Mill Name
                </label>
                <input
                  type="text"
                  required
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  placeholder="e.g. Acme Textile Studio Ltd"
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:border-gold text-navy text-sm font-medium transition-colors"
                />
              </div>

              <div>
                <label className="block text-xs font-black text-navy uppercase tracking-wider mb-2">
                  Official Work Email
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="procurement@acmetextile.com"
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:border-gold text-navy text-sm font-medium transition-colors"
                />
              </div>

              <button
                type="submit"
                disabled={status === 'submitting'}
                className="w-full bg-[#1e3a5f] hover:bg-[#0d7377] text-white font-black py-4 rounded-xl text-xs uppercase tracking-widest transition-all shadow-lg hover:shadow-xl disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {status === 'submitting' ? (
                  <span className="inline-block animate-spin mr-2">⟳</span>
                ) : null}
                {status === 'submitting' ? 'Verifying & Preparing...' : 'Download Brief & Specs'}
              </button>

              <p className="text-gray-600 text-[11px] text-center">
                Strict B2B Privacy • Direct WhatsApp Support: +91 90049 62871
              </p>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default LeadCaptureModal;
