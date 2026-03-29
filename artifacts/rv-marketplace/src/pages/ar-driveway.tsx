import { useState, useEffect, useCallback, useRef, Component } from "react";
import type { ReactNode } from "react";
import { useSearch, Link } from "wouter";
import { Caravan, Smartphone, Ruler, RotateCcw, Info, X, ChevronDown, QrCode, ArrowLeft, Monitor, Apple } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";

interface RVDimensions {
  id: string;
  label: string;
  lengthFt: number;
  widthFt: number;
  heightFt: number;
}

const RV_PRESETS: RVDimensions[] = [
  { id: "travel-trailer-28", label: "28' Travel Trailer", lengthFt: 28, widthFt: 8,   heightFt: 11 },
  { id: "fifth-wheel-36",    label: "36' Fifth Wheel",    lengthFt: 36, widthFt: 8.5, heightFt: 13 },
  { id: "class-a-40",        label: "40' Class A Motorhome", lengthFt: 40, widthFt: 8.5, heightFt: 12.5 },
  { id: "class-c-25",        label: "25' Class C Motorhome", lengthFt: 25, widthFt: 8,   heightFt: 11 },
  { id: "class-b-19",        label: "19' Class B Van",    lengthFt: 19, widthFt: 7,   heightFt: 9.5 },
];

const FEET_TO_M = 0.3048;

// Real 3D motorhome model served from public/models/
const RV_MODEL_URL = "/models/rv-motorhome.glb";

function hasWebGL(): boolean {
  try {
    const canvas = document.createElement("canvas");
    return !!(canvas.getContext("webgl") || canvas.getContext("experimental-webgl"));
  } catch {
    return false;
  }
}

function isIOS(): boolean {
  return /iPhone|iPad|iPod/i.test(navigator.userAgent);
}

class ModelViewerErrorBoundary extends Component<
  { children: ReactNode; fallback: ReactNode },
  { hasError: boolean }
