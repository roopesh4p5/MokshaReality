"use client";

import React, { useId, useState } from "react";
import { ImagePlus, RefreshCw, Star, Trash2, AlertTriangle } from "lucide-react";

async function compressImageIfNeeded(file: File): Promise<File> {
  // Only compress large files (> 1.1 MB) that browsers can render cleanly onto canvas
  if (file.size <= 1_100_000 || file.type === "image/avif") {
    return file;
  }

  return new Promise((resolve) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      const maxDim = 1600;
      let { width, height } = img;
      if (width > maxDim || height > maxDim) {
        const ratio = Math.min(maxDim / width, maxDim / height);
        width = Math.round(width * ratio);
        height = Math.round(height * ratio);
      }

      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        resolve(file);
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob(
        (blob) => {
          if (!blob || blob.size >= file.size) {
            resolve(file);
            return;
          }
          const baseName = file.name.replace(/\.[^.]+$/, "");
          resolve(new File([blob], `${baseName}.jpg`, { type: "image/jpeg" }));
        },
        "image/jpeg",
        0.84
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(file);
    };
    img.src = objectUrl;
  });
}

export function ImageUploadManager({
  images,
  onChange,
  label = "Project / Plot Images",
  helperText = "Upload JPG, PNG, WebP, or AVIF photos. First image is used as the cover photo.",
  compact = false,
  maxImages = 12,
}: {
  images: string[];
  onChange: (nextImages: string[]) => void;
  label?: string;
  helperText?: string;
  compact?: boolean;
  maxImages?: number;
}) {
  const inputId = useId();
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleFiles(fileList: FileList | null) {
    if (!fileList || fileList.length === 0) return;
    setError(null);

    const remaining = maxImages - images.length;
    if (remaining <= 0) {
      setError(`Maximum ${maxImages} images allowed.`);
      return;
    }

    const selected = Array.from(fileList).slice(0, remaining);
    setUploading(true);

    try {
      const nextUrls: string[] = [];
      // Upload in small batches of 3 so serverless payload stays well under limits
      for (let i = 0; i < selected.length; i += 3) {
        const batch = selected.slice(i, i + 3);
        const formData = new FormData();
        for (const f of batch) {
          const processed = await compressImageIfNeeded(f);
          formData.append("files", processed);
        }

        const res = await fetch("/api/media/upload", {
          method: "POST",
          body: formData,
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error || "Image upload failed.");
          break;
        }
        const urls = (data.assets || []).map((a: { url: string }) => a.url);
        nextUrls.push(...urls);
      }

      if (nextUrls.length > 0) {
        onChange([...images, ...nextUrls]);
      }
    } catch {
      setError("Network error while uploading images.");
    } finally {
      setUploading(false);
    }
  }

  function makeCover(index: number) {
    if (index <= 0 || index >= images.length) return;
    const chosen = images[index];
    const rest = images.filter((_, idx) => idx !== index);
    onChange([chosen, ...rest]);
  }

  function removeImage(index: number) {
    onChange(images.filter((_, idx) => idx !== index));
  }

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="block text-xs font-semibold text-[#141418]">{label}</span>
          {!compact && <span className="block text-[11px] text-[#6E685F]">{helperText}</span>}
        </div>

        <label
          htmlFor={inputId}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-[#D8CFC0] bg-white text-xs font-semibold text-[#141418] hover:border-[#C8A46B] cursor-pointer transition ${
            uploading ? "opacity-60 pointer-events-none" : ""
          }`}
        >
          {uploading ? (
            <>
              <RefreshCw className="w-3.5 h-3.5 animate-spin text-[#8A6D3B]" />
              Uploading...
            </>
          ) : (
            <>
              <ImagePlus className="w-3.5 h-3.5 text-[#8A6D3B]" />
              {images.length > 0 ? "Add More Photos" : "Upload Photos"}
            </>
          )}
        </label>
        <input
          id={inputId}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/avif"
          multiple
          className="hidden"
          onChange={(e) => {
            void handleFiles(e.target.files);
            e.target.value = "";
          }}
        />
      </div>

      {error && (
        <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-1.5">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {images.length === 0 ? (
        <label
          htmlFor={inputId}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            void handleFiles(e.dataTransfer.files);
          }}
          className={`block border border-dashed border-[#D8CFC0] hover:border-[#C8A46B] rounded-2xl bg-[#FAF8F5] text-center cursor-pointer transition ${
            compact ? "p-3" : "p-5"
          }`}
        >
          <p className="text-xs text-[#5D5850]">
            {compact
              ? "Drop project / plot images here or click Upload Photos"
              : "Drag & drop plot layout, elevation, or interior photos here, or click Upload Photos"}
          </p>
        </label>
      ) : (
        <div
          className={`grid gap-2.5 ${
            compact ? "grid-cols-3 sm:grid-cols-5" : "grid-cols-2 sm:grid-cols-4"
          }`}
        >
          {images.map((url, idx) => (
            <div
              key={`${url}-${idx}`}
              className="group relative rounded-xl overflow-hidden border border-[#E6DFD3] bg-[#1C1C22] aspect-[4/3]"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={url}
                alt={`Uploaded asset ${idx + 1}`}
                className="w-full h-full object-cover"
              />
              {idx === 0 && (
                <span className="absolute top-1.5 left-1.5 px-2 py-0.5 rounded-full bg-[#121216]/90 text-[#E7CFA4] text-[10px] font-semibold">
                  Cover
                </span>
              )}
              <div className="absolute top-1.5 right-1.5 flex items-center gap-1">
                {idx > 0 && (
                  <button
                    type="button"
                    title="Set as Cover"
                    onClick={() => makeCover(idx)}
                    className="p-1 rounded-lg bg-black/70 text-[#E7CFA4] hover:bg-black"
                  >
                    <Star className="w-3 h-3" />
                  </button>
                )}
                <button
                  type="button"
                  title="Remove Photo"
                  onClick={() => removeImage(idx)}
                  className="p-1 rounded-lg bg-black/70 text-rose-300 hover:bg-rose-800 hover:text-white"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
