import React, { useState, useMemo, useEffect } from 'react';
import {
  Calculator,
  Printer,
  RotateCcw,
  ChevronDown,
  ChevronUp,
  Lock,
  LogOut,
  CheckCircle2,
  AlertTriangle,
  Scissors,
  Layers,
  Ruler,
  ArrowRight,
} from 'lucide-react';
import { ViewState, VIEW_TO_PATH, handleSpaLinkClick } from '../App.tsx';
import {
  calculateFabricConsumption,
  DEFAULT_CALCULATOR_INPUT,
  type FabricCalculatorInput,
  type DimensionUnit,
  type CuttingMode,
  type SwatchDimensionMode,
} from '../utils/fabricCalculatorEngine.ts';
import FabricCuttingDiagram from './FabricCuttingDiagram.tsx';

interface AccessState {
  loading: boolean;
  accessAllowed: boolean;
  mode: string;
  requiresAuth: boolean;
  authenticated: boolean;
  daysRemaining: number | null;
  launchDate: string | null;
  reason: string;
  authConfigured: boolean;
  user: {
    id: string;
    email: string;
    fullName?: string;
    company?: string;
    country?: string;
  } | null;
}

interface FabricConsumptionCalculatorPageProps {
  onNavigate: (view: ViewState) => void;
  onQuoteClick: () => void;
}

const DEFAULT_ACCESS_STATE: AccessState = {
  loading: true,
  accessAllowed: true,
  mode: 'open_unconfigured',
  requiresAuth: false,
  authenticated: false,
  daysRemaining: null,
  launchDate: null,
  reason: '',
  authConfigured: false,
  user: null,
};

function parseNum(val: string, fallback = 0): number {
  if (val.trim() === '') return fallback;
  const n = Number(val);
  return Number.isFinite(n) ? n : fallback;
}