> {
  constructor(props: { children: ReactNode; fallback: ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

function HowItWorksModal({ onClose }: { onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="bg-white rounded-2xl max-w-md w-full p-6 relative shadow-2xl">
        <button onClick={onClose} className="absolute top-4 right-4 text-zinc-400 hover:text-zinc-600">
          <X className="h-5 w-5" />
        </button>
        <h3 className="text-lg font-bold text-[#1b1c1c] mb-4">How It Works</h3>
        <ol className="space-y-3 text-sm text-zinc-600">
          <li className="flex gap-3">
            <span className="flex-shrink-0 w-6 h-6 rounded-full bg-[#004329] text-white text-xs flex items-center justify-center font-bold">1</span>
            <span>Select an RV size from the dropdown, or arrive here from a listing page with dimensions pre-loaded.</span>
          </li>
          <li className="flex gap-3">
            <span className="flex-shrink-0 w-6 h-6 rounded-full bg-[#004329] text-white text-xs flex items-center justify-center font-bold">2</span>
            <span>Tap <strong>"Place RV in My Driveway"</strong> and allow camera access when prompted. Works best on Android.</span>
          </li>
          <li className="flex gap-3">
            <span className="flex-shrink-0 w-6 h-6 rounded-full bg-[#004329] text-white text-xs flex items-center justify-center font-bold">3</span>
            <span>Point your phone at the ground. Move slowly so the AR system can detect the surface.</span>
          </li>
          <li className="flex gap-3">
            <span className="flex-shrink-0 w-6 h-6 rounded-full bg-[#004329] text-white text-xs flex items-center justify-center font-bold">4</span>
            <span>Tap the driveway to place the RV. One finger to move, two fingers to rotate.</span>
          </li>
          <li className="flex gap-3">
            <span className="flex-shrink-0 w-6 h-6 rounded-full bg-[#004329] text-white text-xs flex items-center justify-center font-bold">5</span>
            <span>Check if it fits! The box is drawn to the real dimensions of the RV.</span>
          </li>
        </ol>
        <button
          onClick={onClose}
          className="mt-5 w-full py-3 bg-[#004329] text-white rounded-xl font-semibold hover:bg-[#003320] transition"
        >
          Got it
        </button>
      </div>
    </div>
  );
}

function NoWebGLFallback({ model }: { model: RVDimensions }) {
  return (
    <div className="w-full h-[400px] bg-zinc-100 rounded-2xl flex flex-col items-center justify-center gap-4 px-6 text-center border-2 border-dashed border-zinc-300">
      <Monitor className="h-10 w-10 text-zinc-400" />
      <div>
        <p className="font-semibold text-zinc-600 mb-1">3D viewer requires a compatible device</p>
        <p className="text-sm text-zinc-400 max-w-xs">
          Open this page on your phone or a desktop with a modern GPU to use the 3D and AR viewer.
        </p>
      </div>
      <div className="bg-white rounded-xl px-4 py-2 flex gap-4 text-xs text-zinc-500">
        <span><strong>{model.lengthFt}ft</strong> long</span>
        <span><strong>{model.widthFt}ft</strong> wide</span>
        <span><strong>{model.heightFt}ft</strong> tall</span>
      </div>
    </div>
  );
}

function iOSNoArNotice({ model }: { model: RVDimensions }) {
  return (
    <div className="w-full rounded-2xl overflow-hidden border border-zinc-200 bg-white">
      <div className="bg-zinc-50 border-b border-zinc-200 px-5 py-3 flex items-center gap-2">
        <Apple className="h-4 w-4 text-zinc-500" />
        <span className="text-sm font-semibold text-zinc-600">iPhone / iPad Detected</span>
      </div>
      <div className="p-5 text-sm text-zinc-600 space-y-3">
        <p>
          <strong>AR placement works on Android.</strong> On iPhone and iPad, Apple's AR requires
          a USDZ file format which we're still rolling out.
        </p>
        <p>
          In the meantime you can still <strong>view the 3D model</strong> by rotating and
          zooming it below, and use the <strong>dimension cards</strong> to check if it fits.
        </p>
        <div className="flex gap-3 text-xs text-zinc-400 border-t border-zinc-100 pt-3">
          <span><strong className="text-[#004329]">{model.lengthFt} ft</strong> long</span>
          <span><strong className="text-[#004329]">{model.widthFt} ft</strong> wide</span>
          <span><strong className="text-[#004329]">{model.heightFt} ft</strong> tall</span>
        </div>
      </div>
    </div>
  );
}

function ModelViewerInner({ model }: { model: RVDimensions }) {
  const [mvLoaded, setMvLoaded] = useState(false);
  const [webglOk, setWebglOk] = useState<boolean | null>(null);
  const [onIOS, setOnIOS] = useState(false);
  const [modelScale, setModelScale] = useState("1 1 1");
  const mvRef = useRef<HTMLElement | null>(null);
  const nativeDimsRef = useRef<{ l: number; w: number; h: number } | null>(null);
  const modelUrl = `${import.meta.env.BASE_URL}models/rv-motorhome.glb`;

  const computeAndApplyScale = useCallback((m: RVDimensions) => {
    if (!nativeDimsRef.current) return;
    const { l: nL, w: nW, h: nH } = nativeDimsRef.current;
    if (!nL || !nW || !nH) return;
    const targetL = m.lengthFt * FEET_TO_M;
    const targetW = m.widthFt * FEET_TO_M;
    const targetH = m.heightFt * FEET_TO_M;
    const sx = targetL / nL;
    const sy = targetH / nH;
    const sz = targetW / nW;
    setModelScale(`${sx.toFixed(4)} ${sy.toFixed(4)} ${sz.toFixed(4)}`);
  }, []);

  useEffect(() => {
    const ok = hasWebGL();
    setWebglOk(ok);
    setOnIOS(isIOS());
    if (ok) {
      import("@google/model-viewer").then(() => setMvLoaded(true));
    }
  }, []);

  // Attach 'load' event listener to model-viewer custom element (not a React synthetic event)
  useEffect(() => {
    if (!mvLoaded) return;
    const mv = mvRef.current as (HTMLElement & {
      getDimensions?: () => { x: number; y: number; z: number };
    }) | null;
    if (!mv) return;
    const onLoad = () => {
      try {
        if (mv.getDimensions) {
          const dims = mv.getDimensions();
          // dims.x = width, dims.y = height, dims.z = depth/length in model-viewer
          // We treat the longest horizontal axis as length
          const horizontal = [dims.x, dims.z];
          const nL = Math.max(...horizontal);
          const nW = Math.min(...horizontal);
          const nH = dims.y;
          nativeDimsRef.current = { l: nL, w: nW, h: nH };
          computeAndApplyScale(model);
        }
      } catch (e) {
        console.warn("model-viewer getDimensions failed:", e);
      }
    };
    mv.addEventListener("load", onLoad);
    return () => mv.removeEventListener("load", onLoad);
  }, [mvLoaded, model, computeAndApplyScale]);

  useEffect(() => {
    computeAndApplyScale(model);
  }, [model, computeAndApplyScale]);

  if (webglOk === false) return <NoWebGLFallback model={model} />;

  if (!mvLoaded) {
    return (
      <div className="w-full h-[400px] bg-zinc-100 rounded-2xl flex items-center justify-center">
        <div className="text-center text-zinc-400">
          <div className="w-8 h-8 border-2 border-zinc-300 border-t-[#004329] rounded-full animate-spin mx-auto mb-3" />
          <p className="text-sm">Loading 3D motorhome model…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {onIOS && iOSNoArNotice({ model })}
      <div className="relative w-full">
        <model-viewer
          ref={(el) => { mvRef.current = el as HTMLElement | null; }}
          src={modelUrl}
          alt={`3D model of a ${model.label} — ${model.lengthFt} ft long, ${model.widthFt} ft wide, ${model.heightFt} ft tall`}
          ar
          ar-modes="webxr scene-viewer"
          ar-scale="fixed"
          camera-controls
          touch-action="pan-y"
          auto-rotate
          shadow-intensity="1"
          environment-image="neutral"
          scale={modelScale}
          style={{
            width: "100%",
            height: "400px",
            borderRadius: "1rem",
            backgroundColor: "#f5f3f3",
          }}
        >
          <button
            slot="ar-button"
            style={{
              position: "absolute",
              bottom: "1rem",
              left: "50%",
              transform: "translateX(-50%)",
              padding: "0.75rem 1.5rem",
              background: "#004329",
              color: "white",
              borderRadius: "9999px",
              fontWeight: 600,
              fontSize: "0.875rem",
              display: "flex",
              alignItems: "center",
              gap: "0.5rem",
              border: "none",
              cursor: "pointer",
              boxShadow: "0 4px 16px rgba(0,67,41,0.4)",
            }}
          >
            📍 Place RV in My Driveway
          </button>
        </model-viewer>

        <div className="absolute top-3 right-3 bg-[#1b1c1c]/80 text-white text-xs rounded-xl px-3 py-2 space-y-1 backdrop-blur-sm">
          <div className="flex items-center gap-1.5">
            <Ruler className="h-3 w-3" />
            <span>{model.lengthFt} ft long</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Ruler className="h-3 w-3 rotate-90" />
            <span>{model.widthFt} ft wide</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Ruler className="h-3 w-3" />
            <span>{model.heightFt} ft tall</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function ARViewer({ model }: { model: RVDimensions }) {
  return (
    <ModelViewerErrorBoundary fallback={<NoWebGLFallback model={model} />}>
      <ModelViewerInner model={model} />
    </ModelViewerErrorBoundary>
  );
}

export function ARDriveway() {
  const search = useSearch();
  const params = new URLSearchParams(search);

  const [selectedModel, setSelectedModel] = useState<RVDimensions>(RV_PRESETS[0]);
  const [showHowTo, setShowHowTo] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const mobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
    setIsMobile(mobile);
    const visited = localStorage.getItem("ar-driveway-visited");
    if (!visited && mobile) {
      setShowHowTo(true);
      localStorage.setItem("ar-driveway-visited", "true");
    }
  }, []);

  useEffect(() => {
    const lengthParam = params.get("length");
    const widthParam = params.get("width");
    const heightParam = params.get("height");
    const nameParam = params.get("name");
    if (lengthParam) {
      setSelectedModel((prev) => ({
        ...prev,
        id: "custom",
        label: nameParam || `${lengthParam}' RV`,
        lengthFt: parseFloat(lengthParam),
        widthFt: widthParam ? parseFloat(widthParam) : prev.widthFt,
        heightFt: heightParam ? parseFloat(heightParam) : prev.heightFt,
      }));
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  const handleReset = useCallback(() => {
    setSelectedModel(RV_PRESETS[0]);
  }, []);

  const arUrl = typeof window !== "undefined" ? window.location.href : "";

  return (
    <>
      {showHowTo && <HowItWorksModal onClose={() => setShowHowTo(false)} />}

      <div className="min-h-screen bg-[#faf9f8]">
        <header className="border-b border-zinc-200 bg-white sticky top-0 z-40">
          <div className="max-w-2xl mx-auto px-4 h-16 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Link href="/">
                <button className="text-zinc-400 hover:text-[#004329] transition mr-1">
                  <ArrowLeft className="h-5 w-5" />
                </button>
              </Link>
              <Caravan className="h-5 w-5 text-[#004329]" />
              <span className="font-display font-bold text-[#1b1c1c]">Driveway Fit Check</span>
            </div>
            <button
              onClick={() => setShowHowTo(true)}
              className="flex items-center gap-1 text-sm text-[#004329] hover:text-[#003320] font-medium"
            >
              <Info className="h-4 w-4" />
              How It Works
            </button>
          </div>
        </header>

        <main className="max-w-2xl mx-auto px-4 py-8">
          <div className="text-center mb-8">
            <h1 className="text-3xl font-display font-black text-[#1b1c1c] mb-3 tracking-tight">
              See If This RV Fits<br />in Your Driveway
            </h1>
            <p className="text-zinc-500 max-w-md mx-auto text-sm leading-relaxed">
              Use your phone's camera to place a life-size RV in your driveway.
              Check length, width, and clearance before you buy.
            </p>
          </div>

          <div className="mb-6">
            <label className="block text-sm font-semibold text-zinc-700 mb-2">Select RV Size</label>
            <div className="relative">
              <select
                value={selectedModel.id}
                onChange={(e) => {
                  const found = RV_PRESETS.find((p) => p.id === e.target.value);
                  if (found) setSelectedModel(found);
                }}
                className="w-full appearance-none bg-white border border-zinc-300 rounded-xl px-4 py-3 pr-10 text-[#1b1c1c] font-medium focus:ring-2 focus:ring-[#004329] focus:border-[#004329] outline-none"
              >
                {RV_PRESETS.map((preset) => (
                  <option key={preset.id} value={preset.id}>
                    {preset.label} — {preset.lengthFt}L × {preset.widthFt}W × {preset.heightFt}H ft
                  </option>
                ))}
                {selectedModel.id === "custom" && (
                  <option value="custom">{selectedModel.label} (from listing)</option>
                )}
              </select>
              <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-5 w-5 text-zinc-400 pointer-events-none" />
            </div>
          </div>

          <ARViewer model={selectedModel} />

          {isMobile && (
            <p className="text-center text-sm text-[#004329] mt-3 font-semibold">
              Tap "Place RV in My Driveway" above to start AR (Android only)
            </p>
          )}

          {!isMobile && (
            <div className="mt-6 bg-[#004329] rounded-2xl p-8 text-center">
              <div className="flex items-center justify-center gap-2 mb-3">
                <QrCode className="h-5 w-5 text-[#aff1c8]" />
                <h3 className="font-bold text-white">Scan to View in Your Driveway</h3>
              </div>
              <p className="text-sm text-white/70 mb-6 max-w-sm mx-auto">
                Scan with your Android phone's camera to place this RV at life-size scale
                in your actual driveway using augmented reality.
              </p>
              <div className="inline-block bg-white p-4 rounded-2xl shadow-lg">
                <QRCodeSVG
                  value={arUrl}
                  size={180}
                  bgColor="#ffffff"
                  fgColor="#004329"
                  level="M"
                  includeMargin={false}
                />
              </div>
              <div className="mt-4 flex items-center justify-center gap-2 text-xs text-white/50">
                <Smartphone className="h-3.5 w-3.5" />
                <span>AR placement works on Android · 3D view works on all devices</span>
              </div>
            </div>
          )}

          <div className="grid grid-cols-3 gap-3 mt-6">
            {[
              { label: "Length", value: selectedModel.lengthFt },
              { label: "Width",  value: selectedModel.widthFt },
              { label: "Height", value: selectedModel.heightFt },
            ].map(({ label, value }) => (
              <div key={label} className="bg-white border border-zinc-200 rounded-2xl p-4 text-center">
                <p className="text-2xl font-black text-[#004329]">
                  {value}<span className="text-sm font-normal text-zinc-400"> ft</span>
                </p>
                <p className="text-xs text-zinc-500 mt-1">{label}</p>
              </div>
            ))}
          </div>

          <button
            onClick={handleReset}
            className="mt-4 w-full flex items-center justify-center gap-2 py-2.5 text-sm text-zinc-500 hover:text-[#004329] transition"
          >
            <RotateCcw className="h-4 w-4" />
            Reset to default size
          </button>

          <div className="mt-8 bg-amber-50 border border-amber-200 rounded-2xl p-4">
            <p className="text-xs text-amber-800 leading-relaxed">
              <strong>Visual guide only.</strong> Always measure your driveway and check local
              parking rules, HOA restrictions, and utility clearances before purchasing.
              The 3D motorhome model is scaled to the selected dimensions but represents a
              Class A motorhome body style. Actual shape varies by RV type and manufacturer.
            </p>
          </div>

          <div className="mt-6 mb-12 space-y-3">
            <h3 className="font-semibold text-[#1b1c1c] text-sm">Tips for the best AR experience</h3>
            <ul className="text-xs text-zinc-500 space-y-2">
              {[
                "Go outside in good lighting — AR works best in daylight.",
                "Point your camera at the ground first and move slowly so the surface can be detected.",
                "Place the model at the start of your driveway to check total length.",
                "Walk around the model to check side clearance and height near garage doors.",
              ].map((tip, i) => (
                <li key={i} className="flex gap-2">
                  <span className="text-[#004329] font-bold">{i + 1}.</span>
                  {tip}
                </li>
              ))}
            </ul>
          </div>
        </main>
      </div>
    </>
  );
}
