import { useEffect, useState } from "react";
import { Image } from "lucide-react";
import { managedImageId } from "../utils/portfolioImages";
import { requestPortfolioMedia } from "../utils/portfolioMediaApi";

export default function PortfolioImagePreview({ value }) {
  const [preview, setPreview] = useState(null);
  const [failed, setFailed] = useState(false);
  const id = managedImageId(value);

  useEffect(() => {
    if (!id) return;
    const controller = new AbortController();
    let source;
    requestPortfolioMedia({ previewId: id, signal: controller.signal }).then((blob) => {
      if (controller.signal.aborted) return;
      source = URL.createObjectURL(blob);
      setPreview(source);
    }).catch(() => { if (!controller.signal.aborted) setFailed(true); });
    return () => {
      controller.abort();
      if (source) URL.revokeObjectURL(source);
    };
  }, [id]);

  return preview && !failed
    ? <img src={preview} alt="Profile preview" referrerPolicy="no-referrer" className="w-full h-full object-cover" onError={() => setFailed(true)} />
    : <Image size={28} className="text-zinc-700" aria-label="No profile preview" />;
}
