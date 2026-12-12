import { useEffect, useRef, useState } from "react";
import { ImagePlus, Link2, RefreshCw, Star, Trash2, UploadCloud } from "lucide-react";
import Button from "../common/Button.jsx";
import ProductImage from "../common/ProductImage.jsx";

const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_FILE_SIZE_BYTES = 2 * 1024 * 1024; // 2 MB

export default function ProductImageUploader({
  images = [],
  onChange = () => {},
  maxFiles = 5,
}) {
  const fileInputRef = useRef(null);
  const replaceInputRef = useRef(null);
  const [replaceTargetId, setReplaceTargetId] = useState(null);
  const [errorMessage, setErrorMessage] = useState("");
  const [urlInput, setUrlInput] = useState("");
  const createdUrlsRef = useRef(new Set());

  useEffect(() => {
    const urls = createdUrlsRef.current;
    return () => {
      urls.forEach((blobUrl) => URL.revokeObjectURL(blobUrl));
      urls.clear();
    };
  }, []);

  function validateFile(file) {
    if (!ACCEPTED_TYPES.includes(file.type)) {
      return `"${file.name}" is not a supported format. Allowed: JPG, PNG, WebP.`;
    }
    if (file.size > MAX_FILE_SIZE_BYTES) {
      return `"${file.name}" exceeds the 2 MB maximum size limit.`;
    }
    return "";
  }

  function buildImageItem(file) {
    const objectUrl = URL.createObjectURL(file);
    createdUrlsRef.current.add(objectUrl);
    return {
      id: `${file.name}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      file,
      url: objectUrl,
      name: file.name,
      sizeBytes: file.size,
      isPrimary: false,
      sourceType: "upload",
    };
  }

  function handleFilesSelected(fileList) {
    setErrorMessage("");
    const selected = Array.from(fileList || []);
    if (!selected.length) return;

    const remainingSlots = maxFiles - images.length;
    if (remainingSlots <= 0) {
      setErrorMessage(`Maximum of ${maxFiles} product images allowed.`);
      return;
    }

    const nextItems = [];
    for (const file of selected.slice(0, remainingSlots)) {
      const validationError = validateFile(file);
      if (validationError) {
        setErrorMessage(validationError);
        continue;
      }
      nextItems.push(buildImageItem(file));
    }

    if (nextItems.length > 0) {
      const merged = [...images, ...nextItems];
      if (!merged.some((img) => img.isPrimary)) {
        merged[0].isPrimary = true;
      }
      onChange(merged);
    }
  }

  function handleReplaceFile(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || !replaceTargetId) return;

    const validationError = validateFile(file);
    if (validationError) {
      setErrorMessage(validationError);
      return;
    }

    setErrorMessage("");
    const replacement = buildImageItem(file);
    const updated = images.map((img) => {
      if (img.id !== replaceTargetId) return img;
      if (img.url?.startsWith("blob:")) {
        URL.revokeObjectURL(img.url);
        createdUrlsRef.current.delete(img.url);
      }
      return { ...replacement, isPrimary: img.isPrimary };
    });

    setReplaceTargetId(null);
    onChange(updated);
  }

  function handleAddExternalUrl() {
    setErrorMessage("");
    const trimmed = urlInput.trim();
    if (!trimmed) return;
    if (images.length >= maxFiles) {
      setErrorMessage(`Maximum of ${maxFiles} product images allowed.`);
      return;
    }
    if (!trimmed.startsWith("https://") && !trimmed.startsWith("http://") && !trimmed.startsWith("/images/")) {
      setErrorMessage("Enter a valid http(s) image URL or /images/ asset path.");
      return;
    }

    const nextItem = {
      id: `url-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      file: null,
      url: trimmed,
      name: trimmed.split("/").pop() || "Product Image",
      sizeBytes: null,
      isPrimary: images.length === 0,
      sourceType: "url",
    };

    onChange([...images, nextItem]);
    setUrlInput("");
  }

  function handleRemove(targetId) {
    const target = images.find((img) => img.id === targetId);
    if (target?.url?.startsWith("blob:")) {
      URL.revokeObjectURL(target.url);
      createdUrlsRef.current.delete(target.url);
    }

    const remaining = images.filter((img) => img.id !== targetId);
    if (remaining.length > 0 && !remaining.some((img) => img.isPrimary)) {
      remaining[0] = { ...remaining[0], isPrimary: true };
    }
    onChange(remaining);
  }

  function handleSetPrimary(targetId) {
    onChange(images.map((img) => ({ ...img, isPrimary: img.id === targetId })));
  }

  return (
    <div className="space-y-4">
      <div
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          handleFilesSelected(e.dataTransfer.files);
        }}
        className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 px-4 py-6 text-center hover:border-brand-500"
      >
        <UploadCloud className="h-8 w-8 text-brand-600" aria-hidden="true" />
        <p className="mt-2 text-sm font-semibold text-navy-950">
          Select or drop product photographs
        </p>
        <p className="mt-1 text-xs text-slate-500">
          JPG, PNG, or WebP up to 2 MB each ({images.length}/{maxFiles} selected)
        </p>

        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={(e) => {
            handleFilesSelected(e.target.files);
            e.target.value = "";
          }}
        />
        <input
          ref={replaceInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={handleReplaceFile}
        />

        <Button
          size="sm"
          variant="outline"
          className="mt-3"
          disabled={images.length >= maxFiles}
          onClick={() => fileInputRef.current?.click()}
        >
          <ImagePlus className="h-4 w-4" aria-hidden="true" />
          Choose Images
        </Button>
      </div>

      {/* Cloud / Hosted URL option for Phase 8 backend compatibility */}
      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Link2
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="url"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            placeholder="Or add cloud/hosted image URL (https://... or /images/products/...)"
            aria-label="Product image URL"
            className="min-h-[40px] w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600"
          />
        </div>
        <Button size="sm" variant="secondary" onClick={handleAddExternalUrl}>
          Add URL
        </Button>
      </div>

      {errorMessage && (
        <p
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700"
        >
          {errorMessage}
        </p>
      )}

      {images.length > 0 && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3">
          {images.map((item) => (
            <div
              key={item.id}
              className={`rounded-xl border bg-white p-2.5 shadow-card ${
                item.isPrimary ? "border-brand-600 ring-1 ring-brand-600" : "border-slate-200"
              }`}
            >
              <ProductImage
                src={item.url}
                alt={item.name}
                aspectClass="aspect-[4/3] w-full"
                paddingClass="p-2"
                containerClassName="rounded-lg border border-slate-100"
              />
              <div className="mt-2 flex items-center justify-between gap-2">
                <span className="truncate text-xs font-medium text-slate-700">{item.name}</span>
                {item.isPrimary && (
                  <span className="shrink-0 rounded bg-brand-50 px-1.5 py-0.5 text-[10px] font-semibold text-brand-700">
                    Primary
                  </span>
                )}
              </div>

              <div className="mt-2 flex flex-wrap gap-1.5">
                {!item.isPrimary && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleSetPrimary(item.id)}
                    aria-label={`Set ${item.name} as primary image`}
                  >
                    <Star className="h-3.5 w-3.5" aria-hidden="true" />
                    Primary
                  </Button>
                )}
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setReplaceTargetId(item.id);
                    replaceInputRef.current?.click();
                  }}
                  aria-label={`Replace ${item.name}`}
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  Replace
                </Button>
                <Button
                  size="sm"
                  variant="danger"
                  onClick={() => handleRemove(item.id)}
                  aria-label={`Remove ${item.name}`}
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
