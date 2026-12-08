import {
  Maximize2,
  Minus,
  Move,
  PenTool,
  Plus,
  Printer,
  RotateCcw,
  RotateCw,
  Shuffle,
  X,
} from 'lucide-react';
import { CSSProperties, PointerEvent, useEffect, useRef, useState } from 'react';
import { CATEGORY_META } from '../data';
import {
  LetterTemplate,
  SignatureConfig,
  SignaturePlacement,
  StudentFormData,
} from '../types/letter';
import { buildTokenMap, interpolateTokens } from '../utils/tokenEngine';
import { ScalesWatermark } from './ScalesWatermark';

export type LetterFitMode = 'compact' | 'standard' | 'spacious';

interface LetterCardProps {
  letterKey: string;
  template: LetterTemplate;
  form: StudentFormData;
  signature: SignatureConfig;
  placement: SignaturePlacement;
  onUpdatePlacement: (patch: Partial<SignaturePlacement>) => void;
  onResetPlacement: () => void;
  zoom: number;
  fontSizePt: number;
  fitMode: LetterFitMode;
  isPrintFiltered?: boolean;
  onShuffle: () => void;
  onRemove: () => void;
  onPrintSingle: () => void;
  resetSignal: number;
}

export function LetterCard({
  template,
  form,
  signature,
  placement,
  onUpdatePlacement,
  onResetPlacement,
  zoom,
  fontSizePt,
  fitMode,
  isPrintFiltered = false,
  onShuffle,
  onRemove,
  onPrintSingle,
  resetSignal,
}: LetterCardProps) {
  const [hasManualEdits, setHasManualEdits] = useState(false);
  const [localVersion, setLocalVersion] = useState(0);
  const [sigSelected, setSigSelected] = useState(false);
  const [measuredSize, setMeasuredSize] = useState({ width: 794, height: 1123 });

  const sheetRef = useRef<HTMLElement>(null);
  const sigZoneRef = useRef<HTMLDivElement>(null);
  const sigBoxRef = useRef<HTMLDivElement>(null);

  const interactionRef = useRef<
    | { mode: 'drag'; startX: number; startY: number; origX: number; origY: number }
    | { mode: 'rotate'; centerX: number; centerY: number; startAngle: number; origRot: number }
    | { mode: 'resize'; startX: number; origScale: number }
    | null
  >(null);

  const meta = CATEGORY_META[template.category];
  const base = import.meta.env.BASE_URL || './';
  const imgBase = `${base}letters/${meta.assetFolder}/${template.slug}`;

  const tokens = buildTokenMap(form, template.defaultCourse);
  const formattedDate = tokens['{DATE}'];
  const effectiveAddress = form.institutionAddress.trim()
    ? form.institutionAddress.trim()
    : template.addressBlock;
  const resolvedTitle = interpolateTokens(template.title, tokens);
  const resolvedParagraphs = template.bodyTemplate.map((p) => interpolateTokens(p, tokens));
  const ourRefValue = form.customOurRef.trim() || template.refBar?.ourRefDefault || '';

  useEffect(() => {
    setHasManualEdits(false);
    setLocalVersion((v) => v + 1);
  }, [template.id, resetSignal]);

  useEffect(() => {
    const el = sheetRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => {
      setMeasuredSize({
        width: el.offsetWidth || 794,
        height: el.offsetHeight || 1123,
      });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [template.id, zoom, localVersion]);

  const syncKey = `${template.id}-${localVersion}-${form.fullName}-${form.gender}-${form.day}-${form.month}-${form.year}-${form.course}-${form.session}-${form.institutionAddress}-${form.customOurRef}`;

  const handleResetEdits = () => {
    setHasManualEdits(false);
    setLocalVersion((v) => v + 1);
  };

  // Drag to move signature independently on this letter
  const handleSigPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    setSigSelected(true);
    e.currentTarget.setPointerCapture(e.pointerId);
    interactionRef.current = {
      mode: 'drag',
      startX: e.clientX,
      startY: e.clientY,
      origX: placement.xPercent,
      origY: placement.yPercent,
    };
  };

  // Drag circular arrow handle beside signature to rotate smoothly
  const handleRotatePointerDown = (e: PointerEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    setSigSelected(true);
    const box = sigBoxRef.current;
    if (!box) return;
    const rect = box.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    const startAngle = Math.atan2(e.clientY - centerY, e.clientX - centerX) * (180 / Math.PI);
    e.currentTarget.setPointerCapture(e.pointerId);
    interactionRef.current = {
      mode: 'rotate',
      centerX,
      centerY,
      startAngle,
      origRot: placement.rotation,
    };
  };

  // Drag corner handle to resize signature smoothly
  const handleResizePointerDown = (e: PointerEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    setSigSelected(true);
    e.currentTarget.setPointerCapture(e.pointerId);
    interactionRef.current = {
      mode: 'resize',
      startX: e.clientX,
      origScale: placement.scale,
    };
  };

  const handleInteractionMove = (e: PointerEvent<HTMLElement>) => {
    const state = interactionRef.current;
    if (!state) return;

    if (state.mode === 'drag' && sigZoneRef.current) {
      const rect = sigZoneRef.current.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const dxPct = ((e.clientX - state.startX) / rect.width) * 100;
      const dyPct = ((e.clientY - state.startY) / rect.height) * 100;
      onUpdatePlacement({
        xPercent: Math.max(-5, Math.min(78, Math.round((state.origX + dxPct) * 10) / 10)),
        yPercent: Math.max(-35, Math.min(75, Math.round((state.origY + dyPct) * 10) / 10)),
      });
    } else if (state.mode === 'rotate') {
      const angle =
        Math.atan2(e.clientY - state.centerY, e.clientX - state.centerX) * (180 / Math.PI);
      let nextRot = Math.round(state.origRot + (angle - state.startAngle));
      while (nextRot > 180) nextRot -= 360;
      while (nextRot < -180) nextRot += 360;
      onUpdatePlacement({ rotation: nextRot });
    } else if (state.mode === 'resize' && sigZoneRef.current) {
      const zoneW = sigZoneRef.current.getBoundingClientRect().width || 700;
      const dxPct = ((e.clientX - state.startX) / zoneW) * 100;
      onUpdatePlacement({
        scale: Math.max(8, Math.min(48, Math.round(state.origScale + dxPct))),
      });
    }
  };

  const handleInteractionEnd = () => {
    interactionRef.current = null;
  };

  const refTextStyle: CSSProperties = {
    fontFamily: "Arial, 'Helvetica Neue', Helvetica, sans-serif",
    color: '#000000',
  };

  const renderRefBar = () => {
    if (template.dateMode !== 'refbar' || !template.refBar) return null;
    const rb = template.refBar;

    if (rb.style === 'double-rule') {
      return (
        <div
          contentEditable
          suppressContentEditableWarning
          onInput={() => setHasManualEdits(true)}
          style={refTextStyle}
          className="letter-ref-black mx-[10mm] my-1.5 border-y-2 border-red-800 py-1 px-2 flex items-center justify-between text-[12pt] font-medium text-black"
        >
          <span>Our ref: {ourRefValue}</span>
          <span>Your ref: {rb.yourRefDefault || ''}</span>
          <span>Date: {formattedDate}</span>
        </div>
      );
    }

    if (rb.style === 'green-split') {
      return (
        <div
          contentEditable
          suppressContentEditableWarning
          onInput={() => setHasManualEdits(true)}
          className="mx-[15mm] mt-1 mb-2 grid grid-cols-2 gap-6 text-[10.5pt] leading-[1.35] font-semibold text-green-700"
        >
          <div className="space-y-1">
            {rb.leftNote && <div className="whitespace-pre-line">{rb.leftNote}</div>}
            <div className="pt-0.5">
              Our Ref No.{' '}
              <span className="letter-ref-black inline-block min-w-[95px] border-b border-green-700 text-black font-normal">
                {ourRefValue}
              </span>
            </div>
            <div>
              Your Ref No.{' '}
              <span className="letter-ref-black inline-block min-w-[95px] border-b border-green-700 text-black font-normal">
                {rb.yourRefDefault || ''}
              </span>
            </div>
          </div>
          <div className="space-y-1 pl-4">
            {rb.rightAddress && <div className="whitespace-pre-line">{rb.rightAddress}</div>}
            <div>
              Date:{' '}
              <span className="letter-ref-black inline-block min-w-[110px] border-b border-green-700 text-black font-normal">
                {formattedDate}
              </span>
            </div>
          </div>
        </div>
      );
    }

    if (rb.style === 'fiwa-split') {
      return (
        <div
          contentEditable
          suppressContentEditableWarning
          onInput={() => setHasManualEdits(true)}
          style={refTextStyle}
          className="letter-ref-black mx-[15mm] mt-1 mb-2 flex justify-between items-start text-[12.5pt] leading-[1.4] text-black"
        >
          <div className="space-y-1.5 pt-1">
            <div>Our Ref: {ourRefValue || '..............................'}</div>
            <div>Your Ref: {rb.yourRefDefault || '..............................'}</div>
          </div>
          <div className="text-left space-y-1.5">
            {rb.rightAddress && <div className="whitespace-pre-line">{rb.rightAddress}</div>}
            <div className="font-medium pt-0.5">{formattedDate}</div>
          </div>
        </div>
      );
    }

    if (rb.style === 'address-date') {
      return (
        <div
          contentEditable
          suppressContentEditableWarning
          onInput={() => setHasManualEdits(true)}
          style={refTextStyle}
          className="letter-ref-black mx-[15mm] mt-1 mb-2 flex justify-between items-end text-[12.5pt] leading-[1.35] text-black"
        >
          <div className="whitespace-pre-line font-semibold">{rb.leftNote}</div>
          <div className="font-semibold">Date: {formattedDate}</div>
        </div>
      );
    }

    if (rb.style === 'ojugbele-rule') {
      return (
        <div
          contentEditable
          suppressContentEditableWarning
          onInput={() => setHasManualEdits(true)}
          style={refTextStyle}
          className="letter-ref-black mx-[15mm] mt-1 mb-2 text-black"
        >
          <div className="flex justify-between items-start text-[10.5pt] leading-[1.35] text-black pb-1.5">
            <div className="whitespace-pre-line">{rb.leftNote}</div>
            <div className="text-left space-y-1">
              <div className="whitespace-pre-line">{rb.rightAddress}</div>
              <div className="font-semibold pt-0.5">Date: {formattedDate}</div>
            </div>
          </div>
          <div className="border-t-[3px] border-black" />
        </div>
      );
    }

    return (
      <div
        contentEditable
        suppressContentEditableWarning
        onInput={() => setHasManualEdits(true)}
        style={refTextStyle}
        className="letter-ref-black mx-[15mm] mt-1 mb-2 flex flex-wrap items-center justify-between gap-2 text-[12.5pt] text-black"
      >
        <span>Our Ref: {ourRefValue || '......................'}</span>
        <span>Your Ref: {rb.yourRefDefault || '......................'}</span>
        <span>Date: {formattedDate}</span>
      </div>
    );
  };

  const titleClasses =
    template.titleStyle === 'bold'
      ? 'letter-title text-center font-bold uppercase tracking-[0.2px] whitespace-pre-line'
      : template.titleStyle === 'underline-left'
        ? 'letter-title text-left font-bold underline underline-offset-2 uppercase tracking-[0.2px] whitespace-pre-line'
        : 'letter-title text-center font-bold underline underline-offset-2 uppercase tracking-[0.2px] whitespace-pre-line';

  const getSheetFrameDecor = () => {
    if (template.frameStyle === 'left-blue-stripe') {
      return (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 bottom-0 left-0 w-[15.8mm] bg-[#2a5da8]"
        />
      );
    }
    if (template.frameStyle === 'left-tricolor-stripe') {
      return (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-[2mm] bottom-[2mm] left-[6.5mm] flex w-[14.5mm]"
        >
          <div className="w-1/3 h-full bg-[#15803d]" />
          <div className="w-1/3 h-full bg-[#eab308]" />
          <div className="w-1/3 h-full bg-[#dc2626]" />
        </div>
      );
    }
    if (template.frameStyle === 'gray-box-full') {
      return (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-[10mm] border border-slate-500"
        />
      );
    }
    return null;
  };

  const headerWrapClass =
    template.frameStyle === 'left-blue-stripe'
      ? 'pl-[15.8mm] pr-0 pt-[3mm]'
      : template.frameStyle === 'left-tricolor-stripe'
        ? 'pl-[24mm] pr-0 pt-[3mm]'
        : template.frameStyle === 'gray-box-full'
          ? 'px-[10.6mm] pt-[10mm]'
          : template.frameStyle === 'crimson-inner-box'
            ? 'px-[7mm] pt-[4mm]'
            : template.id === 'mosque-raqban'
              ? 'px-[9.9mm] pt-[4mm]'
              : 'px-0 pt-[3mm]';

  const bodyPadClass =
    template.frameStyle === 'red-box'
      ? 'px-[7.5mm] py-[3.5mm]'
      : template.frameStyle === 'crimson-inner-box'
        ? 'px-[7.5mm] py-[3.5mm]'
        : template.frameStyle === 'gray-box-body'
          ? 'px-[7.5mm] py-[3.5mm]'
          : template.frameStyle === 'teal-rounded-box'
            ? 'px-[7.5mm] py-[3.5mm]'
            : template.frameStyle === 'left-blue-stripe'
              ? 'pl-[21mm] pr-[15mm] py-[2mm]'
              : template.frameStyle === 'left-tricolor-stripe'
                ? 'pl-[25mm] pr-[15mm] py-[2mm]'
                : template.frameStyle === 'gray-box-full'
                  ? 'px-[17mm] py-[2mm]'
                  : 'px-[15mm] py-[2mm]';

  const sigWrapClass =
    template.frameStyle === 'red-box' ||
    template.frameStyle === 'crimson-inner-box' ||
    template.frameStyle === 'gray-box-body' ||
    template.frameStyle === 'teal-rounded-box'
      ? 'px-0 pt-0.5'
      : template.frameStyle === 'left-blue-stripe'
        ? 'pl-[15.8mm] pr-0 pt-0.5'
        : template.frameStyle === 'left-tricolor-stripe'
          ? 'pl-[24mm] pr-0 pt-0.5'
          : template.frameStyle === 'gray-box-full'
            ? 'px-[10.6mm] pt-0.5'
            : 'px-0 pt-0.5';

  const boxContainerClass =
    template.id === 'mosque-raqban'
      ? 'mx-[9.9mm] my-1.5 border-[1.75px] border-red-700 flex-1 flex flex-col'
      : template.frameStyle === 'red-box'
        ? 'mx-[17.5mm] my-1.5 border-[1.75px] border-red-700 flex-1 flex flex-col'
        : template.frameStyle === 'crimson-inner-box'
          ? 'mx-[10mm] my-1.5 border-[1.5px] border-rose-900/85 flex-1 flex flex-col'
          : template.id === 'mosque-abu-gamal'
            ? 'mx-[7mm] my-1.5 border border-slate-700 flex-1 flex flex-col'
            : template.frameStyle === 'gray-box-body'
              ? 'mx-[9.9mm] my-1.5 border border-slate-700 flex-1 flex flex-col'
              : template.frameStyle === 'teal-rounded-box'
                ? 'mx-[10mm] my-1.5 border-[1.5px] border-emerald-700 rounded-xl flex-1 flex flex-col'
                : '';

  const showUserSig = Boolean(signature.dataUrl && signature.enabled && placement.visible);

  const renderSignatureZone = () => (
    <div
      ref={sigZoneRef}
      onClick={() => setSigSelected(false)}
      className={`letter-sig-zone relative z-10 ${sigWrapClass}`}
    >
      <img
        src={`${imgBase}/sig.png`}
        alt={`${template.org} Signature & Stamp`}
        className="w-full h-auto block select-none mix-blend-multiply"
        draggable={false}
      />

      {showUserSig && signature.dataUrl && (
        <div
          ref={sigBoxRef}
          onPointerDown={handleSigPointerDown}
          onPointerMove={handleInteractionMove}
          onPointerUp={handleInteractionEnd}
          onPointerCancel={handleInteractionEnd}
          onClick={(e) => {
            e.stopPropagation();
            setSigSelected(true);
          }}
          title="Drag to move signature independently on this letter"
          className="group absolute z-20 cursor-grab active:cursor-grabbing select-none touch-none"
          style={{
            left: `${placement.xPercent}%`,
            top: `${placement.yPercent}%`,
            width: `${placement.scale}%`,
          }}
        >
          {/* Interactive Border + Floating Rotate/Move/Resize Controls (Hidden on Print) */}
          <div
            className={`no-print absolute -inset-1.5 border border-dashed rounded transition-opacity pointer-events-none ${
              sigSelected
                ? 'border-blue-600 bg-blue-500/5 opacity-100'
                : 'border-blue-500/75 bg-blue-500/5 opacity-0 group-hover:opacity-100'
            }`}
          />

          {/* Top Left Move & Angle Pill */}
          <div
            className={`no-print absolute -top-6 left-0 px-1.5 py-0.5 bg-slate-900 text-white text-[9.5px] font-semibold rounded transition-opacity flex items-center gap-1 whitespace-nowrap pointer-events-none ${
              sigSelected ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
            }`}
          >
            <Move className="w-2.5 h-2.5" />
            <span className="font-mono-num">{placement.rotation}°</span>
          </div>

          {/* Dedicated Circular Rotate Arrow Handle Right Beside Signature */}
          <button
            type="button"
            onPointerDown={handleRotatePointerDown}
            onPointerMove={handleInteractionMove}
            onPointerUp={handleInteractionEnd}
            onPointerCancel={handleInteractionEnd}
            title="Drag circular arrow to rotate signature"
            className={`no-print absolute -top-3.5 -right-7 w-6 h-6 rounded-full bg-white hover:bg-blue-50 border border-slate-300 shadow-md text-slate-800 flex items-center justify-center cursor-ew-resize transition-opacity ${
              sigSelected ? 'opacity-100' : 'opacity-85 group-hover:opacity-100'
            }`}
          >
            <RotateCw className="w-3.5 h-3.5 text-blue-700" />
          </button>

          {/* Bottom-Right Resize Handle */}
          <button
            type="button"
            onPointerDown={handleResizePointerDown}
            onPointerMove={handleInteractionMove}
            onPointerUp={handleInteractionEnd}
            onPointerCancel={handleInteractionEnd}
            title="Drag corner to resize signature"
            className={`no-print absolute -bottom-2.5 -right-2.5 w-5 h-5 rounded-full bg-white hover:bg-blue-50 border border-slate-300 shadow text-slate-700 flex items-center justify-center cursor-nwse-resize transition-opacity ${
              sigSelected ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
            }`}
          >
            <Maximize2 className="w-2.5 h-2.5" />
          </button>

          <img
            src={signature.dataUrl}
            alt="Custom signature"
            className="w-full h-auto block pointer-events-none"
            style={{
              transform: `rotate(${placement.rotation}deg)`,
              transformOrigin: 'center center',
            }}
            draggable={false}
          />
        </div>
      )}
    </div>
  );

  const scaleFactor = zoom / 100;
  const effectiveFontPt = fontSizePt;
  const lineHeight = fitMode === 'compact' ? 1.28 : fitMode === 'spacious' ? 1.5 : 1.38;
  const paraGap =
    fitMode === 'compact' ? '2.5mm' : fitMode === 'spacious' ? '4.8mm' : '3.4mm';
  const hasFullFrame = Boolean(template.hasFooterImg || template.frameStyle);
  const proseInlineStyle: CSSProperties = {
    fontFamily: "Arial, 'Helvetica Neue', Helvetica, sans-serif",
    fontSize: `${effectiveFontPt}pt`,
    lineHeight,
    color: '#000000',
  };

  return (
    <div
      className={`letter-sheet-wrapper flex flex-col items-center ${isPrintFiltered ? 'print-only-target' : 'print-item'}`}
    >
      {/* Card Toolbar (Hidden on Print) */}
      <div className="no-print w-full max-w-[794px] mb-2.5 flex flex-wrap items-center justify-between gap-2 px-3 py-2 bg-white border border-slate-200 rounded-lg">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              {meta.shortLabel}
            </span>
            <span className="text-slate-300">/</span>
            <span className="text-[13px] font-bold text-slate-900 truncate">{template.org}</span>
            {hasManualEdits && (
              <span className="text-[11px] font-medium text-amber-700 bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded">
                Edited
              </span>
            )}
          </div>
          <div className="text-[11px] text-slate-500 truncate">{template.subtitle}</div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          {/* Per-Letter Independent Signature Fine Controls */}
          {signature.dataUrl && signature.enabled && (
            <div className="inline-flex items-center gap-1 bg-slate-50 border border-slate-200 rounded-md px-1.5 py-0.5">
              <button
                type="button"
                onClick={() => onUpdatePlacement({ visible: !placement.visible })}
                title="Show or hide signature on this letter"
                className={`inline-flex items-center gap-1 px-1.5 py-1 text-[11px] font-semibold rounded cursor-pointer ${
                  placement.visible ? 'text-blue-800 bg-blue-100/70' : 'text-slate-500'
                }`}
              >
                <PenTool className="w-3 h-3" />
                {placement.visible ? 'Sig' : 'Off'}
              </button>

              {placement.visible && (
                <>
                  <button
                    type="button"
                    onClick={() => onUpdatePlacement({ rotation: placement.rotation - 5 })}
                    title="Rotate left 5°"
                    className="p-1 text-slate-600 hover:text-slate-900 hover:bg-slate-200 rounded cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                  </button>
                  <span className="font-mono-num text-[10.5px] font-semibold text-slate-700 min-w-[28px] text-center">
                    {placement.rotation}°
                  </span>
                  <button
                    type="button"
                    onClick={() => onUpdatePlacement({ rotation: placement.rotation + 5 })}
                    title="Rotate right 5°"
                    className="p-1 text-slate-600 hover:text-slate-900 hover:bg-slate-200 rounded cursor-pointer"
                  >
                    <RotateCw className="w-3 h-3" />
                  </button>
                  <span className="text-slate-300">|</span>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdatePlacement({ scale: Math.max(8, placement.scale - 2) })
                    }
                    title="Smaller signature"
                    className="p-1 text-slate-600 hover:text-slate-900 hover:bg-slate-200 rounded cursor-pointer"
                  >
                    <Minus className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdatePlacement({ scale: Math.min(48, placement.scale + 2) })
                    }
                    title="Larger signature"
                    className="p-1 text-slate-600 hover:text-slate-900 hover:bg-slate-200 rounded cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={onResetPlacement}
                    title="Reset signature position & angle on this letter"
                    className="px-1.5 py-0.5 text-[10.5px] font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-200 rounded cursor-pointer"
                  >
                    Reset
                  </button>
                </>
              )}
            </div>
          )}

          {hasManualEdits && (
            <button
              type="button"
              onClick={handleResetEdits}
              title="Reset text back to template"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11.5px] font-semibold text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-md transition-colors cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Text
            </button>
          )}
          <button
            type="button"
            onClick={onShuffle}
            title={`Switch to another ${meta.shortLabel} letter`}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11.5px] font-semibold text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md transition-colors cursor-pointer whitespace-nowrap"
          >
            <Shuffle className="w-3.5 h-3.5" />
            Shuffle
          </button>
          <button
            type="button"
            onClick={onPrintSingle}
            title="Print or save only this letter as PDF"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11.5px] font-semibold text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md transition-colors cursor-pointer whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5" />
            Print One
          </button>
          <button
            type="button"
            onClick={onRemove}
            title="Remove this letter"
            className="inline-flex items-center justify-center p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* True-Sized Scale Container */}
      <div
        className="letter-scale-box mx-auto relative transition-all duration-150"
        style={{
          width: `${Math.round(measuredSize.width * scaleFactor)}px`,
          height: `${Math.round(measuredSize.height * scaleFactor)}px`,
        }}
      >
        <article
          ref={sheetRef}
          onClick={() => setSigSelected(false)}
          className={`letter-sheet origin-top-left ${hasFullFrame ? 'has-full-frame' : ''}`}
          style={
            {
              transform: scaleFactor === 1 ? undefined : `scale(${scaleFactor})`,
              '--letter-font-size': `${effectiveFontPt}pt`,
              '--letter-line-height': String(lineHeight),
              '--letter-para-gap': paraGap,
              color: '#000000',
            } as CSSProperties
          }
        >
          {getSheetFrameDecor()}

          {/* Header Image */}
          <div className={`w-full shrink-0 ${headerWrapClass}`}>
            <img
              src={`${imgBase}/header.png`}
              alt={`${template.org} Letterhead`}
              className="w-full h-auto block select-none"
              draggable={false}
            />
          </div>

          {/* Optional Ref / Date Split Bar */}
          {renderRefBar()}

          {/* Boxed-body templates */}
          {template.frameStyle === 'red-box' ||
          template.frameStyle === 'crimson-inner-box' ||
          template.frameStyle === 'gray-box-body' ||
          template.frameStyle === 'teal-rounded-box' ? (
            <div className="flex-1 flex flex-col">
              {template.id === 'mosque-abu-gamal' ? (
                <>
                  <div
                    key={`${syncKey}-top`}
                    contentEditable
                    suppressContentEditableWarning
                    onInput={() => setHasManualEdits(true)}
                    style={proseInlineStyle}
                    className={`letter-prose px-[15mm] pt-1.5 pb-1 ${
                      template.fontFamily === 'serif' ? 'is-serif' : ''
                    }`}
                  >
                    <div className="text-right font-medium letter-para">{formattedDate}</div>
                    <div className="whitespace-pre-line letter-para">{effectiveAddress}</div>
                    {template.salutation && (
                      <div className="letter-para">{template.salutation}</div>
                    )}
                  </div>
                  <div className={`${boxContainerClass} relative`}>
                    <div
                      key={syncKey}
                      contentEditable
                      suppressContentEditableWarning
                      onInput={() => setHasManualEdits(true)}
                      style={proseInlineStyle}
                      className={`letter-prose relative z-10 ${bodyPadClass} ${
                        template.fontFamily === 'serif' ? 'is-serif' : ''
                      }`}
                    >
                      <div className={titleClasses}>{resolvedTitle}</div>
                      {resolvedParagraphs.map((para, idx) => (
                        <p key={idx} className="letter-para text-left whitespace-pre-line">
                          {para}
                        </p>
                      ))}
                      {!template.closingInSig && template.closingLine && (
                        <div className="letter-closing whitespace-pre-line">
                          {template.closingLine}
                        </div>
                      )}
                    </div>
                    {renderSignatureZone()}
                  </div>
                </>
              ) : (
                <div className={`${boxContainerClass} relative`}>
                  {template.watermark === 'scales' && <ScalesWatermark />}
                  <div
                    key={syncKey}
                    contentEditable
                    suppressContentEditableWarning
                    onInput={() => setHasManualEdits(true)}
                    style={proseInlineStyle}
                    className={`letter-prose relative z-10 ${bodyPadClass} ${
                      template.fontFamily === 'serif' ? 'is-serif' : ''
                    }`}
                  >
                    {template.dateMode === 'right' && (
                      <div className="text-right font-medium letter-para">{formattedDate}</div>
                    )}
                    {template.dateMode === 'left' && (
                      <div className="text-left font-medium letter-para">{formattedDate}</div>
                    )}
                    <div className="whitespace-pre-line letter-para">{effectiveAddress}</div>
                    {template.salutation && (
                      <div className="letter-para">{template.salutation}</div>
                    )}
                    <div className={titleClasses}>{resolvedTitle}</div>
                    {resolvedParagraphs.map((para, idx) => (
                      <p key={idx} className="letter-para text-left whitespace-pre-line">
                        {para}
                      </p>
                    ))}
                    {!template.closingInSig && template.closingLine && (
                      <div className="letter-closing whitespace-pre-line">
                        {template.closingLine}
                      </div>
                    )}
                  </div>
                  {renderSignatureZone()}
                </div>
              )}
            </div>
          ) : (
            /* Standard full-width / left-striped / outer-boxed layout */
            <div className={`relative ${hasFullFrame ? 'flex-1 flex flex-col' : ''}`}>
              {template.watermark === 'scales' && <ScalesWatermark />}

              <div
                key={syncKey}
                contentEditable
                suppressContentEditableWarning
                onInput={() => setHasManualEdits(true)}
                style={proseInlineStyle}
                className={`letter-prose relative z-10 ${bodyPadClass} ${
                  template.fontFamily === 'serif' ? 'is-serif' : ''
                }`}
              >
                {template.dateMode === 'right' && (
                  <div className="text-right font-medium letter-para">{formattedDate}</div>
                )}
                {template.dateMode === 'left' && (
                  <div className="text-left font-medium letter-para">{formattedDate}</div>
                )}

                <div className="whitespace-pre-line letter-para">{effectiveAddress}</div>

                {template.salutation && (
                  <div className="letter-para">{template.salutation}</div>
                )}

                <div className={titleClasses}>{resolvedTitle}</div>

                {resolvedParagraphs.map((para, idx) => (
                  <p key={idx} className="letter-para text-left whitespace-pre-line">
                    {para}
                  </p>
                ))}

                {!template.closingInSig && template.closingLine && (
                  <div className="letter-closing whitespace-pre-line">
                    {template.closingLine}
                  </div>
                )}
              </div>

              {renderSignatureZone()}
            </div>
          )}

          {/* Optional Bottom Footer Banner */}
          {template.hasFooterImg && (
            <div
              className={`mt-auto shrink-0 ${
                template.frameStyle === 'left-blue-stripe'
                  ? 'w-[15.8mm] pb-[3mm]'
                  : template.frameStyle === 'gray-box-full'
                    ? 'w-full px-[10.6mm] pb-[10.5mm]'
                    : 'w-full px-0 pb-[3mm]'
              }`}
            >
              <img
                src={`${imgBase}/footer.png`}
                alt={`${template.org} Footer`}
                className="w-full h-auto block select-none"
                draggable={false}
              />
            </div>
          )}
        </article>
      </div>
    </div>
  );
}
