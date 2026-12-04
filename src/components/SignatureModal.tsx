import { Check, Eraser, PenTool, RotateCcw, Upload, X } from 'lucide-react';
import { ChangeEvent, PointerEvent, useEffect, useRef, useState } from 'react';

interface SignatureModalProps {
  currentDataUrl: string | null;
  onSave: (dataUrl: string) => void;
  onClearSignature: () => void;
  onClose: () => void;
}

export function SignatureModal({
  currentDataUrl,
  onSave,
  onClearSignature,
  onClose,
}: SignatureModalProps) {
  const [tab, setTab] = useState<'draw' | 'upload'>('draw');
  const [inkColor, setInkColor] = useState<'#0f172a' | '#1e3a8a' | '#1d4ed8'>('#1e3a8a');
  const [strokeWidth, setStrokeWidth] = useState<number>(3);
  const [hasDrawn, setHasDrawn] = useState(false);

  const [rawUploadUrl, setRawUploadUrl] = useState<string | null>(null);
  const [processedUploadUrl, setProcessedUploadUrl] = useState<string | null>(null);
  const [removeBg, setRemoveBg] = useState(true);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawingRef = useRef(false);
  const lastPtRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
  }, [tab]);

  const getCanvasPoint = (e: PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const handlePointerDown = (e: PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    drawingRef.current = true;
    const pt = getCanvasPoint(e);
    lastPtRef.current = pt;
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = inkColor;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, strokeWidth / 2, 0, Math.PI * 2);
    ctx.fill();
    setHasDrawn(true);
  };

  const handlePointerMove = (e: PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current || !lastPtRef.current) return;
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    const pt = getCanvasPoint(e);
    ctx.strokeStyle = inkColor;
    ctx.lineWidth = strokeWidth;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(lastPtRef.current.x, lastPtRef.current.y);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
    lastPtRef.current = pt;
  };

  const handlePointerUp = () => {
    drawingRef.current = false;
    lastPtRef.current = null;
  };

  const clearPad = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx?.clearRect(0, 0, canvas.width, canvas.height);
    setHasDrawn(false);
  };

  // Trim transparent padding around drawn ink so signature scales predictably
  const exportTrimmedCanvas = (): string | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    const { width, height } = canvas;
    const data = ctx.getImageData(0, 0, width, height).data;

    let minX = width,
      minY = height,
      maxX = -1,
      maxY = -1;
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        if (data[(y * width + x) * 4 + 3] > 10) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }
    if (maxX < minX || maxY < minY) return null;

    const pad = 10;
    const sx = Math.max(0, minX - pad);
    const sy = Math.max(0, minY - pad);
    const sw = Math.min(width - sx, maxX - minX + 1 + pad * 2);
    const sh = Math.min(height - sy, maxY - minY + 1 + pad * 2);

    const out = document.createElement('canvas');
    out.width = sw;
    out.height = sh;
    out.getContext('2d')!.drawImage(canvas, sx, sy, sw, sh, 0, 0, sw, sh);
    return out.toDataURL('image/png');
  };

  // Process uploaded image with optional white background removal
  useEffect(() => {
    if (!rawUploadUrl) {
      setProcessedUploadUrl(null);
      return;
    }
    if (!removeBg) {
      setProcessedUploadUrl(rawUploadUrl);
      return;
    }
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      const maxDim = 900;
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
      c.width = Math.round(img.width * scale);
      c.height = Math.round(img.height * scale);
      const ctx = c.getContext('2d')!;
      ctx.drawImage(img, 0, 0, c.width, c.height);
      const imgData = ctx.getImageData(0, 0, c.width, c.height);
      const d = imgData.data;
      for (let i = 0; i < d.length; i += 4) {
        const r = d[i],
          g = d[i + 1],
          b = d[i + 2];
        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        if (lum > 205) {
          d[i + 3] = 0;
        } else if (lum > 165) {
          d[i + 3] = Math.round(((205 - lum) / 40) * 255);
        }
      }
      ctx.putImageData(imgData, 0, 0);
      setProcessedUploadUrl(c.toDataURL('image/png'));
    };
    img.src = rawUploadUrl;
  }, [rawUploadUrl, removeBg]);

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setRawUploadUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleConfirm = () => {
    if (tab === 'draw') {
      const url = exportTrimmedCanvas();
      if (url) {
        onSave(url);
        onClose();
      }
    } else if (processedUploadUrl) {
      onSave(processedUploadUrl);
      onClose();
    }
  };

  return (
    <div className="no-print fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-full max-w-xl bg-white border border-slate-200 rounded-xl shadow-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900">Signature Studio</h3>
            <p className="text-xs text-slate-500">
              Sign directly or import a signature image to place onto your letters
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Mode Tabs */}
        <div className="px-5 pt-3 border-b border-slate-200 flex gap-2">
          <button
            type="button"
            onClick={() => setTab('draw')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold border-b-2 transition-colors cursor-pointer ${
              tab === 'draw'
                ? 'border-slate-900 text-slate-900'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <PenTool className="w-3.5 h-3.5" />
            Draw Signature
          </button>
          <button
            type="button"
            onClick={() => setTab('upload')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold border-b-2 transition-colors cursor-pointer ${
              tab === 'upload'
                ? 'border-slate-900 text-slate-900'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Upload className="w-3.5 h-3.5" />
            Import Image
          </button>
        </div>

        <div className="p-5 space-y-4">
          {tab === 'draw' ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-semibold text-slate-500 uppercase">Ink:</span>
                  {(
                    [
                      { color: '#1e3a8a', label: 'Navy' },
                      { color: '#1d4ed8', label: 'Royal Blue' },
                      { color: '#0f172a', label: 'Black' },
                    ] as const
                  ).map((item) => (
                    <button
                      key={item.color}
                      type="button"
                      onClick={() => setInkColor(item.color)}
                      title={item.label}
                      className={`w-6 h-6 rounded-full border-2 cursor-pointer transition-transform ${
                        inkColor === item.color ? 'border-slate-900 scale-110' : 'border-slate-200'
                      }`}
                      style={{ backgroundColor: item.color }}
                    />
                  ))}
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-semibold text-slate-500 uppercase">Pen:</span>
                  {[2, 3, 5].map((w) => (
                    <button
                      key={w}
                      type="button"
                      onClick={() => setStrokeWidth(w)}
                      className={`px-2 py-0.5 text-[11px] font-semibold rounded border cursor-pointer ${
                        strokeWidth === w
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-white text-slate-700 border-slate-300'
                      }`}
                    >
                      {w === 2 ? 'Fine' : w === 3 ? 'Medium' : 'Bold'}
                    </button>
                  ))}

                  <button
                    type="button"
                    onClick={clearPad}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded cursor-pointer ml-1"
                  >
                    <Eraser className="w-3 h-3" />
                    Clear
                  </button>
                </div>
              </div>

              <div className="relative border-2 border-dashed border-slate-300 rounded-xl bg-slate-50/70 overflow-hidden">
                <canvas
                  ref={canvasRef}
                  width={900}
                  height={320}
                  onPointerDown={handlePointerDown}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerUp}
                  onPointerCancel={handlePointerUp}
                  className="w-full h-[180px] touch-none cursor-crosshair block"
                />
                {!hasDrawn && (
                  <div className="pointer-events-none absolute inset-0 flex items-center justify-center text-xs font-medium text-slate-400">
                    Sign here with mouse, trackpad, or finger
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="space-y-3">
              <label className="block border-2 border-dashed border-slate-300 hover:border-slate-500 rounded-xl p-6 text-center cursor-pointer bg-slate-50 transition-colors">
                <Upload className="w-6 h-6 text-slate-400 mx-auto mb-2" />
                <div className="text-xs font-bold text-slate-800">
                  Choose PNG, JPG, or scanned signature image
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5">
                  White paper backgrounds can be removed automatically below
                </div>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>

              {processedUploadUrl && (
                <div className="p-4 border border-slate-200 rounded-xl bg-[repeating-conic-gradient(#f1f5f9_0%_25%,#ffffff_0%_50%)] bg-[length:16px_16px] flex flex-col items-center gap-3">
                  <img
                    src={processedUploadUrl}
                    alt="Imported signature preview"
                    className="max-h-28 object-contain"
                  />
                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 bg-white px-3 py-1.5 rounded-lg border border-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={removeBg}
                      onChange={(e) => setRemoveBg(e.target.checked)}
                      className="rounded border-slate-300 text-slate-900"
                    />
                    Remove white background (transparent ink)
                  </label>
                </div>
              )}
            </div>
          )}

          {currentDataUrl && (
            <div className="flex items-center justify-between px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg">
              <div className="flex items-center gap-2.5">
                <span className="text-[11px] font-semibold text-slate-500">Current:</span>
                <img
                  src={currentDataUrl}
                  alt="Active saved signature"
                  className="h-7 object-contain"
                />
              </div>
              <button
                type="button"
                onClick={() => {
                  onClearSignature();
                  onClose();
                }}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-red-600 hover:text-red-800 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                Remove Signature
              </button>
            </div>
          )}
        </div>

        <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-200 rounded-lg cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={tab === 'draw' ? !hasDrawn : !processedUploadUrl}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-slate-900 hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-bold rounded-lg cursor-pointer"
          >
            <Check className="w-3.5 h-3.5" />
            Apply Signature to Letters
          </button>
        </div>
      </div>
    </div>
  );
}
