import { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import {
  Percent,
  DollarSign,
  QrCode,
  Globe,
  Mail,
  Copy,
  Check,
  Download,
  AlertCircle,
  Upload,
  ExternalLink,
  ShieldCheck,
} from 'lucide-react';

export default function UtilitiesHubPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const activeTab = searchParams.get('tool') || 'qrcode';
  const [copiedKey, setCopiedKey] = useState(null);

  const switchTab = (id) => {
    setSearchParams({ tool: id });
  };

  const handleCopy = (key, text) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2500);
  };

  // -------------------------------------------------------------
  // Tool 1: QR Code Generator State
  // -------------------------------------------------------------
  const [qrText, setQrText] = useState('https://resumez.ai');
  const [qrSize, setQrSize] = useState(240);
  const [qrDarkColor, setQrDarkColor] = useState('#ef233c'); // Red accent

  // Simple, robust client-side QR generation using external standard SVG or data URL
  const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=${qrSize}x${qrSize}&data=${encodeURIComponent(
    qrText
  )}&color=${qrDarkColor.replace('#', '')}&bgcolor=0c0d11`;

  // -------------------------------------------------------------
  // Tool 2: Percentage Calculator State
  // -------------------------------------------------------------
  const [calcType, setCalcType] = useState('percentage_change');
  const [calcVal1, setCalcVal1] = useState(100);
  const [calcVal2, setCalcVal2] = useState(145);
  const [calcScale, setCalcScale] = useState(100);
  const [calcLoading, setCalcLoading] = useState(false);
  const [calcResult, setCalcResult] = useState(null);
  const [calcError, setCalcError] = useState('');

  const handlePercentageSubmit = async (e) => {
    e.preventDefault();
    setCalcLoading(true);
    setCalcError('');
    try {
      const res = await api.utilities.percentageCalc({
        calc_type: calcType,
        val1: Number(calcVal1),
        val2: Number(calcVal2),
        total_scale: Number(calcScale),
      });
      setCalcResult(res);
    } catch (err) {
      setCalcError(err.message || 'Calculation error.');
    } finally {
      setCalcLoading(false);
    }
  };

  // -------------------------------------------------------------
  // Tool 3: Salary Converter State
  // -------------------------------------------------------------
  const [salaryAmt, setSalaryAmt] = useState(120000);
  const [salaryPeriod, setSalaryPeriod] = useState('annual');
  const [salaryHpw, setSalaryHpw] = useState(40);
  const [salaryWpy, setSalaryWpy] = useState(52);
  const [salaryOtHours, setSalaryOtHours] = useState(0);
  const [salaryCurrency, setSalaryCurrency] = useState('USD');
  const [salaryLoading, setSalaryLoading] = useState(false);
  const [salaryResult, setSalaryResult] = useState(null);
  const [salaryError, setSalaryError] = useState('');

  const handleSalarySubmit = async (e) => {
    e.preventDefault();
    setSalaryLoading(true);
    setSalaryError('');
    try {
      const res = await api.utilities.salaryConvert({
        amount: Number(salaryAmt),
        period: salaryPeriod,
        hours_per_week: Number(salaryHpw),
        weeks_per_year: Number(salaryWpy),
        overtime_hours_per_week: Number(salaryOtHours),
        currency: salaryCurrency,
      });
      setSalaryResult(res);
    } catch (err) {
      setSalaryError(err.message || 'Salary conversion error.');
    } finally {
      setSalaryLoading(false);
    }
  };

  // Auto-run salary calculation on mount
  useEffect(() => {
    api.utilities
      .salaryConvert({
        amount: 120000,
        period: 'annual',
        hours_per_week: 40,
        weeks_per_year: 52,
        currency: 'USD',
      })
      .then(setSalaryResult)
      .catch(() => {});
  }, []);

  // -------------------------------------------------------------
  // Tool 4: Safe Webpage Inspector State
  // -------------------------------------------------------------
  const [urlInput, setUrlInput] = useState('');
  const [urlLoading, setUrlLoading] = useState(false);
  const [urlResult, setUrlResult] = useState(null);
  const [urlError, setUrlError] = useState('');

  const handleUrlSubmit = async (e) => {
    e.preventDefault();
    if (!urlInput.trim()) return;
    setUrlLoading(true);
    setUrlError('');
    setUrlResult(null);
    try {
      const res = await api.utilities.safeUrl({ url: urlInput.trim() });
      setUrlResult(res);
    } catch (err) {
      setUrlError(err.message || 'Inspection failed.');
    } finally {
      setUrlLoading(false);
    }
  };

  // -------------------------------------------------------------
  // Tool 5: Document Email Extractor State
  // -------------------------------------------------------------
  const [emailExtractMode, setEmailExtractMode] = useState('text'); // 'text' | 'file'
  const [emailText, setEmailText] = useState('');
  const [emailFile, setEmailFile] = useState(null);
  const [emailExtractLoading, setEmailExtractLoading] = useState(false);
  const [emailExtractResult, setEmailExtractResult] = useState(null);
  const [emailExtractError, setEmailExtractError] = useState('');

  const handleEmailExtractSubmit = async (e) => {
    e.preventDefault();
    setEmailExtractLoading(true);
    setEmailExtractError('');
    try {
      if (emailExtractMode === 'file' && emailFile) {
        const res = await api.utilities.extractEmailsFile(emailFile);
        setEmailExtractResult(res);
      } else {
        const res = await api.utilities.extractEmails(emailText);
        setEmailExtractResult(res);
      }
    } catch (err) {
      setEmailExtractError(err.message || 'Email extraction failed.');
    } finally {
      setEmailExtractLoading(false);
    }
  };

  const handleExportEmailsCsv = () => {
    if (!emailExtractResult || !emailExtractResult.emails.length) return;
    const csvContent =
      'data:text/csv;charset=utf-8,Email Address,Domain\n' +
      emailExtractResult.emails.map((e) => `"${e}","${e.split('@')[1] || ''}"`).join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', 'extracted_emails.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const tabs = [
    { id: 'qrcode', label: 'QR Code Generator', icon: QrCode },
    { id: 'percentage', label: 'Percentage Calculator', icon: Percent },
    { id: 'salary', label: 'Salary Converter', icon: DollarSign },
    { id: 'url', label: 'Webpage Inspector', icon: Globe },
    { id: 'emails', label: 'Email Extractor', icon: Mail },
  ];

  return (
    <div className="utilities-page">
      <div className="utilities-container">
        {/* Navigation Breadcrumb */}
        <div className="utilities-top-nav">
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => navigate('/tools')}
          >
            ← Back to Tools Dashboard
          </button>
          <div className="tools-badge-chip">
            <span>Engineering &amp; Career Utilities</span>
          </div>
        </div>

        {/* Tab Selection */}
        <div className="utilities-tabs-strip" role="tablist">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                className={`util-tab-btn ${isActive ? 'active' : ''}`}
                onClick={() => switchTab(tab.id)}
              >
                <Icon size={16} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* ============================================================= */}
        {/* TAB 1: QR CODE GENERATOR */}
        {/* ============================================================= */}
        {activeTab === 'qrcode' && (
          <div className="util-panel">
            <div className="panel-header">
              <h2>Career QR Code Generator</h2>
              <p>
                Generate high-resolution QR codes linking to your public resume website, LinkedIn
                profile, GitHub portfolio, or vCard for conference badges and resume headers.
              </p>
            </div>

            <div className="qr-workspace-grid">
              <div className="qr-controls-card">
                <div className="form-group">
                  <label htmlFor="qr-content-input">Destination URL or Text</label>
                  <input
                    id="qr-content-input"
                    type="text"
                    className="form-input"
                    value={qrText}
                    onChange={(e) => setQrText(e.target.value)}
                    placeholder="https://resumez.ai/p/your-slug or https://linkedin.com/in/username"
                  />
                </div>

                <div className="form-row">
                  <div className="form-group flex-1">
                    <label htmlFor="qr-color-select">Color Accent</label>
                    <select
                      id="qr-color-select"
                      className="form-select"
                      value={qrDarkColor}
                      onChange={(e) => setQrDarkColor(e.target.value)}
                    >
                      <option value="#ef233c">Crimson Red (ResumeZ AI)</option>
                      <option value="#ffffff">Pure White (High Contrast)</option>
                      <option value="#3b82f6">Sapphire Blue</option>
                      <option value="#10b981">Emerald Green</option>
                    </select>
                  </div>
                  <div className="form-group flex-1">
                    <label htmlFor="qr-size-select">Resolution</label>
                    <select
                      id="qr-size-select"
                      className="form-select"
                      value={qrSize}
                      onChange={(e) => setQrSize(Number(e.target.value))}
                    >
                      <option value="180">Small (180px - Digital)</option>
                      <option value="240">Standard (240px - Resume)</option>
                      <option value="360">High-Res (360px - Print)</option>
                    </select>
                  </div>
                </div>

                <div className="quick-suggestions-row">
                  <span className="hint-label">Quick Presets:</span>
                  <button
                    type="button"
                    className="pill-btn"
                    onClick={() => setQrText('https://linkedin.com/in/')}
                  >
                    LinkedIn
                  </button>
                  <button
                    type="button"
                    className="pill-btn"
                    onClick={() => setQrText('https://github.com/')}
                  >
                    GitHub
                  </button>
                  <button
                    type="button"
                    className="pill-btn"
                    onClick={() => setQrText('mailto:your.email@domain.com')}
                  >
                    vCard Mailto
                  </button>
                </div>
              </div>

              <div className="qr-preview-card">
                <div className="qr-canvas-box">
                  <img
                    src={qrCodeUrl}
                    alt="Generated QR Code"
                    width={qrSize}
                    height={qrSize}
                    className="qr-img"
                  />
                </div>
                <div className="qr-actions">
                  <a
                    href={qrCodeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    download="resumez_qr_code.png"
                    className="btn btn-primary btn-sm"
                  >
                    <Download size={14} />
                    <span>Download Image</span>
                  </a>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => handleCopy('qr-url', qrCodeUrl)}
                  >
                    {copiedKey === 'qr-url' ? <Check size={14} /> : <Copy size={14} />}
                    <span>{copiedKey === 'qr-url' ? 'Copied' : 'Copy Image Link'}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ============================================================= */}
        {/* TAB 2: PERCENTAGE CALCULATOR */}
        {/* ============================================================= */}
        {activeTab === 'percentage' && (
          <div className="util-panel">
            <div className="panel-header">
              <h2>Percentage &amp; Metrics Calculator</h2>
              <p>
                Calculate quantified achievements for your resume: percentage efficiency gains,
                target completion rates, latency reductions, and academic scale conversions.
              </p>
            </div>

            <form onSubmit={handlePercentageSubmit} className="ai-form-card">
              <div className="form-group">
                <label htmlFor="calc-type-select">Calculation Metric Type</label>
                <select
                  id="calc-type-select"
                  className="form-select"
                  value={calcType}
                  onChange={(e) => setCalcType(e.target.value)}
                >
                  <option value="percentage_change">Percentage Increase / Decrease</option>
                  <option value="impact_metric">
                    Impact Metric / Latency / Error Reduction (X down to Y)
                  </option>
                  <option value="percentage_of">Percentage Of Total (X out of Y)</option>
                  <option value="gpa_to_percentage">GPA / Academic Scale Conversion</option>
                </select>
              </div>

              <div className="form-row">
                <div className="form-group flex-1">
                  <label htmlFor="calc-val1">
                    {calcType === 'percentage_change' && 'Base Initial Value (V1)'}
                    {calcType === 'impact_metric' && 'Initial Baseline Metric (e.g. 500ms)'}
                    {calcType === 'percentage_of' && 'Numerator Value (X)'}
                    {calcType === 'gpa_to_percentage' && 'GPA / CGPA Score'}
                  </label>
                  <input
                    id="calc-val1"
                    type="number"
                    step="any"
                    className="form-input"
                    value={calcVal1}
                    onChange={(e) => setCalcVal1(e.target.value)}
                    required
                  />
                </div>

                {calcType !== 'gpa_to_percentage' ? (
                  <div className="form-group flex-1">
                    <label htmlFor="calc-val2">
                      {calcType === 'percentage_change' && 'New Final Value (V2)'}
                      {calcType === 'impact_metric' && 'Optimized New Metric (e.g. 125ms)'}
                      {calcType === 'percentage_of' && 'Total Denominator (Y)'}
                    </label>
                    <input
                      id="calc-val2"
                      type="number"
                      step="any"
                      className="form-input"
                      value={calcVal2}
                      onChange={(e) => setCalcVal2(e.target.value)}
                      required
                    />
                  </div>
                ) : (
                  <div className="form-group flex-1">
                    <label htmlFor="calc-scale">Grading Scale</label>
                    <select
                      id="calc-scale"
                      className="form-select"
                      value={calcScale}
                      onChange={(e) => setCalcScale(e.target.value)}
                    >
                      <option value="4.0">4.0 Point Scale (US GPA)</option>
                      <option value="10.0">10.0 Point Scale (Indian CGPA)</option>
                      <option value="100.0">100 Point Scale (Percentage)</option>
                    </select>
                  </div>
                )}
              </div>

              <button type="submit" className="btn btn-primary" disabled={calcLoading}>
                {calcLoading ? 'Calculating...' : 'Compute Metric & Resume Bullet'}
              </button>
            </form>

            {calcError && (
              <div className="toast-banner error-banner" role="alert">
                <AlertCircle size={16} />
                <span>{calcError}</span>
              </div>
            )}

            {calcResult && (
              <div className="ai-result-card">
                <div className="calc-result-strip">
                  <div className="res-big-box">
                    <span className="res-number">{calcResult.formatted_result}</span>
                    <span className="res-label">{calcResult.explanation}</span>
                  </div>
                  <div className="formula-box">
                    <span className="formula-tag">Formula</span>
                    <code>{calcResult.formula_used}</code>
                  </div>
                </div>

                {calcResult.bullet_example && (
                  <div className="bullet-example-box">
                    <div className="box-top">
                      <h4>Suggested Verified Resume Bullet Point</h4>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => handleCopy('calc-bullet', calcResult.bullet_example)}
                      >
                        {copiedKey === 'calc-bullet' ? <Check size={13} /> : <Copy size={13} />}
                        <span>{copiedKey === 'calc-bullet' ? 'Copied' : 'Copy'}</span>
                      </button>
                    </div>
                    <p className="bullet-text">&bull; {calcResult.bullet_example}</p>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* ============================================================= */}
        {/* TAB 3: SALARY CONVERSION CALCULATOR */}
        {/* ============================================================= */}
        {activeTab === 'salary' && (
          <div className="util-panel">
            <div className="panel-header">
              <h2>Engineering Salary &amp; Rate Converter</h2>
              <p>
                Accurately translate compensation across hourly contracting rates, weekly pay,
                monthly salaries, and annual compensation with customizable overtime parameters.
              </p>
            </div>

            <form onSubmit={handleSalarySubmit} className="ai-form-card">
              <div className="form-row">
                <div className="form-group flex-1">
                  <label htmlFor="sal-amt">Earnings Amount</label>
                  <input
                    id="sal-amt"
                    type="number"
                    className="form-input"
                    value={salaryAmt}
                    onChange={(e) => setSalaryAmt(e.target.value)}
                    required
                  />
                </div>
                <div className="form-group flex-1">
                  <label htmlFor="sal-period">Pay Frequency</label>
                  <select
                    id="sal-period"
                    className="form-select"
                    value={salaryPeriod}
                    onChange={(e) => setSalaryPeriod(e.target.value)}
                  >
                    <option value="annual">Per Year (Annual)</option>
                    <option value="monthly">Per Month</option>
                    <option value="biweekly">Bi-Weekly (Every 2 Weeks)</option>
                    <option value="weekly">Per Week</option>
                    <option value="daily">Per Day</option>
                    <option value="hourly">Per Hour</option>
                  </select>
                </div>
                <div className="form-group" style={{ maxWidth: '140px' }}>
                  <label htmlFor="sal-currency">Currency</label>
                  <select
                    id="sal-currency"
                    className="form-select"
                    value={salaryCurrency}
                    onChange={(e) => setSalaryCurrency(e.target.value)}
                  >
                    <option value="USD">USD ($)</option>
                    <option value="EUR">EUR (€)</option>
                    <option value="GBP">GBP (£)</option>
                    <option value="CAD">CAD ($)</option>
                    <option value="INR">INR (₹)</option>
                  </select>
                </div>
              </div>

              <div className="form-row">
                <div className="form-group flex-1">
                  <label htmlFor="sal-hpw">Regular Hours / Week</label>
                  <input
                    id="sal-hpw"
                    type="number"
                    className="form-input"
                    value={salaryHpw}
                    onChange={(e) => setSalaryHpw(e.target.value)}
                  />
                </div>
                <div className="form-group flex-1">
                  <label htmlFor="sal-wpy">Working Weeks / Year</label>
                  <input
                    id="sal-wpy"
                    type="number"
                    className="form-input"
                    value={salaryWpy}
                    onChange={(e) => setSalaryWpy(e.target.value)}
                  />
                </div>
                <div className="form-group flex-1">
                  <label htmlFor="sal-ot">Overtime Hours / Week</label>
                  <input
                    id="sal-ot"
                    type="number"
                    className="form-input"
                    value={salaryOtHours}
                    onChange={(e) => setSalaryOtHours(e.target.value)}
                  />
                </div>
              </div>

              <button type="submit" className="btn btn-primary" disabled={salaryLoading}>
                {salaryLoading ? 'Recalculating...' : 'Recalculate Compensation'}
              </button>
            </form>

            {salaryError && (
              <div className="toast-banner error-banner" role="alert">
                <AlertCircle size={16} />
                <span>{salaryError}</span>
              </div>
            )}

            {salaryResult && (
              <div className="ai-result-card">
                <div className="salary-cards-grid">
                  <div className="sal-card highlight">
                    <span className="sal-label">Hourly Rate</span>
                    <span className="sal-val">
                      {salaryResult.currency}{' '}
                      {salaryResult.breakdown.hourly.toLocaleString(undefined, {
                        minimumFractionDigits: 2,
                      })}
                    </span>
                  </div>
                  <div className="sal-card">
                    <span className="sal-label">Daily (8 hrs)</span>
                    <span className="sal-val">
                      {salaryResult.currency}{' '}
                      {salaryResult.breakdown.daily.toLocaleString(undefined, {
                        minimumFractionDigits: 2,
                      })}
                    </span>
                  </div>
                  <div className="sal-card">
                    <span className="sal-label">Weekly</span>
                    <span className="sal-val">
                      {salaryResult.currency}{' '}
                      {salaryResult.breakdown.weekly.toLocaleString(undefined, {
                        minimumFractionDigits: 2,
                      })}
                    </span>
                  </div>
                  <div className="sal-card highlight">
                    <span className="sal-label">Monthly Gross</span>
                    <span className="sal-val">
                      {salaryResult.currency}{' '}
                      {salaryResult.breakdown.monthly.toLocaleString(undefined, {
                        minimumFractionDigits: 2,
                      })}
                    </span>
                  </div>
                  <div className="sal-card prominent">
                    <span className="sal-label">Total Annual Compensation</span>
                    <span className="sal-val">
                      {salaryResult.currency}{' '}
                      {salaryResult.breakdown.total_annual_with_overtime.toLocaleString(undefined, {
                        minimumFractionDigits: 2,
                      })}
                    </span>
                  </div>
                </div>

                <p className="tax-notes-footer">{salaryResult.tax_estimate_notes}</p>
              </div>
            )}
          </div>
        )}

        {/* ============================================================= */}
        {/* TAB 4: SAFE WEBPAGE INSPECTOR */}
        {/* ============================================================= */}
        {activeTab === 'url' && (
          <div className="util-panel">
            <div className="panel-header">
              <h2>Safe Webpage Inspector &amp; Preview</h2>
              <p>
                Safely inspect employer careers pages, job requisition links, and technical company
                domains. Protected against SSRF, internal network leaks, and malicious redirects.
              </p>
            </div>

            <form onSubmit={handleUrlSubmit} className="ai-form-card">
              <div className="form-group">
                <label htmlFor="url-input">Public Webpage URL</label>
                <div className="input-with-button">
                  <input
                    id="url-input"
                    type="url"
                    className="form-input"
                    value={urlInput}
                    onChange={(e) => setUrlInput(e.target.value)}
                    placeholder="https://stripe.com/jobs or https://github.com/about"
                    required
                  />
                  <button
                    type="submit"
                    className="btn btn-primary"
                    disabled={urlLoading || !urlInput.trim()}
                  >
                    {urlLoading ? (
                      <>
                        <span className="spinner-sm" />
                        <span>Inspecting...</span>
                      </>
                    ) : (
                      <>
                        <Globe size={16} />
                        <span>Inspect URL</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              <div className="security-notice-chip">
                <ShieldCheck size={14} className="text-success" />
                <span>
                  SSRF Protected: Private IPs, loopback (127.0.0.1), and cloud metadata endpoints
                  are strictly blocked by backend security filters.
                </span>
              </div>
            </form>

            {urlError && (
              <div className="toast-banner error-banner" role="alert">
                <AlertCircle size={16} />
                <span>{urlError}</span>
              </div>
            )}

            {urlResult && (
              <div className="ai-result-card">
                <div className="result-card-header">
                  <div>
                    <h3>{urlResult.title}</h3>
                    <p className="meta-text">
                      Status: <strong>{urlResult.status_code} OK</strong> &bull; Size:{' '}
                      {urlResult.page_size_kb} KB &bull; Type: {urlResult.content_type}
                    </p>
                  </div>
                  <a
                    href={urlResult.final_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-outline btn-sm"
                  >
                    <ExternalLink size={14} />
                    <span>Open in New Tab</span>
                  </a>
                </div>

                <div className="text-preview-box">
                  <h4>Extracted Text Content</h4>
                  <pre className="readable-pre">{urlResult.extracted_text}</pre>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ============================================================= */}
        {/* TAB 5: DOCUMENT EMAIL EXTRACTOR */}
        {/* ============================================================= */}
        {activeTab === 'emails' && (
          <div className="util-panel">
            <div className="panel-header">
              <h2>Document &amp; Text Email Extractor</h2>
              <p>
                Extract, validate, and deduplicate all RFC-compliant email addresses from
                user-provided documents (PDF/DOCX) or pasted recruiter outreach threads.
              </p>
            </div>

            <form onSubmit={handleEmailExtractSubmit} className="ai-form-card">
              <div className="subtab-toggle">
                <button
                  type="button"
                  className={`subtab-btn ${emailExtractMode === 'text' ? 'active' : ''}`}
                  onClick={() => setEmailExtractMode('text')}
                >
                  Paste Text Content
                </button>
                <button
                  type="button"
                  className={`subtab-btn ${emailExtractMode === 'file' ? 'active' : ''}`}
                  onClick={() => setEmailExtractMode('file')}
                >
                  Upload Document (PDF/DOCX)
                </button>
              </div>

              {emailExtractMode === 'text' ? (
                <div className="form-group">
                  <label htmlFor="extract-text-area">Paste Raw Content</label>
                  <textarea
                    id="extract-text-area"
                    className="form-textarea"
                    rows={6}
                    value={emailText}
                    onChange={(e) => setEmailText(e.target.value)}
                    placeholder="Paste emails, job threads, or team directories to extract..."
                    required
                  />
                </div>
              ) : (
                <div className="upload-dropzone-wrapper">
                  <input
                    type="file"
                    id="email-doc-upload"
                    accept=".pdf,.docx"
                    onChange={(e) => setEmailFile(e.target.files?.[0] || null)}
                    className="file-hidden-input"
                  />
                  <label htmlFor="email-doc-upload" className="dropzone-label">
                    <Upload size={32} className="dropzone-icon" />
                    <span className="dropzone-title">
                      {emailFile ? emailFile.name : 'Select or drop PDF / DOCX file'}
                    </span>
                    <span className="dropzone-hint">
                      Processed entirely in memory without permanent file storage.
                    </span>
                  </label>
                </div>
              )}

              <button
                type="submit"
                className="btn btn-primary"
                disabled={
                  emailExtractLoading ||
                  (emailExtractMode === 'text' ? !emailText.trim() : !emailFile)
                }
              >
                {emailExtractLoading ? 'Scanning Document...' : 'Extract Validated Emails'}
              </button>
            </form>

            {emailExtractError && (
              <div className="toast-banner error-banner" role="alert">
                <AlertCircle size={16} />
                <span>{emailExtractError}</span>
              </div>
            )}

            {emailExtractResult && (
              <div className="ai-result-card">
                <div className="result-card-header">
                  <div>
                    <h3>Extracted Contacts</h3>
                    <p className="meta-text">
                      Found {emailExtractResult.unique_count} unique emails (from{' '}
                      {emailExtractResult.total_found} occurrences)
                    </p>
                  </div>
                  {emailExtractResult.unique_count > 0 && (
                    <div className="header-actions">
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() =>
                          handleCopy('emails-all', emailExtractResult.emails.join(', '))
                        }
                      >
                        {copiedKey === 'emails-all' ? <Check size={14} /> : <Copy size={14} />}
                        <span>{copiedKey === 'emails-all' ? 'Copied' : 'Copy All'}</span>
                      </button>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={handleExportEmailsCsv}
                      >
                        <Download size={14} />
                        <span>Export CSV</span>
                      </button>
                    </div>
                  )}
                </div>

                {emailExtractResult.unique_count > 0 ? (
                  <>
                    <div className="domain-breakdown-strip">
                      <span className="breakdown-title">Top Domains:</span>
                      {Object.entries(emailExtractResult.domains).map(([domain, count]) => (
                        <span key={domain} className="domain-pill">
                          {domain} ({count})
                        </span>
                      ))}
                    </div>

                    <div className="emails-pills-grid">
                      {emailExtractResult.emails.map((em, i) => (
                        <div key={i} className="email-row-item">
                          <code>{em}</code>
                          <button
                            type="button"
                            className="btn btn-ghost btn-xs"
                            onClick={() => handleCopy(`em-${i}`, em)}
                          >
                            {copiedKey === `em-${i}` ? <Check size={12} /> : <Copy size={12} />}
                          </button>
                        </div>
                      ))}
                    </div>
                  </>
                ) : (
                  <div className="empty-notice">
                    <p>No valid email addresses found in the provided content.</p>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
