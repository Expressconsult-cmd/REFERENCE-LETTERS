import {
  Building2,
  Calendar,
  ChevronDown,
  ChevronUp,
  Church,
  FileCheck2,
  Landmark,
  PenTool,
  Plus,
  Printer,
  Scale,
  Shuffle,
  Trash2,
} from 'lucide-react';
import { useState } from 'react';
import { CATEGORY_META, MONTHS, TEMPLATES_BY_CATEGORY } from '../data';
import { CategoryId, LetterTemplate, SignatureConfig, StudentFormData } from '../types/letter';

interface SidebarProps {
  form: StudentFormData;
  onFormChange: (patch: Partial<StudentFormData>) => void;
  autoUppercase: boolean;
  onToggleUppercase: (val: boolean) => void;
  signature: SignatureConfig;
  onUpdateSignature: (patch: Partial<SignatureConfig>) => void;
  onOpenSignatureModal: () => void;
  selectedTemplates: LetterTemplate[];
  onToggleCategory: (cat: CategoryId) => void;
  onAddExtraFromCategory: (cat: CategoryId) => void;
  onChangeTemplateAtIndex: (index: number, templateId: string) => void;
  onShuffleAtIndex: (index: number) => void;
  onRemoveAtIndex: (index: number) => void;
  onGenerate: () => void;
  onPrintAll: () => void;
}

const CAT_ICONS: Record<CategoryId, typeof Building2> = {
  mosque: Landmark,
  church: Church,
  lawyer: Scale,
  localgovt: Building2,
};

