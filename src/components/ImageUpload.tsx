"use client";

import { useRef, useState } from "react";
import { ImagePlus, Loader2, CheckCircle2, AlertCircle, Link2 } from "lucide-react";

export default function ImageUpload({ value, onChange, label = "Image", hint }: {
  value: string;
  onChange: (url: string) => void;
  label?: string;
  hint?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const handleFile = async (file?: File) => {
    if (!file) return;
    setError(""); setSuccess(false);
    if (!/^image\/(jpeg|png|webp|avif)$/.test(file.type) || file.size > 8 * 1024 * 1024) {
      setError("Choose a JPEG, PNG, WebP or AVIF image up to 8 MB.");
      return;
    }
    setUploading(true);
    try {
      const response = await fetch("/api/admin/media/upload-url", {
        method: "POST", credentials: "include", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contentType: file.type, size: file.size }),
      });
      const target = await response.json();
      if (!response.ok || !target.ok || !target.uploadUrl || !target.publicUrl) throw new Error(target.error || "Could not prepare image upload.");
      const upload = await fetch(target.uploadUrl, { method: "PUT", headers: { "Content-Type": file.type }, body: file });
      if (!upload.ok) throw new Error("Image storage rejected the upload. Check the storage bucket CORS settings.");
      onChange(target.publicUrl);
      setSuccess(true);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Image upload failed.");
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  return <div className="space-y-2">
    <label className="block text-xs font-semibold uppercase tracking-widest text-slate-700">{label}</label>
    {hint && <p className="text-xs text-slate-500">{hint}</p>}
    {value ? <div className="relative overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
      <img src={value} alt="Selected image preview" className="h-40 w-full object-cover" />
      <button type="button" onClick={() => onChange("")} className="absolute right-2 top-2 rounded-lg bg-white/95 px-3 py-1.5 text-xs font-semibold text-red-600 shadow">Remove</button>
    </div> : <button type="button" onClick={() => inputRef.current?.click()} disabled={uploading} className="flex w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 p-8 text-slate-500 hover:border-amber-500 hover:bg-amber-50 disabled:opacity-60">
      {uploading ? <Loader2 className="h-7 w-7 animate-spin" /> : <ImagePlus className="h-7 w-7" />}
      <span className="text-sm font-medium">{uploading ? "Uploading image…" : "Choose image to upload"}</span>
      <span className="text-xs">JPEG, PNG, WebP or AVIF · up to 8 MB</span>
    </button>}
    <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp,image/avif" className="hidden" onChange={(event) => void handleFile(event.target.files?.[0])} />
    <div className="flex items-center gap-2">
      <Link2 className="h-4 w-4 shrink-0 text-slate-400" />
      <input value={value} onChange={(event) => { onChange(event.target.value); setError(""); setSuccess(false); }} placeholder="Or paste an HTTPS image URL" className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs" />
    </div>
    {success && <p className="flex items-center gap-1.5 text-xs text-emerald-700"><CheckCircle2 className="h-3.5 w-3.5" /> Image uploaded to managed storage.</p>}
    {error && <p role="alert" className="flex items-center gap-1.5 text-xs text-red-600"><AlertCircle className="h-3.5 w-3.5" /> {error}</p>}
  </div>;
}
