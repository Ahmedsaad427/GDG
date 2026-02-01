import { useEffect, useRef, useState } from "react";
import { Html5Qrcode } from "html5-qrcode";

interface QRScannerProps {
  onScan: (result: string) => void;
  onError?: (error: string) => void;
  isActive?: boolean;
}

export function QRScanner({ onScan, onError, isActive = true }: QRScannerProps) {
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const scannerId = "qr-scanner-container";

  useEffect(() => {
    if (!isActive) {
      if (scannerRef.current && isScanning) {
        scannerRef.current.stop().catch(() => {});
        setIsScanning(false);
      }
      return;
    }

    const startScanner = async () => {
      try {
        if (scannerRef.current) {
          await scannerRef.current.stop().catch(() => {});
        }
        
        scannerRef.current = new Html5Qrcode(scannerId);
        
        await scannerRef.current.start(
          { facingMode: "environment" },
          {
            fps: 10,
            qrbox: { width: 250, height: 250 },
          },
          (decodedText) => {
            onScan(decodedText);
          },
          (errorMessage) => {
            // Ignore continuous scan errors
          }
        );
        setIsScanning(true);
      } catch (err: any) {
        console.error("QR Scanner error:", err);
        onError?.(err.message || "Failed to start camera");
      }
    };

    startScanner();

    return () => {
      if (scannerRef.current && isScanning) {
        scannerRef.current.stop().catch(() => {});
      }
    };
  }, [isActive]);

  return (
    <div className="relative">
      <div
        id={scannerId}
        ref={containerRef}
        className="w-full max-w-sm mx-auto rounded-lg overflow-hidden"
        style={{ minHeight: "300px" }}
      />
      {!isScanning && isActive && (
        <div className="absolute inset-0 flex items-center justify-center bg-muted rounded-lg">
          <p className="text-muted-foreground">Starting camera...</p>
        </div>
      )}
    </div>
  );
}
