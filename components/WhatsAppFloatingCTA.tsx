import React, { useState } from 'react';

const WhatsAppFloatingCTA: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const phoneNumber = '919004962871';
  const defaultMessage = encodeURIComponent(
    "Hello SamplingHub! I'm interested in a custom B2B quotation for fabric sample books / swatch formats."
  );

  return (
    <div className="fixed bottom-8 right-8 z-[90] flex flex-col items-end">
      {isOpen && (
        <div className="mb-4 w-72 bg-white rounded-3xl shadow-2xl border border-gray-100 overflow-hidden animate-in slide-in-from-bottom-5 duration-300">
          <div className="bg-[#075E54] p-6 text-white">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-gold rounded-full flex items-center justify-center font-black text-navy text-xs">
                SH
              </div>
              <div>
                <p className="font-bold text-sm">SamplingHub Coordination Desk</p>
                <p className="text-[10px] opacity-80">B2B Export &amp; Sampling Inquiries</p>
              </div>
            </div>
          </div>
          <div className="p-6 bg-[#ECE5DD] space-y-4">
            <div className="bg-white p-3 rounded-2xl rounded-tl-none shadow-sm text-xs text-charcoal leading-relaxed">
              Hi there! Looking for a custom B2B quotation or specification guidance for fabric sample books or waterfall hangers?
            </div>
            <p className="text-[9px] text-gray-500 text-center font-bold uppercase tracking-widest">
              Custom project quotations &amp; specification review
            </p>
          </div>
          <div className="p-4 bg-white">
            <a
              href={`https://wa.me/${phoneNumber}?text=${defaultMessage}`}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-3 bg-[#25D366] text-white font-black rounded-xl text-center text-xs uppercase tracking-widest flex items-center justify-center space-x-2 shadow-lg hover:brightness-105 transition-all"
            >
              <span>Start WhatsApp Chat</span>
              <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                <path d="M12.031 6.172c-3.181 0-5.767 2.586-5.768 5.766-.001 1.298.38 2.27 1.019 3.287l-.582 2.128 2.182-.573c.978.58 1.911.928 3.145.929 3.178 0 5.767-2.587 5.768-5.766.001-3.187-2.575-5.77-5.764-5.771zm3.392 8.244c-.144.405-.837.774-1.17.824-.299.045-.677.063-1.092-.069-.252-.08-.575-.187-.988-.365-1.739-.751-2.874-2.502-2.961-2.617-.087-.116-.708-.94-.708-1.793s.448-1.273.607-1.446c.159-.173.346-.217.462-.217l.332.006c.106.005.249-.04.39.298.144.347.491 1.2.534 1.287.043.087.072.188.014.304-.058.116-.087.188-.173.289l-.26.304c-.087.086-.177.18-.076.354.101.174.449.741.964 1.201.662.591 1.221.774 1.394.86s.274.072.376-.043c.101-.116.433-.506.549-.68.116-.173.231-.145.39-.087s1.011.477 1.184.564.289.13.332.202c.045.072.045.419-.1.824z" />
              </svg>
            </a>
          </div>
        </div>
      )}

      <button
        onClick={() => setIsOpen(!isOpen)}
        aria-label="Contact on WhatsApp"
        className="w-16 h-16 bg-[#25D366] text-white rounded-full shadow-2xl flex items-center justify-center hover:scale-110 transition-transform active:scale-95 group relative"
      >
        <span className="absolute -top-2 -left-2 bg-red-500 text-white text-[9px] font-black px-2 py-0.5 rounded-full animate-bounce shadow-md">
          1
        </span>
        {isOpen ? (
          <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12" />
          </svg>
        ) : (
          <svg className="w-9 h-9 fill-current" viewBox="0 0 24 24">
            <path d="M12.031 6.172c-3.181 0-5.767 2.586-5.768 5.766-.001 1.298.38 2.27 1.019 3.287l-.582 2.128 2.182-.573c.978.58 1.911.928 3.145.929 3.178 0 5.767-2.587 5.768-5.766.001-3.187-2.575-5.77-5.764-5.771zm3.392 8.244c-.144.405-.837.774-1.17.824-.299.045-.677.063-1.092-.069-.252-.08-.575-.187-.988-.365-1.739-.751-2.874-2.502-2.961-2.617-.087-.116-.708-.94-.708-1.793s.448-1.273.607-1.446c.159-.173.346-.217.462-.217l.332.006c.106.005.249-.04.39.298.144.347.491 1.2.534 1.287.043.087.072.188.014.304-.058.116-.087.188-.173.289l-.26.304c-.087.086-.177.18-.076.354.101.174.449.741.964 1.201.662.591 1.221.774 1.394.86s.274.072.376-.043c.101-.116.433-.506.549-.68.116-.173.231-.145.39-.087s1.011.477 1.184.564.289.13.332.202c.045.072.045.419-.1.824z" />
          </svg>
        )}
      </button>
    </div>
  );
};

export default WhatsAppFloatingCTA;
