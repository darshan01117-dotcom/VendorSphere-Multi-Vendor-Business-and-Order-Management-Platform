import { useEffect, useRef, useState } from "react";
import { PRODUCT_FALLBACK_IMAGE, resolveProductImageUrl } from "../../utils/productImages.js";

export default function ProductImage({
  src,
  alt = "VendorSphere product photograph",
  aspectClass = "aspect-[4/3]",
  paddingClass = "p-3",
  containerClassName = "",
  imgClassName = "",
  loading = "lazy",
  sizes = "(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw",
}) {
  const resolvedSrc = resolveProductImageUrl(src);
  const [currentSrc, setCurrentSrc] = useState(resolvedSrc);
  const [isLoaded, setIsLoaded] = useState(false);
  const [didFallback, setDidFallback] = useState(false);
  const imgRef = useRef(null);

  useEffect(() => {
    const nextSrc = resolveProductImageUrl(src);
    setCurrentSrc(nextSrc);
    setDidFallback(false);
    setIsLoaded(Boolean(imgRef.current?.complete && imgRef.current?.naturalWidth > 0));
  }, [src]);

  function handleLoad() {
    setIsLoaded(true);
  }

  function handleError() {
    if (!didFallback && currentSrc !== PRODUCT_FALLBACK_IMAGE) {
      setDidFallback(true);
      setCurrentSrc(PRODUCT_FALLBACK_IMAGE);
    }
    setIsLoaded(true);
  }

  return (
    <div
      className={`relative flex items-center justify-center overflow-hidden bg-white ${aspectClass} ${paddingClass} ${containerClassName}`}
    >
      {!isLoaded && (
        <div
          aria-hidden="true"
          className="absolute inset-0 animate-pulse bg-slate-100"
        />
      )}
      <img
        ref={imgRef}
        src={currentSrc}
        alt={alt}
        loading={loading}
        decoding="async"
        sizes={sizes}
        onLoad={handleLoad}
        onError={handleError}
        className={`max-h-full max-w-full object-contain transition-opacity duration-200 ${
          isLoaded ? "opacity-100" : "opacity-0"
        } ${imgClassName}`}
      />
    </div>
  );
}