export function Sidebar({
  form,
  onFormChange,
  autoUppercase,
  onToggleUppercase,
  signature,
  onUpdateSignature,
  onOpenSignatureModal,
  selectedTemplates,
  onToggleCategory,
  onAddExtraFromCategory,
  onChangeTemplateAtIndex,
  onShuffleAtIndex,
  onRemoveAtIndex,
  onGenerate,
  onPrintAll,
}: SidebarProps) {
  const [showAdvanced, setShowAdvanced] = useState(false);

  const activeCategorySet = new Set(selectedTemplates.map((t) => t.category));

  const handleSetToday = () => {
    const now = new Date();
    onFormChange({
      day: now.getDate(),
      month: MONTHS[now.getMonth()],
      year: now.getFullYear(),
    });
  };

  return (
    <aside className="no-print w-full lg:w-[360px] shrink-0 bg-white border-b lg:border-b-0 lg:border-r border-slate-200 flex flex-col lg:h-[calc(100vh-56px)] lg:overflow-y-auto">
      {/* Section 1: Student & Date Details */}
      <div className="p-4 border-b border-slate-200 space-y-3.5">
        <div className="flex items-center justify-between">
          <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Student &amp; Date Details
          </h2>
          <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-600 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={autoUppercase}
              onChange={(e) => onToggleUppercase(e.target.checked)}
              className="rounded border-slate-300 text-slate-900 focus:ring-0"
            />
            UPPERCASE
          </label>
        </div>

        <div>
          <label className="block text-[11.5px] font-semibold text-slate-700 mb-1">
            Student Full Name
          </label>
          <input
            type="text"
            value={form.fullName}
            onChange={(e) =>
              onFormChange({
                fullName: autoUppercase ? e.target.value.toUpperCase() : e.target.value,
              })
            }
            placeholder="e.g. ADEBAYO OLUWASEUN MARY"
            className="w-full px-3 py-2 text-[13px] font-medium text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-slate-900"
          />
        </div>

        <div>
          <label className="block text-[11.5px] font-semibold text-slate-700 mb-1">
            Gender (Auto-Pronouns)
          </label>
          <select
            value={form.gender}
            onChange={(e) => onFormChange({ gender: e.target.value as 'f' | 'm' })}
            className="w-full px-3 py-2 text-[13px] font-medium text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-slate-900 cursor-pointer"
          >
            <option value="f">Female — she / her / Miss</option>
            <option value="m">Male — he / him / his / Mr</option>
          </select>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="text-[11.5px] font-semibold text-slate-700 flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5 text-slate-400" />
              Letter Date
            </label>
            <button
              type="button"
              onClick={handleSetToday}
              className="text-[11px] font-semibold text-blue-700 hover:text-blue-900 cursor-pointer"
            >
              Use Today
            </button>
          </div>
          <div className="grid grid-cols-[68px_1fr_76px] gap-1.5">
            <input
              type="number"
              min={1}
              max={31}
              value={form.day}
              onChange={(e) =>
                onFormChange({ day: Math.max(1, Math.min(31, Number(e.target.value) || 1)) })
              }
              className="font-mono-num px-2.5 py-2 text-[13px] font-medium text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-slate-900"
            />
            <select
              value={form.month}
              onChange={(e) => onFormChange({ month: e.target.value })}
              className="px-2 py-2 text-[13px] font-medium text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-slate-900 cursor-pointer"
            >
              {MONTHS.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
            <input
              type="number"
              min={2020}
              max={2040}
              value={form.year}
              onChange={(e) => onFormChange({ year: Number(e.target.value) || 2026 })}
              className="font-mono-num px-2 py-2 text-[13px] font-medium text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-slate-900"
            />
          </div>
        </div>

        {/* Optional Program / Institution Overrides */}
        <div>
          <button
            type="button"
            onClick={() => setShowAdvanced((s) => !s)}
            className="w-full flex items-center justify-between py-1 text-[11.5px] font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
          >
            <span>Optional Course, Session &amp; Address</span>
            {showAdvanced ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </button>

          {showAdvanced && (
            <div className="mt-2 pt-2 border-t border-slate-100 space-y-2.5">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Course / Programme (optional)
                </label>
                <input
                  type="text"
                  value={form.course}
                  onChange={(e) => onFormChange({ course: e.target.value })}
                  placeholder="Leave blank to use template default"
                  className="w-full px-2.5 py-1.5 text-[12.5px] border border-slate-300 rounded-md focus:outline-none focus:border-slate-900"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Academic Session
                  </label>
                  <input
                    type="text"
                    value={form.session}
                    onChange={(e) => onFormChange({ session: e.target.value })}
                    placeholder="2024/2025"
                    className="font-mono-num w-full px-2.5 py-1.5 text-[12.5px] border border-slate-300 rounded-md focus:outline-none focus:border-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Custom Our Ref
                  </label>
                  <input
                    type="text"
                    value={form.customOurRef}
                    onChange={(e) => onFormChange({ customOurRef: e.target.value })}
                    placeholder="Optional"
                    className="font-mono-num w-full px-2.5 py-1.5 text-[12.5px] border border-slate-300 rounded-md focus:outline-none focus:border-slate-900"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Override Recipient Address (all letters)
                </label>
                <textarea
                  rows={3}
                  value={form.institutionAddress}
                  onChange={(e) => onFormChange({ institutionAddress: e.target.value })}
                  placeholder="Leave blank to keep each template's default Yabatech Registrar address"
                  className="w-full px-2.5 py-1.5 text-[12px] border border-slate-300 rounded-md focus:outline-none focus:border-slate-900"
                />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Section 2: Add Signature (Draw or Import) */}
      <div className="p-4 border-b border-slate-200 space-y-2.5">
        <div className="flex items-center justify-between">
          <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Author Signature
          </h2>
          {signature.dataUrl && (
            <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-700 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={signature.enabled}
                onChange={(e) => onUpdateSignature({ enabled: e.target.checked })}
                className="rounded border-slate-300 text-slate-900"
              />
              Show on Letters
            </label>
          )}
        </div>

        <button
          type="button"
          onClick={onOpenSignatureModal}
          className="w-full py-2 px-3 bg-slate-50 hover:bg-slate-100 border border-slate-300 rounded-lg text-[12.5px] font-bold text-slate-800 flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          <PenTool className="w-3.5 h-3.5" />
          {signature.dataUrl ? 'Change / Redraw Signature' : 'Draw or Import Signature'}
        </button>

        {signature.dataUrl && signature.enabled && (
          <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-lg space-y-2">
            <p className="text-[11px] text-slate-600 leading-snug">
              Drag, rotate (arrow icon), or resize the signature independently on each letter.
            </p>
            {Object.keys(signature.perLetter).length > 0 && (
              <div className="flex items-center justify-end">
                <button
                  type="button"
                  onClick={() => onUpdateSignature({ perLetter: {} })}
                  className="text-[11px] font-semibold text-blue-700 hover:text-blue-900 cursor-pointer"
                >
                  Reset All Sig Positions
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Section 3: Categories Grid */}
      <div className="p-4 border-b border-slate-200">
        <div className="flex items-center justify-between mb-2.5">
          <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Select Categories
          </h2>
          <span className="font-mono-num text-[11px] font-semibold text-slate-500">
            43 Templates Total
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2">
          {(['mosque', 'church', 'lawyer', 'localgovt'] as CategoryId[]).map((cat) => {
            const meta = CATEGORY_META[cat];
            const Icon = CAT_ICONS[cat];
            const isActive = activeCategorySet.has(cat);
            return (
              <div
                key={cat}
                className={`relative rounded-lg border transition-all ${
                  isActive
                    ? 'bg-slate-900 border-slate-900 text-white'
                    : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onToggleCategory(cat)}
                  className="w-full p-2.5 text-left cursor-pointer flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                      <span className="text-[12.5px] font-bold truncate">{meta.label}</span>
                    </div>
                    <div
                      className={`font-mono-num text-[10.5px] mt-0.5 ${
                        isActive ? 'text-slate-300' : 'text-slate-500'
                      }`}
                    >
                      {meta.count} letters
                    </div>
                  </div>
                </button>
                {isActive && (
                  <button
                    type="button"
                    onClick={() => onAddExtraFromCategory(cat)}
                    title={`Add another ${meta.label} letter`}
                    className="absolute top-1.5 right-1.5 p-1 rounded bg-white/15 hover:bg-white/25 text-white cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Section 4: Selected Organizations & Specific Template Picker */}
      {selectedTemplates.length > 0 && (
        <div className="p-4 border-b border-slate-200 space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Selected Letters
            </h2>
            <span className="font-mono-num text-[11px] font-bold text-slate-900">
              {selectedTemplates.length}
            </span>
          </div>

          <div className="space-y-2">
            {selectedTemplates.map((tpl, index) => {
              const catMeta = CATEGORY_META[tpl.category];
              const options = TEMPLATES_BY_CATEGORY[tpl.category];
              return (
                <div
                  key={`${tpl.id}-${index}`}
                  className="p-2.5 bg-slate-50 border border-slate-200 rounded-lg space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[10.5px] font-bold uppercase tracking-wider text-slate-500">
                      {catMeta.shortLabel}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onShuffleAtIndex(index)}
                        title="Randomize organization"
                        className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-200 rounded cursor-pointer"
                      >
                        <Shuffle className="w-3 h-3" />
                        Shuffle
                      </button>
                      <button
                        type="button"
                        onClick={() => onRemoveAtIndex(index)}
                        title="Remove"
                        className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <select
                    value={tpl.id}
                    onChange={(e) => onChangeTemplateAtIndex(index, e.target.value)}
                    className="w-full px-2 py-1.5 text-[12px] font-semibold text-slate-900 bg-white border border-slate-300 rounded-md focus:outline-none focus:border-slate-900 cursor-pointer"
                  >
                    {options.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.org}
                      </option>
                    ))}
                  </select>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Section 5: Actions */}
      <div className="p-4 mt-auto space-y-2 bg-white">
        <button
          type="button"
          onClick={onGenerate}
          className="w-full py-2.5 px-4 bg-slate-900 hover:bg-slate-800 text-white text-[13px] font-bold rounded-lg flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          <FileCheck2 className="w-4 h-4" />
          Generate Letters
        </button>
        <button
          type="button"
          onClick={onPrintAll}
          disabled={selectedTemplates.length === 0}
          className="w-full py-2.5 px-4 bg-white hover:bg-slate-50 disabled:opacity-45 disabled:cursor-not-allowed text-slate-900 border border-slate-300 text-[13px] font-bold rounded-lg flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          <Printer className="w-4 h-4" />
          Print / Save All as PDF
        </button>
      </div>
    </aside>
  );
}
