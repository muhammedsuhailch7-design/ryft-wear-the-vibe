import { useState, useRef } from "react";
import { Image as ImageIcon, Upload, X, Check, Link as LinkIcon } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createPlaceholderSvg, safeImageUrl } from "@/lib/placeholder";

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

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast.error("Please upload a valid image file (PNG, JPG, WebP)");
      return;
    }

    // Limit to reasonable size for base64 storage in localStorage (e.g. 3MB)
    if (file.size > 3.5 * 1024 * 1024) {
      toast.error("Image too large. Please upload an image under 3.5MB");
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const dataUrl = event.target?.result as string;
      if (dataUrl) {
        onChange(dataUrl);
        setUrlInput(dataUrl);
        toast.success("Image uploaded successfully");
      }
    };
    reader.readAsDataURL(file);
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
