import { useEffect, useState } from "react";
import { toDataURL } from "qrcode";

/**
 * Shows a QR code for `url` on the host screen. `size` is the rendered width
 * and height in CSS pixels. Renders an empty placeholder of the same size
 * until the code is ready, or if generating it fails.
 */
export function QrCode(props: { url: string; size?: number }) {
  const { url, size = 320 } = props;
  const [dataUrl, setDataUrl] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    // Doubled width keeps the image sharp on high-density screens.
    toDataURL(url, { width: size * 2, margin: 2, errorCorrectionLevel: "M" }).then(
      (result) => {
        if (!cancelled) setDataUrl(result);
      },
      () => {
        if (!cancelled) setDataUrl(null);
      },
    );

    return () => {
      cancelled = true;
    };
  }, [url, size]);

  if (dataUrl === null) {
    return <div className="qr-code qr-code-empty" style={{ width: size }} />;
  }

  return (
    <img
      className="qr-code"
      src={dataUrl}
      width={size}
      height={size}
      alt="QR code to join the game"
    />
  );
}
