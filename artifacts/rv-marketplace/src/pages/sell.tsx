import { useState } from "react";
import { Layout } from "@/components/layout";
import { SEO } from "@/components/seo";
import { Button, Input } from "@/components/ui-elements";
import { Truck, Check, Upload } from "lucide-react";

const RV_TYPES = [
  { value: "class_a", label: "Class A" },
  { value: "class_b", label: "Class B" },
  { value: "class_c", label: "Class C" },
  { value: "fifth_wheel", label: "Fifth Wheel" },
  { value: "travel_trailer", label: "Travel Trailer" },
  { value: "toy_hauler", label: "Toy Hauler" },
  { value: "popup_camper", label: "Popup Camper" },
];

const CONDITIONS = [
  { value: "excellent", label: "Excellent" },
  { value: "good", label: "Good" },
  { value: "fair", label: "Fair" },
  { value: "needs_work", label: "Needs Work" },
];

export function Sell() {
  const [step, setStep] = useState(1);
  const [submitted, setSubmitted] = useState(false);
  const [photos, setPhotos] = useState<File[]>([]);
  const [form, setForm] = useState({
    year: "",
    make: "",
    model: "",
    type: "",
    condition: "",
    vin: "",
    mileage: "",
    askingPrice: "",
    description: "",
    name: "",
    email: "",
    phone: "",
  });

  const update = (key: string, value: string) => setForm((p) => ({ ...p, [key]: value }));

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setPhotos((prev) => [...prev, ...Array.from(e.target.files!)]);
    }
  };

  const handleSubmit = async () => {
    const r = await fetch("/api/sell", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    if (r.ok) setSubmitted(true);
  };

  if (submitted) {
    return (
      <Layout>
        <div className="flex-1 flex flex-col items-center justify-center py-20 text-center px-4">
          <div className="w-20 h-20 rounded-full bg-green-100 flex items-center justify-center mb-6">
            <Check className="w-10 h-10 text-green-600" />
          </div>
          <h1 className="text-3xl font-display font-bold mb-3">Submission Received!</h1>
          <p className="text-muted-foreground max-w-md">
            Thank you for listing your RV with RV Marketplace. Our team will review your submission and reach out within 1-2 business days.
          </p>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <SEO
        title="Sell Your RV — List for Free on MatchRV"
        description="List your Class A, B, C, Travel Trailer, or Fifth Wheel on MatchRV for free. Reach serious buyers with AI-powered pricing and connect with dealers nationwide."
        canonical="https://matchrv.com/sell"
      />
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="text-center mb-10">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-primary/10 mb-4">
            <Truck className="w-8 h-8 text-primary" />
          </div>
          <h1 className="text-4xl font-display font-bold mb-3">List Your RV</h1>
          <p className="text-lg text-muted-foreground">
            Reach thousands of RV buyers across the Pacific Northwest.
          </p>
        </div>

        <div className="flex items-center justify-center gap-2 mb-8">
          {[1, 2, 3].map((s) => (
            <div key={s} className="flex items-center gap-2">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${s <= step ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}>
                {s < step ? <Check className="w-4 h-4" /> : s}
              </div>
              {s < 3 && <div className={`w-12 h-0.5 ${s < step ? "bg-primary" : "bg-muted"}`} />}
            </div>
          ))}
        </div>

        <div className="bg-card border border-border rounded-2xl p-6 sm:p-8">
          {step === 1 && (
            <div className="space-y-5">
              <h2 className="text-xl font-semibold mb-4">RV Details</h2>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-muted-foreground mb-1 block">Year *</label>
                  <Input type="number" placeholder="2023" value={form.year} onChange={(e) => update("year", e.target.value)} />
                </div>
                <div>
                  <label className="text-sm font-medium text-muted-foreground mb-1 block">Make *</label>
                  <Input placeholder="e.g. Winnebago" value={form.make} onChange={(e) => update("make", e.target.value)} />
                </div>
              </div>
              <div>
                <label className="text-sm font-medium text-muted-foreground mb-1 block">Model *</label>
                <Input placeholder="e.g. Travato 59KL" value={form.model} onChange={(e) => update("model", e.target.value)} />
              </div>
              <div>
                <label className="text-sm font-medium text-muted-foreground mb-1 block">RV Type *</label>
                <select
                  className="h-11 w-full rounded-lg border-2 border-border bg-background px-4 text-sm font-medium outline-none focus:border-primary"
                  value={form.type}
                  onChange={(e) => update("type", e.target.value)}
                >
                  <option value="">Select type...</option>
                  {RV_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                </select>
              </div>
              <div>
                <label className="text-sm font-medium text-muted-foreground mb-1 block">Condition *</label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {CONDITIONS.map((c) => (
                    <button
                      key={c.value}
                      onClick={() => update("condition", c.value)}
                      className={`py-2 px-3 rounded-lg border-2 text-sm font-medium transition-colors ${form.condition === c.value ? "border-primary bg-primary/5 text-primary" : "border-border hover:border-primary/50"}`}
                    >
                      {c.label}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="text-sm font-medium text-muted-foreground mb-1 block">VIN</label>
                <Input placeholder="e.g. 1FDXE45P96HA00001" value={form.vin} onChange={(e) => update("vin", e.target.value)} />
              </div>
              <div>
                <label className="text-sm font-medium text-muted-foreground mb-1 block">Mileage / Hours</label>
                <Input type="number" placeholder="e.g. 45000" value={form.mileage} onChange={(e) => update("mileage", e.target.value)} />
              </div>
              <div>
                <label className="text-sm font-medium text-muted-foreground mb-1 block">Asking Price</label>
                <Input type="number" placeholder="$" value={form.askingPrice} onChange={(e) => update("askingPrice", e.target.value)} />
              </div>
              <div>
                <label className="text-sm font-medium text-muted-foreground mb-1 block">Photos</label>
                <label className="border-2 border-dashed border-border rounded-xl p-6 text-center hover:border-primary/50 transition-colors cursor-pointer flex flex-col items-center gap-2">
                  <Upload className="w-7 h-7 text-muted-foreground" />
                  <span className="text-sm text-muted-foreground">Click to select photos</span>
                  <span className="text-xs text-muted-foreground/70">JPG, PNG — multiple allowed</span>
                  <input type="file" multiple accept="image/*" className="hidden" onChange={handlePhotoChange} />
                </label>
                {photos.length > 0 && (
                  <ul className="mt-2 space-y-1">
                    {photos.map((f, i) => (
                      <li key={i} className="text-xs text-muted-foreground flex items-center gap-2">
                        <Upload className="w-3 h-3 shrink-0" />
                        {f.name}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <Button
                className="w-full"
                disabled={!form.year || !form.make || !form.model || !form.type || !form.condition}
                onClick={() => setStep(2)}
              >
                Continue
              </Button>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-5">
              <h2 className="text-xl font-semibold mb-4">Description</h2>
              <div>
                <label className="text-sm font-medium text-muted-foreground mb-1 block">Description</label>
                <textarea
                  className="w-full min-h-[120px] rounded-lg border-2 border-border bg-background px-4 py-3 text-sm outline-none focus:border-primary resize-y"
                  placeholder="Describe your RV's features, condition, maintenance history..."
                  value={form.description}
                  onChange={(e) => update("description", e.target.value)}
                />
              </div>
              <div className="flex gap-3">
                <Button variant="outline" onClick={() => setStep(1)}>Back</Button>
                <Button className="flex-1" onClick={() => setStep(3)}>Continue</Button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-5">
              <h2 className="text-xl font-semibold mb-4">Contact Information</h2>
              <div>
                <label className="text-sm font-medium text-muted-foreground mb-1 block">Full Name *</label>
                <Input placeholder="Your name" value={form.name} onChange={(e) => update("name", e.target.value)} />
              </div>
              <div>
                <label className="text-sm font-medium text-muted-foreground mb-1 block">Email *</label>
                <Input type="email" placeholder="you@example.com" value={form.email} onChange={(e) => update("email", e.target.value)} />
              </div>
              <div>
                <label className="text-sm font-medium text-muted-foreground mb-1 block">Phone</label>
                <Input type="tel" placeholder="(555) 123-4567" value={form.phone} onChange={(e) => update("phone", e.target.value)} />
              </div>
              <div className="flex gap-3">
                <Button variant="outline" onClick={() => setStep(2)}>Back</Button>
                <Button
                  className="flex-1"
                  disabled={!form.name || !form.email}
                  onClick={handleSubmit}
                >
                  Submit Listing
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}
