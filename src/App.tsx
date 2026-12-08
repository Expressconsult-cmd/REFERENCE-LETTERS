import {
  FileText,
  Lock,
  Minus,
  PenTool,
  Plus,
  Printer,
  RotateCcw,
  Type,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { LetterCard, LetterFitMode } from './components/LetterCard';
import { LockScreen, LockSettingsModal, isSessionUnlocked } from './components/LockModal';
import { Sidebar } from './components/Sidebar';
import { SignatureModal } from './components/SignatureModal';
import { ALL_TEMPLATES, CATEGORY_META, MONTHS, TEMPLATES_BY_CATEGORY } from './data';
import {
  CategoryId,
  LetterTemplate,
  SignatureConfig,
  SignaturePlacement,
  StudentFormData,
} from './types/letter';

const SIG_STORAGE_KEY = 'express_consult_signature_v2';
const LEGACY_SIG_KEY = 'express_consult_signature_v1';
const FONT_PT_KEY = 'express_consult_font_pt_v2';
const FIT_MODE_KEY = 'express_consult_fit_mode_v1';

const DEFAULT_PLACEMENT: SignaturePlacement = {
  visible: true,
  scale: 20,
  xPercent: 12,
  yPercent: 18,
  rotation: 0,
};

function sanitizePlacement(raw: unknown): SignaturePlacement {
  const p = (raw && typeof raw === 'object' ? raw : {}) as Partial<SignaturePlacement>;
  return {
    visible: p.visible !== false,
    scale: Number.isFinite(p.scale) ? Math.max(8, Math.min(48, Number(p.scale))) : 20,
    xPercent: Number.isFinite(p.xPercent) ? Math.max(-5, Math.min(78, Number(p.xPercent))) : 12,
    yPercent: Number.isFinite(p.yPercent) ? Math.max(-35, Math.min(75, Number(p.yPercent))) : 18,
    rotation: Number.isFinite(p.rotation) ? Math.max(-180, Math.min(180, Number(p.rotation))) : 0,
  };
}

function loadSavedSignature(): SignatureConfig {
  try {
    const raw = localStorage.getItem(SIG_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      const perLetter: Record<string, SignaturePlacement> = {};
      if (parsed.perLetter && typeof parsed.perLetter === 'object') {
        for (const [k, v] of Object.entries(parsed.perLetter)) {
          perLetter[k] = sanitizePlacement(v);
        }
      }
      return {
        dataUrl: parsed.dataUrl || null,
        enabled: parsed.enabled !== false,
        perLetter,
      };
    }
    const legacyRaw = localStorage.getItem(LEGACY_SIG_KEY);
    if (legacyRaw) {
      const legacy = JSON.parse(legacyRaw);
      return {
        dataUrl: legacy.dataUrl || null,
        enabled: legacy.enabled !== false,
        perLetter: {},
      };
    }
  } catch {
    // ignore storage read error
  }
  return {
    dataUrl: null,
    enabled: true,
    perLetter: {},
  };
}

function pickRandomFromCategory(cat: CategoryId, excludeId?: string): LetterTemplate {
  const list = TEMPLATES_BY_CATEGORY[cat];
  if (list.length <= 1) return list[0];
  const candidates = excludeId ? list.filter((t) => t.id !== excludeId) : list;
  return candidates[Math.floor(Math.random() * candidates.length)] || list[0];
}

export default function App() {
  const now = new Date();
  const [unlocked, setUnlocked] = useState<boolean>(() => isSessionUnlocked());
  const [showLockModal, setShowLockModal] = useState(false);
  const [showSignatureModal, setShowSignatureModal] = useState(false);

  const [signature, setSignature] = useState<SignatureConfig>(() => loadSavedSignature());

  const [autoUppercase, setAutoUppercase] = useState(true);
  const [form, setForm] = useState<StudentFormData>({
    fullName: '',
    gender: 'f',
    day: now.getDate(),
    month: MONTHS[now.getMonth()],
    year: now.getFullYear(),
    institutionAddress: '',
    course: '',
    session: '2024/2025',
    customOurRef: '',
  });

  const [selectedTemplates, setSelectedTemplates] = useState<LetterTemplate[]>([]);
  const [generated, setGenerated] = useState(false);
  const [zoom, setZoom] = useState<number>(85);
  const [fontSizePt, setFontSizePt] = useState<number>(() => {
    try {
      const saved = Number(localStorage.getItem(FONT_PT_KEY));
      if (Number.isFinite(saved) && saved >= 10.5 && saved <= 15.5) return saved;
    } catch {
      // ignore
    }
    return 13.5;
  });
  const [fitMode, setFitMode] = useState<LetterFitMode>(() => {
    try {
      const saved = localStorage.getItem(FIT_MODE_KEY);
      if (saved === 'compact' || saved === 'standard' || saved === 'spacious') return saved;
    } catch {
      // ignore
    }
    return 'standard';
  });
  const [resetSignal, setResetSignal] = useState(0);
  const [printSingleIdx, setPrintSingleIdx] = useState<number | null>(null);
  const [notice, setNotice] = useState<string>('');

  const previewRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onAfterPrint = () => setPrintSingleIdx(null);
    const onHashChange = () => setUnlocked(isSessionUnlocked());
    window.addEventListener('afterprint', onAfterPrint);
    window.addEventListener('hashchange', onHashChange);
    return () => {
      window.removeEventListener('afterprint', onAfterPrint);
      window.removeEventListener('hashchange', onHashChange);
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(SIG_STORAGE_KEY, JSON.stringify(signature));
    } catch {
      // ignore quota error
    }
  }, [signature]);

  const handleUpdateSignature = (patch: Partial<SignatureConfig>) => {
    setSignature((prev) => ({ ...prev, ...patch }));
  };

  const handleUpdatePlacement = (letterKey: string, patch: Partial<SignaturePlacement>) => {
    setSignature((prev) => {
      const current = prev.perLetter[letterKey] || DEFAULT_PLACEMENT;
      return {
        ...prev,
        perLetter: {
          ...prev.perLetter,
          [letterKey]: sanitizePlacement({ ...current, ...patch }),
        },
      };
    });
  };

  const handleResetPlacement = (letterKey: string) => {
    setSignature((prev) => {
      const next = { ...prev.perLetter };
      delete next[letterKey];
      return { ...prev, perLetter: next };
    });
  };

  const handleFormChange = (patch: Partial<StudentFormData>) => {
    setForm((prev) => ({ ...prev, ...patch }));
  };

  const handleToggleUppercase = (val: boolean) => {
    setAutoUppercase(val);
    if (val && form.fullName) {
      setForm((prev) => ({ ...prev, fullName: prev.fullName.toUpperCase() }));
    }
  };

  const handleToggleCategory = (cat: CategoryId) => {
    setNotice('');
    setSelectedTemplates((prev) => {
      const exists = prev.some((t) => t.category === cat);
      if (exists) {
        return prev.filter((t) => t.category !== cat);
      }
      return [...prev, pickRandomFromCategory(cat)];
    });
  };

  const handleAddExtraFromCategory = (cat: CategoryId) => {
    setNotice('');
    setSelectedTemplates((prev) => {
      const existingIds = new Set(prev.filter((t) => t.category === cat).map((t) => t.id));
      const pool = TEMPLATES_BY_CATEGORY[cat].filter((t) => !existingIds.has(t.id));
      const next = pool.length > 0 ? pool[0] : pickRandomFromCategory(cat);
      return [...prev, next];
    });
  };

  const handleChangeTemplateAtIndex = (index: number, templateId: string) => {
    const found = ALL_TEMPLATES.find((t) => t.id === templateId);
    if (!found) return;
    setSelectedTemplates((prev) => prev.map((item, i) => (i === index ? found : item)));
  };

  const handleShuffleAtIndex = (index: number) => {
    setSelectedTemplates((prev) =>
      prev.map((item, i) =>
        i === index ? pickRandomFromCategory(item.category, item.id) : item
      )
    );
  };

  const handleRemoveAtIndex = (index: number) => {
    setSelectedTemplates((prev) => prev.filter((_, i) => i !== index));
  };

  const handleGenerate = () => {
    if (selectedTemplates.length === 0) {
      setNotice('Select at least one category on the left first.');
      return;
    }
    setNotice('');
    setGenerated(true);
    setTimeout(() => {
      previewRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
    }, 30);
  };

  const handlePrintAll = () => {
    if (selectedTemplates.length === 0) return;
    if (!generated) setGenerated(true);
    setPrintSingleIdx(null);
    setTimeout(() => window.print(), 60);
  };

  const handlePrintSingle = (index: number) => {
    setPrintSingleIdx(index);
    setTimeout(() => window.print(), 60);
  };

  useEffect(() => {
    try {
      localStorage.setItem(FONT_PT_KEY, String(fontSizePt));
    } catch {
      // ignore
    }
  }, [fontSizePt]);

  useEffect(() => {
    try {
      localStorage.setItem(FIT_MODE_KEY, fitMode);
    } catch {
      // ignore
    }
  }, [fitMode]);

  return (
    <div className="print-root min-h-screen flex flex-col bg-slate-100 text-slate-900">
      {!unlocked && <LockScreen onUnlock={() => setUnlocked(true)} />}
      {showLockModal && (
        <LockSettingsModal
          onClose={() => setShowLockModal(false)}
          onLockNow={() => {
            setShowLockModal(false);
            setUnlocked(false);
          }}
        />
      )}
      {showSignatureModal && (
        <SignatureModal
          currentDataUrl={signature.dataUrl}
          onSave={(dataUrl) => handleUpdateSignature({ dataUrl, enabled: true })}
          onClearSignature={() => handleUpdateSignature({ dataUrl: null, enabled: false })}
          onClose={() => setShowSignatureModal(false)}
        />
      )}

      {/* Top Navigation Bar */}
      <header className="no-print h-14 bg-white border-b border-slate-200 px-4 lg:px-6 flex items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-slate-900 text-white flex items-center justify-center shrink-0">
            <FileText className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h1 className="text-[14px] font-extrabold tracking-tight text-slate-900 truncate">
              Express Consult Ltd
            </h1>
            <p className="text-[11px] text-slate-500 hidden sm:block truncate">
              Official Reference &amp; Attestation Letter Studio
            </p>
          </div>
        </div>

        <div className="hidden md:flex items-center gap-3 text-[12px] text-slate-500 font-medium whitespace-nowrap">
          <span className="font-mono-num">
            {CATEGORY_META.mosque.count} Mosque · {CATEGORY_META.church.count} Church ·{' '}
            {CATEGORY_META.lawyer.count} Lawyer · {CATEGORY_META.localgovt.count} Local Govt
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowSignatureModal(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[12px] font-semibold text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
          >
            <PenTool className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Signature</span>
          </button>
          <button
            type="button"
            onClick={() => setShowLockModal(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[12px] font-semibold text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
          >
            <Lock className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Passcode</span>
          </button>
          <button
            type="button"
            onClick={handlePrintAll}
            disabled={selectedTemplates.length === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-[12px] font-bold text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed rounded-lg transition-colors cursor-pointer whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5" />
            Print / PDF
          </button>
        </div>
      </header>

      {/* Main Split Workspace */}
      <div className="print-workspace flex-1 flex flex-col lg:flex-row min-h-0">
        <Sidebar
          form={form}
          onFormChange={handleFormChange}
          autoUppercase={autoUppercase}
          onToggleUppercase={handleToggleUppercase}
          signature={signature}
          onUpdateSignature={handleUpdateSignature}
          onOpenSignatureModal={() => setShowSignatureModal(true)}
          selectedTemplates={selectedTemplates}
          onToggleCategory={handleToggleCategory}
          onAddExtraFromCategory={handleAddExtraFromCategory}
          onChangeTemplateAtIndex={handleChangeTemplateAtIndex}
          onShuffleAtIndex={handleShuffleAtIndex}
          onRemoveAtIndex={handleRemoveAtIndex}
          onGenerate={handleGenerate}
          onPrintAll={handlePrintAll}
        />

        {/* Right Preview & Direct Inline Editing Canvas */}
        <main
          ref={previewRef}
          className={`print-container flex-1 bg-slate-200/75 overflow-y-auto overflow-x-auto p-4 sm:p-6 lg:p-8 ${
            printSingleIdx !== null ? 'has-print-target' : ''
          }`}
        >
          {notice && (
            <div className="no-print max-w-[794px] mx-auto mb-4 px-4 py-2.5 bg-amber-50 border border-amber-200 text-amber-900 text-[13px] font-medium rounded-lg">
              {notice}
            </div>
          )}

          {!generated || selectedTemplates.length === 0 ? (
            <div className="no-print min-h-[480px] h-full flex items-center justify-center">
              <div className="max-w-md w-full bg-white border border-slate-200 rounded-xl p-8 text-center">
                <div className="w-12 h-12 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center mx-auto mb-4">
                  <FileText className="w-6 h-6" />
                </div>
                <h2 className="text-base font-bold text-slate-900">
                  {selectedTemplates.length > 0
                    ? `${selectedTemplates.length} Letter${selectedTemplates.length > 1 ? 's' : ''} Ready to Generate`
                    : 'Choose Categories to Begin'}
                </h2>
                <p className="text-[13px] text-slate-500 mt-1.5 leading-relaxed">
                  Enter the student&apos;s name, gender, and date on the left, pick any Mosque,
                  Church, Lawyer, or Local Government letterheads, then click{' '}
                  <strong className="text-slate-800">Generate Letters</strong>.
                </p>

                {selectedTemplates.length > 0 && (
                  <button
                    type="button"
                    onClick={handleGenerate}
                    className="mt-5 px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-[13px] font-bold rounded-lg transition-colors cursor-pointer"
                  >
                    Generate {selectedTemplates.length} Letter
                    {selectedTemplates.length > 1 ? 's' : ''}
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="print-stack space-y-8 pb-12">
              {/* Preview Workspace Controls Bar */}
              <div className="no-print max-w-[794px] mx-auto flex flex-wrap items-center justify-between gap-2.5 px-3.5 py-2 bg-white border border-slate-200 rounded-lg">
                <span className="text-[12px] text-slate-600">
                  Click any letter text to edit inline, or adjust print text size &amp; A4 fit.
                </span>

                <div className="flex flex-wrap items-center gap-2">
                  {/* Letter Text Size (Screen & Print) */}
                  <div
                    className="flex items-center border border-slate-200 rounded-md overflow-hidden bg-slate-50"
                    title="Adjust printed letter text size"
                  >
                    <span className="pl-2 pr-1 text-[11px] font-semibold text-slate-500 flex items-center gap-1">
                      <Type className="w-3 h-3" />
                    </span>
                    <button
                      type="button"
                      onClick={() => setFontSizePt((s) => Math.max(10.5, Number((s - 0.5).toFixed(1))))}
                      className="p-1.5 hover:bg-slate-200 text-slate-700 cursor-pointer"
                      title="Smaller text"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="font-mono-num px-1.5 text-[11.5px] font-semibold text-slate-800">
                      {fontSizePt}pt
                    </span>
                    <button
                      type="button"
                      onClick={() => setFontSizePt((s) => Math.min(15.5, Number((s + 0.5).toFixed(1))))}
                      className="p-1.5 hover:bg-slate-200 text-slate-700 cursor-pointer"
                      title="Larger text"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>

                  {/* A4 Vertical Fit / Line Spacing */}
                  <select
                    value={fitMode}
                    onChange={(e) => setFitMode(e.target.value as LetterFitMode)}
                    title="Vertical spacing for A4 paper fit"
                    className="px-2 py-1 text-[11.5px] font-semibold text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer focus:outline-none"
                  >
                    <option value="compact">Fit: Compact</option>
                    <option value="standard">Fit: Standard</option>
                    <option value="spacious">Fit: Full Page</option>
                  </select>

                  <button
                    type="button"
                    onClick={() => setResetSignal((s) => s + 1)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-[11.5px] font-semibold text-slate-700 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Reset Edits
                  </button>

                  <div className="flex items-center border border-slate-200 rounded-md overflow-hidden bg-slate-50">
                    <button
                      type="button"
                      onClick={() => setZoom((z) => Math.max(60, z - 10))}
                      className="p-1.5 hover:bg-slate-200 text-slate-700 cursor-pointer"
                      title="Preview zoom out"
                    >
                      <ZoomOut className="w-3.5 h-3.5" />
                    </button>
                    <span className="font-mono-num px-2 text-[11.5px] font-semibold text-slate-800">
                      {zoom}%
                    </span>
                    <button
                      type="button"
                      onClick={() => setZoom((z) => Math.min(110, z + 10))}
                      className="p-1.5 hover:bg-slate-200 text-slate-700 cursor-pointer"
                      title="Preview zoom in"
                    >
                      <ZoomIn className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>

              {(() => {
                const counts: Record<string, number> = {};
                return selectedTemplates.map((tpl, idx) => {
                  const occ = (counts[tpl.id] = (counts[tpl.id] || 0) + 1);
                  const letterKey = occ === 1 ? tpl.id : `${tpl.id}__${occ}`;
                  const placement = signature.perLetter[letterKey] || DEFAULT_PLACEMENT;
                  return (
                    <LetterCard
                      key={`${letterKey}-${idx}`}
                      letterKey={letterKey}
                      template={tpl}
                      form={form}
                      signature={signature}
                      placement={placement}
                      onUpdatePlacement={(patch) => handleUpdatePlacement(letterKey, patch)}
                      onResetPlacement={() => handleResetPlacement(letterKey)}
                      zoom={zoom}
                      fontSizePt={fontSizePt}
                      fitMode={fitMode}
                      isPrintFiltered={printSingleIdx === idx}
                      onShuffle={() => handleShuffleAtIndex(idx)}
                      onRemove={() => handleRemoveAtIndex(idx)}
                      onPrintSingle={() => handlePrintSingle(idx)}
                      resetSignal={resetSignal}
                    />
                  );
                });
              })()}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
