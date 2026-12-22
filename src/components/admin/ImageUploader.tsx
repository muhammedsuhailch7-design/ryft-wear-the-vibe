import { useState, useRef } from "react";
import { Image as ImageIcon, Upload, X, Check, Link as LinkIcon } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createPlaceholderSvg, safeImageUrl } from "@/lib/placeholder";
import { supabase } from "@/integrations/supabase/client";

const MAX_SIDE = 2400;
const SHRINK_ABOVE_BYTES = 1.5 * 1024 * 1024;

/**
 * Resize large photos to at most 2400px on the long side and re-encode them, which usually turns a
 * 10 MB phone photo into well under 1 MB with no visible loss. Returns the original when the picture
 * is already small, is a GIF or SVG, cannot be read by the browser, or would not get smaller.
 */
async function shrinkImage(file: File): Promise<File> {
  if (/^image\/(gif|svg)/.test(file.type)) return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    if (scale === 1 && file.size <= SHRINK_ABOVE_BYTES) {
      bitmap.close();
      return file;
    }
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", 0.88));
    if (!blob || blob.size >= file.size) return file;
    return new File([blob], file.name.replace(/\.[^.]+$/, "") + ".webp", { type: blob.type });
  } catch {
    return file;
  }
}

interface ImageUploaderProps {
  label?: string;
  value: string;
  onChange: (url: string) => void;
  placeholderLabel?: string;
  aspectRatio?: "square" | "hero" | "portrait" | "landscape";
  width?: number;
  height?: number;
  className?: string;
}

export function ImageUploader({
  label,
  value,
  onChange,
  placeholderLabel = "Ryft Image",
  aspectRatio = "square",
  width = 800,
  height = 800,
  className = "",
}: ImageUploaderProps) {
  const [showUrlInput, setShowUrlInput] = useState(false);
  const [urlInput, setUrlInput] = useState(value);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const aspectCls =
    aspectRatio === "hero"
      ? "aspect-[21/9]"
      : aspectRatio === "portrait"
      ? "aspect-[3/4]"
      : aspectRatio === "landscape"
      ? "aspect-[16/9]"
      : "aspect-square";

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast.error("Please upload a valid image file (PNG, JPG, WebP)");
      return;
    }

    const input = e.target;
    const toastId = toast.loading("Uploading image…");
    // Big camera photos are shrunk first so the page stays fast; anything that cannot be shrunk goes up as is.
    const upload = await shrinkImage(file);

    // Upload to Supabase Storage (admins only) and keep just the public URL.
    const ext = (upload.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 5) || "jpg";
    const path = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}.${ext}`;
    const { error } = await supabase.storage.from("site-images").upload(path, upload, {
      contentType: upload.type,
      cacheControl: "31536000",
    });
    if (error) {
      toast.error("Could not upload the image", { id: toastId, description: error.message || "Make sure you are signed in as the store owner." });
      input.value = "";
      return;
    }
    const { data } = supabase.storage.from("site-images").getPublicUrl(path);
    onChange(data.publicUrl);
    setUrlInput(data.publicUrl);
    toast.success("Image uploaded successfully", { id: toastId });
    input.value = "";
  };

  const handleApplyUrl = () => {
    if (!urlInput.trim()) return;
    onChange(urlInput.trim());
    setShowUrlInput(false);
    toast.success("Image URL updated");
  };

  const handleSetPlaceholder = () => {
    const placeholder = createPlaceholderSvg(placeholderLabel, width, height);
    onChange(placeholder);
    setUrlInput(placeholder);
    toast("Reset to neutral placeholder");
  };

  const handleClear = () => {
    onChange("");
    setUrlInput("");
  };

  const displaySrc = safeImageUrl(value, placeholderLabel, width, height);

  return (
    <div className={`space-y-2 ${className}`}>
      {label && <Label className="text-xs font-semibold text-foreground">{label}</Label>}

      <div className="relative group rounded-sm border bg-surface overflow-hidden">
        {/* Preview image */}
        <div className={`relative w-full ${aspectCls} bg-surface overflow-hidden`}>
          <img
            src={displaySrc}
            alt={label || "Upload preview"}
            className="size-full object-cover"
          />
        </div>

        {/* Action toolbar */}
        <div className="p-2.5 bg-card border-t flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-1.5">
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileUpload}
              accept="image/*"
              className="hidden"
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => fileInputRef.current?.click()}
              className="h-7 text-xs gap-1"
            >
              <Upload className="size-3" /> Upload File
            </Button>

            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setShowUrlInput(!showUrlInput)}
              className="h-7 text-xs gap-1"
            >
              <LinkIcon className="size-3" /> URL
            </Button>

            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleSetPlaceholder}
              className="h-7 text-[11px] text-muted-foreground hover:text-foreground"
            >
              Set Placeholder
            </Button>
          </div>

          {value && (
            <button
              type="button"
              onClick={handleClear}
              className="text-muted-foreground hover:text-destructive p-1"
              aria-label="Remove image"
            >
              <X className="size-3.5" />
            </button>
          )}
        </div>

        {/* Collapsible URL input */}
        {showUrlInput && (
          <div className="p-2 bg-surface border-t flex gap-2">
            <Input
              placeholder="Paste image URL..."
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              className="h-8 text-xs"
            />
            <Button type="button" size="sm" onClick={handleApplyUrl} className="h-8 text-xs">
              <Check className="size-3" />
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