const FabricConsumptionCalculatorPage: React.FC<FabricConsumptionCalculatorPageProps> = ({
  onNavigate,
  onQuoteClick,
}) => {
  const [input, setInput] = useState<FabricCalculatorInput>(DEFAULT_CALCULATOR_INPUT);
  const [showAdvancedDetails, setShowAdvancedDetails] = useState<boolean>(false);
  const [access, setAccess] = useState<AccessState>(DEFAULT_ACCESS_STATE);

  // Customer registration / login form state (only used when auth_required after 30-day window)
  const [authTab, setAuthTab] = useState<'register' | 'login'>('register');
  const [fullName, setFullName] = useState('');
  const [company, setCompany] = useState('');
  const [country, setCountry] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authSubmitting, setAuthSubmitting] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authMessage, setAuthMessage] = useState<string | null>(null);

  const fetchAccessStatus = async () => {
    try {
      const res = await fetch('/api/tools/calculator-access', {
        credentials: 'same-origin',
        cache: 'no-store',
      });
      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        // Static Vite dev preview without serverless function runtime
        setAccess({ ...DEFAULT_ACCESS_STATE, loading: false });
        return;
      }
      const data = await res.json();
      setAccess({
        loading: false,
        accessAllowed: Boolean(data.accessAllowed),
        mode: String(data.mode || 'open_unconfigured'),
        requiresAuth: Boolean(data.requiresAuth),
        authenticated: Boolean(data.authenticated),
        daysRemaining: typeof data.daysRemaining === 'number' ? data.daysRemaining : null,
        launchDate: data.launchDate || null,
        reason: String(data.reason || ''),
        authConfigured: Boolean(data.authConfigured),
        user: data.user || null,
      });
    } catch {
      setAccess({ ...DEFAULT_ACCESS_STATE, loading: false });
    }
  };

  useEffect(() => {
    fetchAccessStatus();
  }, []);

  const result = useMemo(() => calculateFabricConsumption(input), [input]);

  const updateField = <K extends keyof FabricCalculatorInput>(
    key: K,
    value: FabricCalculatorInput[K]
  ) => {
    setInput((prev) => ({ ...prev, [key]: value }));
  };

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthMessage(null);
    setAuthSubmitting(true);

    try {
      const body =
        authTab === 'register'
          ? { action: 'register', fullName, company, country, email, password }
          : { action: 'login', email, password };

      const res = await fetch('/api/tools/auth', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setAuthError(data.error || 'Authentication failed. Please check your details.');
      } else if (data.emailConfirmationRequired) {
        setAuthMessage(
          data.message || 'Account created. Please confirm your email address and then sign in.'
        );
        setAuthTab('login');
      } else {
        setPassword('');
        await fetchAccessStatus();
      }
    } catch {
      setAuthError('Network error while contacting authentication service.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleLogout = async () => {
    try {
      await fetch('/api/tools/auth', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'logout' }),
      });
    } catch {
      // Ignore network error on logout
    }
    await fetchAccessStatus();
  };

  const handlePrintPlan = () => {
    if (typeof window !== 'undefined') {
      window.print();
    }
  };

  const active = result.selectedResult;
  const printDate = new Date().toLocaleDateString('en-GB', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });

  return (
    <div className="pt-28 pb-20 bg-softgray min-h-screen calculator-print-root">
      {/* Print-Only Header */}
      <div className="hidden print:block mb-6 pb-4 border-b-2 border-navy">
        <div className="flex justify-between items-start">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-gold">
              SamplingHub (Digitex Studio) • www.samplinghub.world
            </p>
            <h2 className="text-2xl font-extrabold text-navy mt-1">
              Fabric Consumption &amp; Cutting Layout Plan
            </h2>
          </div>
          <div className="text-right text-xs text-charcoal">
            <p className="font-semibold">Date: {printDate}</p>
            <p>Planning Estimate Only</p>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Page Header */}
        <header className="mb-8 print:hidden">
          <nav aria-label="Breadcrumb" className="text-xs text-charcoal/70 mb-3 flex items-center gap-2">
            <a
              href={VIEW_TO_PATH['home']}
              onClick={(e) => handleSpaLinkClick(e, 'home', onNavigate)}
              className="hover:text-gold font-medium"
            >
              Home
            </a>
            <span>/</span>
            <span className="text-navy font-semibold">Fabric Consumption Calculator</span>
          </nav>

          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-3xl">
              <span className="inline-flex items-center gap-1.5 bg-navy text-gold-light text-[11px] font-bold uppercase tracking-widest px-3 py-1 rounded-full mb-3">
                <Calculator className="w-3.5 h-3.5" />
                Free Textile Manufacturing Tool by SamplingHub
              </span>
              <h1 className="text-3xl md:text-4xl font-extrabold text-navy tracking-tight">
                Fabric Consumption Calculator for Sample Books
              </h1>
              <p className="text-charcoal/80 text-sm md:text-base leading-relaxed mt-3">
                Calculate fabric requirements for sample books, swatch cards, upholstery swatch
                collections, and curtain fabric albums. Compare vertical and horizontal cutting
                layouts, roll-width utilization, and practical purchase quantities with a live
                proportional cutting diagram.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {access.authenticated && access.user && (
                <div className="flex items-center gap-2 bg-white border border-gray-200 rounded-lg px-3 py-2 text-xs">
                  <span className="text-charcoal/80 font-medium">
                    {access.user.fullName || access.user.email}
                  </span>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="text-navy hover:text-gold font-bold inline-flex items-center gap-1 ml-1"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    Sign out
                  </button>
                </div>
              )}

              <button
                type="button"
                onClick={() => setInput(DEFAULT_CALCULATOR_INPUT)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-gray-300 bg-white text-charcoal hover:border-navy hover:text-navy text-xs font-bold transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset Defaults
              </button>

              {access.accessAllowed && (
                <button
                  type="button"
                  onClick={handlePrintPlan}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-navy text-white hover:bg-navy/90 text-xs font-bold shadow-sm transition-colors"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Print / Save as PDF Cutting Plan
                </button>
              )}
            </div>
          </div>

          {/* Access Policy Status Banner */}
          {!access.loading && access.mode === 'open_free_window' && access.daysRemaining !== null && (
            <div className="mt-4 bg-teal/10 border border-teal/30 rounded-xl px-4 py-2.5 text-xs text-navy flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-teal shrink-0" />
              <span>
                <strong>Free Open Access:</strong> {access.daysRemaining} day
                {access.daysRemaining === 1 ? '' : 's'} remaining in the 30-day open launch window.
                Afterward, the tool remains 100% free with a quick account sign-in.
              </span>
            </div>
          )}
        </header>

        {/* Server-Enforced Registration / Login Gate (only after 30-day launch window when unauthenticated) */}
        {!access.loading && !access.accessAllowed ? (
          <section className="max-w-lg mx-auto bg-white rounded-2xl shadow-md border border-gray-200 p-6 md:p-8 my-8">
            <div className="flex items-center gap-2 text-navy mb-2">
              <Lock className="w-5 h-5 text-gold" />
              <h2 className="text-xl font-extrabold">Free Account Required to Continue</h2>
            </div>
            <p className="text-sm text-charcoal/80 mb-5 leading-relaxed">
              The 30-day open launch period has concluded. The SamplingHub Fabric Consumption
              Calculator remains <strong>100% free forever</strong> — no subscription or payment is
              required. Register or sign in to access the workspace.
            </p>

            <div className="flex border-b border-gray-200 mb-5">
              <button
                type="button"
                onClick={() => {
                  setAuthTab('register');
                  setAuthError(null);
                }}
                className={`flex-1 py-2.5 text-xs font-bold uppercase tracking-wider border-b-2 transition-colors ${
                  authTab === 'register'
                    ? 'border-gold text-navy'
                    : 'border-transparent text-charcoal/60 hover:text-navy'
                }`}
              >
                Free Registration
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthTab('login');
                  setAuthError(null);
                }}
                className={`flex-1 py-2.5 text-xs font-bold uppercase tracking-wider border-b-2 transition-colors ${
                  authTab === 'login'
                    ? 'border-gold text-navy'
                    : 'border-transparent text-charcoal/60 hover:text-navy'
                }`}
              >
                Sign In
              </button>
            </div>

            {authError && (
              <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
                {authError}
              </div>
            )}
            {authMessage && (
              <div className="mb-4 p-3 rounded-lg bg-teal/10 border border-teal/30 text-xs text-navy">
                {authMessage}
              </div>
            )}

            <form onSubmit={handleAuthSubmit} className="space-y-4">
              {authTab === 'register' && (
                <>
                  <div>
                    <label className="block text-xs font-bold text-navy mb-1">Full Name</label>
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Your full name"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:border-navy"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-navy mb-1">Company Name</label>
                    <input
                      type="text"
                      required
                      value={company}
                      onChange={(e) => setCompany(e.target.value)}
                      placeholder="Textile mill, editor, or brand"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:border-navy"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-navy mb-1">Country</label>
                    <input
                      type="text"
                      required
                      value={country}
                      onChange={(e) => setCountry(e.target.value)}
                      placeholder="e.g., India, United Kingdom, UAE, USA"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:border-navy"
                    />
                  </div>
                </>
              )}

              <div>
                <label className="block text-xs font-bold text-navy mb-1">Business Email</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@company.com"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:border-navy"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-navy mb-1">Password</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 8 characters"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:border-navy"
                />
              </div>

              <button
                type="submit"
                disabled={authSubmitting}
                className="w-full bg-navy hover:bg-navy/90 disabled:opacity-60 text-white font-bold py-3 rounded-lg text-xs uppercase tracking-wider transition-colors"
              >
                {authSubmitting
                  ? 'Please wait…'
                  : authTab === 'register'
                    ? 'Create Free Account & Unlock Calculator'
                    : 'Sign In to Calculator'}
              </button>
            </form>
          </section>
        ) : (
          /* Main Calculator Workspace */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* LEFT COLUMN: Structured Input Form */}
            <div className="lg:col-span-5 space-y-5">
              {/* SECTION 1 — FABRIC */}
              <section className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5">
                <div className="flex items-center justify-between mb-4 pb-2 border-b border-gray-100">
                  <h2 className="text-sm font-extrabold text-navy uppercase tracking-wider flex items-center gap-2">
                    <Ruler className="w-4 h-4 text-gold" />
                    1. Fabric Roll Specifications
                  </h2>
                  <select
                    aria-label="Fabric roll measurement unit"
                    value={input.rollWidthUnit}
                    onChange={(e) => updateField('rollWidthUnit', e.target.value as DimensionUnit)}
                    className="text-xs font-bold border border-gray-300 rounded-md px-2 py-1 text-navy bg-softgray"
                  >
                    <option value="mm">mm</option>
                    <option value="cm">cm</option>
                    <option value="in">inches</option>
                    <option value="m">metres</option>
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="calc-roll-width" className="block text-xs font-semibold text-charcoal mb-1">
                      Nominal Roll Width ({input.rollWidthUnit})
                    </label>
                    <input
                      id="calc-roll-width"
                      type="number"
                      min="1"
                      step="any"
                      value={input.rollWidth}
                      onChange={(e) => updateField('rollWidth', parseNum(e.target.value, 0))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm font-medium focus:outline-none focus:border-navy"
                    />
                  </div>

                  <div>
                    <label htmlFor="calc-usable-width" className="block text-xs font-semibold text-charcoal mb-1">
                      Usable Width Override ({input.rollWidthUnit})
                    </label>
                    <input
                      id="calc-usable-width"
                      type="number"
                      min="0"
                      step="any"
                      placeholder="Auto from selvedges"
                      value={input.usableWidthOverride ?? ''}
                      onChange={(e) =>
                        updateField(
                          'usableWidthOverride',
                          e.target.value.trim() === '' ? null : parseNum(e.target.value, 0)
                        )
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:border-navy"
                    />
                  </div>

                  <div>
                    <label htmlFor="calc-left-selvedge" className="block text-xs font-semibold text-charcoal mb-1">
                      Left Selvedge (mm)
                    </label>
                    <input
                      id="calc-left-selvedge"
                      type="number"
                      min="0"
                      step="1"
                      value={input.leftSelvedgeMm}
                      onChange={(e) => updateField('leftSelvedgeMm', parseNum(e.target.value, 0))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:border-navy"
                    />
                  </div>

                  <div>
                    <label htmlFor="calc-right-selvedge" className="block text-xs font-semibold text-charcoal mb-1">
                      Right Selvedge (mm)
                    </label>
                    <input
                      id="calc-right-selvedge"
                      type="number"
                      min="0"
                      step="1"
                      value={input.rightSelvedgeMm}
                      onChange={(e) => updateField('rightSelvedgeMm', parseNum(e.target.value, 0))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:border-navy"
                    />
                  </div>

                  <div>
                    <label htmlFor="calc-edge-waste" className="block text-xs font-semibold text-charcoal mb-1">
                      Additional Edge Waste (mm)
                    </label>
                    <input
                      id="calc-edge-waste"
                      type="number"
                      min="0"
                      step="1"
                      value={input.additionalEdgeAllowanceMm}
                      onChange={(e) =>
                        updateField('additionalEdgeAllowanceMm', parseNum(e.target.value, 0))
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:border-navy"
                    />
                  </div>

                  <div>
                    <label htmlFor="calc-cutting-gap" className="block text-xs font-semibold text-charcoal mb-1">
                      Cutting Gap / Kerf (mm)
                    </label>
                    <input
                      id="calc-cutting-gap"
                      type="number"
                      min="0"
                      step="0.5"
                      value={input.cuttingGapMm}
                      onChange={(e) => updateField('cuttingGapMm', parseNum(e.target.value, 0))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:border-navy"
                    />
                  </div>
                </div>

                <div className="mt-3 pt-2.5 border-t border-gray-100 flex justify-between text-xs text-charcoal/80">
                  <span>Normalized Roll Width: <strong>{result.normalized.rollWidthMm} mm</strong></span>
                  <span className="text-teal font-bold">
                    Usable Width: {result.normalized.usableWidthMm} mm
                  </span>
                </div>
              </section>

              {/* SECTION 2 — SWATCH */}
              <section className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5">
                <div className="flex items-center justify-between mb-4 pb-2 border-b border-gray-100">
                  <h2 className="text-sm font-extrabold text-navy uppercase tracking-wider flex items-center gap-2">
                    <Scissors className="w-4 h-4 text-gold" />
                    2. Swatch Specifications
                  </h2>
                  <select
                    aria-label="Swatch dimension unit"
                    value={input.swatchUnit}
                    onChange={(e) => updateField('swatchUnit', e.target.value as DimensionUnit)}
                    className="text-xs font-bold border border-gray-300 rounded-md px-2 py-1 text-navy bg-softgray"
                  >
                    <option value="mm">mm</option>
                    <option value="cm">cm</option>
                    <option value="in">inches</option>
                    <option value="m">metres</option>
                  </select>
                </div>

                {/* Dimension Mode Toggle */}
                <div className="mb-3">
                  <span className="block text-xs font-semibold text-charcoal mb-1.5">
                    Dimension Input Mode
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    {(['finished', 'cutting'] as SwatchDimensionMode[]).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => updateField('swatchDimensionMode', m)}
                        className={`py-2 px-3 rounded-lg text-xs font-bold border transition-colors ${
                          input.swatchDimensionMode === m
                            ? 'bg-navy text-white border-navy'
                            : 'bg-softgray text-charcoal border-gray-200 hover:border-navy'
                        }`}
                      >
                        {m === 'finished' ? 'Finished Swatch Size' : 'Cutting Size Directly'}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="calc-swatch-width" className="block text-xs font-semibold text-charcoal mb-1">
                      Swatch Width ({input.swatchUnit})
                    </label>
                    <input
                      id="calc-swatch-width"
                      type="number"
                      min="1"
                      step="any"
                      value={input.swatchWidth}
                      onChange={(e) => updateField('swatchWidth', parseNum(e.target.value, 0))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm font-medium focus:outline-none focus:border-navy"
                    />
                  </div>

                  <div>
                    <label htmlFor="calc-swatch-height" className="block text-xs font-semibold text-charcoal mb-1">
                      Swatch Height ({input.swatchUnit})
                    </label>
                    <input
                      id="calc-swatch-height"
                      type="number"
                      min="1"
                      step="any"
                      value={input.swatchHeight}
                      onChange={(e) => updateField('swatchHeight', parseNum(e.target.value, 0))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm font-medium focus:outline-none focus:border-navy"
                    />
                  </div>

                  <div>
                    <label htmlFor="calc-cutting-allowance" className="block text-xs font-semibold text-charcoal mb-1">
                      Cutting Allowance (mm/axis)
                    </label>
                    <input
                      id="calc-cutting-allowance"
                      type="number"
                      min="0"
                      step="1"
                      value={input.cuttingAllowanceMm}
                      onChange={(e) =>
                        updateField('cuttingAllowanceMm', parseNum(e.target.value, 0))
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:border-navy"
                    />
                  </div>

                  <div>
                    <label htmlFor="calc-finishing-allowance" className="block text-xs font-semibold text-charcoal mb-1">
                      Finishing / Turn-In (mm/axis)
                    </label>
                    <input
                      id="calc-finishing-allowance"
                      type="number"
                      min="0"
                      step="1"
                      value={input.finishingAllowanceMm}
                      onChange={(e) =>
                        updateField('finishingAllowanceMm', parseNum(e.target.value, 0))
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:border-navy"
                    />
                  </div>
                </div>

                <div className="mt-3 pt-2.5 border-t border-gray-100 flex flex-wrap justify-between gap-2 text-xs text-charcoal/80">
                  <span>
                    Finished: <strong>{result.normalized.finishedWidthMm} × {result.normalized.finishedHeightMm} mm</strong>
                  </span>
                  <span className="text-navy font-bold">
                    Cutting Size: {result.normalized.cuttingWidthMm} × {result.normalized.cuttingHeightMm} mm
                  </span>
                </div>
              </section>

              {/* SECTION 3 — PRODUCTION */}
              <section className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5">
                <div className="mb-4 pb-2 border-b border-gray-100">
                  <h2 className="text-sm font-extrabold text-navy uppercase tracking-wider flex items-center gap-2">
                    <Layers className="w-4 h-4 text-gold" />
                    3. Production Specifications
                  </h2>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="calc-books" className="block text-xs font-semibold text-charcoal mb-1">
                      Book Quantity
                    </label>
                    <input
                      id="calc-books"
                      type="number"
                      min="1"
                      step="1"
                      value={input.books}
                      onChange={(e) => updateField('books', parseNum(e.target.value, 0))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm font-medium focus:outline-none focus:border-navy"
                    />
                  </div>

                  <div>
                    <label htmlFor="calc-designs" className="block text-xs font-semibold text-charcoal mb-1">
                      Number of Designs / Colours
                    </label>
                    <input
                      id="calc-designs"
                      type="number"
                      min="1"
                      step="1"
                      value={input.designs}
                      onChange={(e) => updateField('designs', parseNum(e.target.value, 0))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm font-medium focus:outline-none focus:border-navy"
                    />
                  </div>

                  <div>
                    <label htmlFor="calc-swatches-per-book" className="block text-xs font-semibold text-charcoal mb-1">
                      Swatches / Design / Book
                    </label>
                    <input
                      id="calc-swatches-per-book"
                      type="number"
                      min="1"
                      step="1"
                      value={input.swatchesPerDesignPerBook}
                      onChange={(e) =>
                        updateField('swatchesPerDesignPerBook', parseNum(e.target.value, 0))
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:border-navy"
                    />
                  </div>

                  <div>
                    <label htmlFor="calc-overrun" className="block text-xs font-semibold text-charcoal mb-1">
                      Production Overrun (%)
                    </label>
                    <input
                      id="calc-overrun"
                      type="number"
                      min="0"
                      max="200"
                      step="0.5"
                      value={input.productionOverrunPct}
                      onChange={(e) =>
                        updateField('productionOverrunPct', parseNum(e.target.value, 0))
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:border-navy"
                    />
                  </div>

                  <div>
                    <label htmlFor="calc-defect" className="block text-xs font-semibold text-charcoal mb-1">
                      Fabric Defect Allowance (%)
                    </label>
                    <input
                      id="calc-defect"
                      type="number"
                      min="0"
                      max="100"
                      step="0.5"
                      value={input.defectAllowancePct}
                      onChange={(e) =>
                        updateField('defectAllowancePct', parseNum(e.target.value, 0))
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:border-navy"
                    />
                  </div>

                  <div>
                    <label htmlFor="calc-rounding" className="block text-xs font-semibold text-charcoal mb-1">
                      Purchase Rounding (m)
                    </label>
                    <select
                      id="calc-rounding"
                      value={input.purchaseRoundingIncrementM}
                      onChange={(e) =>
                        updateField('purchaseRoundingIncrementM', parseNum(e.target.value, 0))
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white focus:outline-none focus:border-navy"
                    >
                      <option value={0}>Exact (no rounding)</option>
                      <option value={0.5}>0.5 metre</option>
                      <option value={1}>1.0 metre</option>
                      <option value={5}>5.0 metres</option>
                    </select>
                  </div>

                  <div className="col-span-2">
                    <label htmlFor="calc-fabric-price" className="block text-xs font-semibold text-charcoal mb-1">
                      Optional Fabric Price per Linear Metre (Estimate)
                    </label>
                    <input
                      id="calc-fabric-price"
                      type="number"
                      min="0"
                      step="any"
                      placeholder="Leave blank to hide cost estimate"
                      value={input.fabricPricePerMetre ?? ''}
                      onChange={(e) =>
                        updateField(
                          'fabricPricePerMetre',
                          e.target.value.trim() === '' ? null : parseNum(e.target.value, 0)
                        )
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:border-navy"
                    />
                  </div>
                </div>
              </section>

              {/* SECTION 4 — CUTTING METHOD */}
              <section className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5 print:hidden">
                <h2 className="text-sm font-extrabold text-navy uppercase tracking-wider mb-3">
                  4. Cutting Orientation Mode
                </h2>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {(
                    [
                      { id: 'auto', label: 'Auto' },
                      { id: 'compare', label: 'Compare' },
                      { id: 'vertical', label: 'Vertical' },
                      { id: 'horizontal', label: 'Horizontal' },
                    ] as { id: CuttingMode; label: string }[]
                  ).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => updateField('cuttingMode', item.id)}
                      className={`py-2 px-3 rounded-lg text-xs font-bold border transition-colors ${
                        input.cuttingMode === item.id
                          ? 'bg-gold text-white border-gold'
                          : 'bg-softgray text-charcoal border-gray-200 hover:border-navy'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
                <p className="text-xs text-charcoal/70 mt-2.5">{result.comparisonSummary}</p>
              </section>
            </div>

            {/* RIGHT COLUMN: Results Dashboard & Interactive SVG Cutting Diagram */}
            <div className="lg:col-span-7 space-y-6">
              {/* Validation Errors */}
              {result.errors.length > 0 && (
                <div className="bg-red-50 border border-red-200 rounded-xl p-4">
                  <div className="flex items-center gap-2 text-red-800 font-bold text-sm mb-1">
                    <AlertTriangle className="w-4 h-4" />
                    Input Validation Required
                  </div>
                  <ul className="list-disc pl-5 text-xs text-red-700 space-y-1">
                    {result.errors.map((err, i) => (
                      <li key={i}>{err}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Warnings */}
              {result.valid && result.warnings.length > 0 && (
                <div className="bg-amber-50 border border-amber-200 rounded-xl p-3.5 text-xs text-amber-900 space-y-1">
                  {result.warnings.map((w, i) => (
                    <p key={i}>• {w}</p>
                  ))}
                </div>
              )}

              {/* SECTION 5 — RESULTS DASHBOARD */}
              {result.valid && active && active.feasible && (
                <>
                  {/* Top KPI Summary Cards */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="bg-navy text-white rounded-2xl p-5 shadow-sm">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-gold-light">
                        Recommended Purchase
                      </p>
                      <p className="text-3xl font-extrabold mt-1">
                        {active.recommendedPurchaseMetres.toFixed(2)}{' '}
                        <span className="text-base font-semibold text-gray-300">m</span>
                      </p>
                      <p className="text-xs text-gray-300 mt-1.5">
                        Practical: {active.practicalTotalLinearMetres.toFixed(2)} m • Theoretical:{' '}
                        {active.theoreticalTotalLinearMetres.toFixed(2)} m
                      </p>
                    </div>

                    <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-teal">
                        Fabric Utilization
                      </p>
                      <p className="text-3xl font-extrabold text-navy mt-1">
                        {active.fabricUtilizationPct.toFixed(1)}%
                      </p>
                      <p className="text-xs text-charcoal/75 mt-1.5">
                        Waste: {active.wastePct.toFixed(1)}% ({active.geometricWasteAreaM2.toFixed(2)} m²)
                      </p>
                    </div>

                    <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-gold">
                        Cutting Layout
                      </p>
                      <p className="text-3xl font-extrabold text-navy mt-1">
                        {active.swatchesPerRow}{' '}
                        <span className="text-sm font-semibold text-charcoal/70">across</span>
                      </p>
                      <p className="text-xs text-charcoal/75 mt-1.5">
                        {active.rowsPerDesign} rows/design • {active.totalRows.toLocaleString()} total rows
                      </p>
                    </div>
                  </div>

                  {/* Interactive 2D SVG Cutting Diagram */}
                  <FabricCuttingDiagram
                    mode={input.cuttingMode}
                    vertical={result.vertical}
                    horizontal={result.horizontal}
                    selectedOrientation={result.selectedOrientation}
                    recommendedOrientation={result.recommendedOrientation}
                    onSelectOrientation={(ori) => updateField('cuttingMode', ori)}
                  />

                  {/* Side-by-Side Orientation Comparison Table */}
                  <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
                    <div className="px-5 py-3.5 bg-softgray border-b border-gray-200 flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-xs font-extrabold text-navy uppercase tracking-wider">
                        {result.recommendationLabel}
                      </h3>
                      <span className="text-xs font-semibold text-teal">
                        {result.comparisonSummary}
                      </span>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs text-left">
                        <thead className="bg-gray-50 text-charcoal/80 border-b border-gray-200">
                          <tr>
                            <th className="px-4 py-2.5 font-bold">Metric</th>
                            <th className="px-4 py-2.5 font-bold">
                              Vertical {result.recommendedOrientation === 'vertical' ? '★' : ''}
                            </th>
                            <th className="px-4 py-2.5 font-bold">
                              Horizontal (90°) {result.recommendedOrientation === 'horizontal' ? '★' : ''}
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                          <tr>
                            <td className="px-4 py-2.5 font-medium text-charcoal">Swatches per Row</td>
                            <td className="px-4 py-2.5 font-semibold text-navy">
                              {result.vertical.feasible ? result.vertical.swatchesPerRow : 'Infeasible'}
                            </td>
                            <td className="px-4 py-2.5 font-semibold text-navy">
                              {result.horizontal.feasible ? result.horizontal.swatchesPerRow : 'Infeasible'}
                            </td>
                          </tr>
                          <tr>
                            <td className="px-4 py-2.5 font-medium text-charcoal">Rows per Design / Total Rows</td>
                            <td className="px-4 py-2.5">
                              {result.vertical.feasible
                                ? `${result.vertical.rowsPerDesign} / ${result.vertical.totalRows.toLocaleString()}`
                                : '—'}
                            </td>
                            <td className="px-4 py-2.5">
                              {result.horizontal.feasible
                                ? `${result.horizontal.rowsPerDesign} / ${result.horizontal.totalRows.toLocaleString()}`
                                : '—'}
                            </td>
                          </tr>
                          <tr>
                            <td className="px-4 py-2.5 font-medium text-charcoal">Remaining Unused Width</td>
                            <td className="px-4 py-2.5">
                              {result.vertical.feasible ? `${result.vertical.remainingWidthMm} mm` : '—'}
                            </td>
                            <td className="px-4 py-2.5">
                              {result.horizontal.feasible ? `${result.horizontal.remainingWidthMm} mm` : '—'}
                            </td>
                          </tr>
                          <tr>
                            <td className="px-4 py-2.5 font-medium text-charcoal">Theoretical Consumption</td>
                            <td className="px-4 py-2.5">
                              {result.vertical.feasible
                                ? `${result.vertical.theoreticalTotalLinearMetres.toFixed(2)} m`
                                : '—'}
                            </td>
                            <td className="px-4 py-2.5">
                              {result.horizontal.feasible
                                ? `${result.horizontal.theoreticalTotalLinearMetres.toFixed(2)} m`
                                : '—'}
                            </td>
                          </tr>
                          <tr className="bg-softgray/60 font-bold">
                            <td className="px-4 py-2.5 text-navy">Practical Consumption</td>
                            <td className="px-4 py-2.5 text-navy">
                              {result.vertical.feasible
                                ? `${result.vertical.practicalTotalLinearMetres.toFixed(2)} m`
                                : '—'}
                            </td>
                            <td className="px-4 py-2.5 text-navy">
                              {result.horizontal.feasible
                                ? `${result.horizontal.practicalTotalLinearMetres.toFixed(2)} m`
                                : '—'}
                            </td>
                          </tr>
                          <tr>
                            <td className="px-4 py-2.5 font-medium text-charcoal">Fabric Utilization</td>
                            <td className="px-4 py-2.5 text-teal font-semibold">
                              {result.vertical.feasible
                                ? `${result.vertical.fabricUtilizationPct.toFixed(1)}%`
                                : '—'}
                            </td>
                            <td className="px-4 py-2.5 text-teal font-semibold">
                              {result.horizontal.feasible
                                ? `${result.horizontal.fabricUtilizationPct.toFixed(1)}%`
                                : '—'}
                            </td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Detailed Breakdown Cards */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm space-y-2 text-xs">
                      <h3 className="text-xs font-extrabold text-navy uppercase tracking-wider pb-2 border-b border-gray-100">
                        Fabric Requirement Breakdown
                      </h3>
                      <div className="flex justify-between">
                        <span className="text-charcoal/80">Total Books / Designs</span>
                        <span className="font-bold text-navy">
                          {result.totalBooks.toLocaleString()} books × {result.totalDesigns} designs
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-charcoal/80">Total Swatches Required</span>
                        <span className="font-bold text-navy">
                          {result.totalSwatches.toLocaleString()} ({result.swatchesPerDesign}/design)
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-charcoal/80">Length Consumed per Design</span>
                        <span className="font-bold text-navy">
                          {active.lengthPerDesignM.toFixed(3)} m ({active.lengthPerDesignMm} mm)
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-charcoal/80">Linear Metres per Book</span>
                        <span className="font-bold text-navy">
                          {active.linearMetresPerBook.toFixed(3)} m/book
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-charcoal/80">Total Cutting Strips</span>
                        <span className="font-bold text-navy">
                          {active.totalCuttingStrips.toLocaleString()} strips
                        </span>
                      </div>
                    </div>

                    <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm space-y-2 text-xs">
                      <h3 className="text-xs font-extrabold text-navy uppercase tracking-wider pb-2 border-b border-gray-100">
                        Purchase &amp; Waste Breakdown
                      </h3>
                      <div className="flex justify-between">
                        <span className="text-charcoal/80">Theoretical Minimum</span>
                        <span className="font-semibold text-navy">
                          {active.theoreticalTotalLinearMetres.toFixed(2)} m
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-charcoal/80">Production Overrun ({input.productionOverrunPct}%)</span>
                        <span className="font-semibold text-navy">
                          +{active.overrunAdditionalMetres.toFixed(2)} m
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-charcoal/80">Defect Allowance ({input.defectAllowancePct}%)</span>
                        <span className="font-semibold text-navy">
                          +{active.defectAllowanceMetres.toFixed(2)} m
                        </span>
                      </div>
                      <div className="flex justify-between pt-1.5 border-t border-gray-100">
                        <span className="font-bold text-navy">Recommended Purchase</span>
                        <span className="font-extrabold text-teal">
                          {active.recommendedPurchaseMetres.toFixed(2)} m
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-charcoal/80">Usable Area / Swatch Area</span>
                        <span className="font-semibold text-navy">
                          {active.usableFabricAreaM2.toFixed(2)} m² / {active.netSwatchAreaM2.toFixed(2)} m²
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Optional Fabric Cost Estimate Card */}
                  {active.estimatedTotalFabricCost !== null && (
                    <div className="bg-white rounded-2xl border border-gold/40 p-5 shadow-sm">
                      <div className="flex items-center justify-between mb-3 pb-2 border-b border-gray-100">
                        <h3 className="text-xs font-extrabold text-navy uppercase tracking-wider">
                          Optional Fabric Cost Estimate
                        </h3>
                        <span className="text-[11px] font-semibold text-gold-dark">
                          Planning Estimate Only
                        </span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                        <div>
                          <p className="text-charcoal/70">Estimated Total Fabric Cost</p>
                          <p className="text-lg font-extrabold text-navy mt-0.5">
                            {active.estimatedTotalFabricCost.toLocaleString(undefined, {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2,
                            })}
                          </p>
                        </div>
                        <div>
                          <p className="text-charcoal/70">Estimated Cost per Book</p>
                          <p className="text-lg font-extrabold text-navy mt-0.5">
                            {active.estimatedCostPerBook?.toFixed(2)}
                          </p>
                        </div>
                        <div>
                          <p className="text-charcoal/70">Estimated Cost per Swatch</p>
                          <p className="text-lg font-extrabold text-navy mt-0.5">
                            {active.estimatedCostPerSwatch?.toFixed(4)}
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Expandable Technical Assumptions */}
                  <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setShowAdvancedDetails((v) => !v)}
                      className="w-full px-5 py-3.5 flex items-center justify-between text-xs font-extrabold text-navy uppercase tracking-wider hover:bg-softgray transition-colors"
                    >
                      <span>Calculation Assumptions &amp; Formula Transparency</span>
                      {showAdvancedDetails ? (
                        <ChevronUp className="w-4 h-4 text-gold" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-gold" />
                      )}
                    </button>
                    {showAdvancedDetails && (
                      <div className="px-5 pb-5 pt-2 border-t border-gray-100 text-xs text-charcoal/80 space-y-2">
                        {result.assumptions.map((line, idx) => (
                          <p key={idx}>• {line}</p>
                        ))}
                        <p className="pt-2 text-charcoal/70 italic">
                          Practical purchase quantities are typically higher than theoretical
                          minimums because fabric rolls include non-usable selvedges, blade kerf,
                          per-design row rounding, production overruns, and fabric defect allowances.
                        </p>
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        )}

        {/* Phase 14: Subtle B2B Conversion CTA */}
        <section className="mt-14 bg-navy text-white rounded-2xl p-8 md:p-10 shadow-md print:hidden">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-widest text-gold-light mb-2">
                SamplingHub OEM Production Coordination • Established 2011
              </p>
              <h2 className="text-2xl md:text-3xl font-extrabold">
                Need professionally manufactured fabric sample books?
              </h2>
              <p className="text-gray-300 text-sm mt-2 leading-relaxed">
                From upholstery swatch books and curtain fabric albums to stepped waterfall cards
                and ring swatch sets, SamplingHub coordinates product development, cutting,
                mounting, quality inspection, and export dispatch.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-3 shrink-0">
              <button
                type="button"
                onClick={onQuoteClick}
                className="bg-gold hover:bg-gold/90 text-white font-bold px-6 py-3.5 rounded-lg text-xs uppercase tracking-wider transition-colors shadow-sm"
              >
                Request Custom Sample Book Manufacturing
              </button>
              <a
                href={VIEW_TO_PATH['products-overview']}
                onClick={(e) => handleSpaLinkClick(e, 'products-overview', onNavigate)}
                className="inline-flex items-center justify-center gap-1.5 bg-white/10 hover:bg-white/20 text-white border border-white/20 font-bold px-6 py-3.5 rounded-lg text-xs uppercase tracking-wider transition-colors"
              >
                Explore Sample Book Products
                <ArrowRight className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        </section>

        {/* Phase 11: SEO Explanatory Content & Internal Links */}
        <section className="mt-12 bg-white rounded-2xl border border-gray-200 p-6 md:p-8 print:hidden">
          <h2 className="text-xl font-extrabold text-navy mb-4">
            How Fabric Sample Book Consumption &amp; Cutting Layouts Work
          </h2>
          <div className="grid md:grid-cols-2 gap-6 text-sm text-charcoal/80 leading-relaxed">
            <div className="space-y-3">
              <p>
                Planning fabric consumption for a multi-design sample collection requires evaluating
                each fabric roll separately. Unlike single-fabric garment runs, a 50-design swatch
                book collection uses 50 distinct rolls—meaning cutting rows must be rounded up per
                design rather than pooled across the entire order.
              </p>
              <p>
                Usable roll width is determined after deducting left and right selvedges and any
                unusable edge margin. Comparing vertical and horizontal swatch orientation across
                that usable width frequently uncovers material savings for non-directional plain
                weaves, while directional upholstery and drapery patterns should remain aligned to
                the warp grain.
              </p>
            </div>
            <div className="space-y-3">
              <p>
                Always separate finished swatch dimensions from cutting dimensions. Adding cutting
                and finishing allowances explicitly ensures pinked, overlocked, or turned-in edges
                do not cause unexpected fabric shortages during production.
              </p>
              <div className="pt-2">
                <p className="text-xs font-bold uppercase tracking-wider text-navy mb-2">
                  Explore Related Fabric Sampling Formats
                </p>
                <div className="flex flex-wrap gap-2 text-xs">
                  <a
                    href={VIEW_TO_PATH['product-upholstery']}
                    onClick={(e) => handleSpaLinkClick(e, 'product-upholstery', onNavigate)}
                    className="px-3 py-1.5 rounded-lg bg-softgray border border-gray-200 text-navy hover:border-gold font-semibold"
                  >
                    Upholstery Swatch Books
                  </a>
                  <a
                    href={VIEW_TO_PATH['product-curtain']}
                    onClick={(e) => handleSpaLinkClick(e, 'product-curtain', onNavigate)}
                    className="px-3 py-1.5 rounded-lg bg-softgray border border-gray-200 text-navy hover:border-gold font-semibold"
                  >
                    Curtain Fabric Books
                  </a>
                  <a
                    href={VIEW_TO_PATH['product-waterfall']}
                    onClick={(e) => handleSpaLinkClick(e, 'product-waterfall', onNavigate)}
                    className="px-3 py-1.5 rounded-lg bg-softgray border border-gray-200 text-navy hover:border-gold font-semibold"
                  >
                    Waterfall Swatch Cards
                  </a>
                  <a
                    href={VIEW_TO_PATH['product-sample-cards']}
                    onClick={(e) => handleSpaLinkClick(e, 'product-sample-cards', onNavigate)}
                    className="px-3 py-1.5 rounded-lg bg-softgray border border-gray-200 text-navy hover:border-gold font-semibold"
                  >
                    Fabric Sample Cards
                  </a>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};

export default FabricConsumptionCalculatorPage;
