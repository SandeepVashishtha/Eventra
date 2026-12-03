"use client";

import React, { useEffect, useRef } from "react";

export default function TicketQrScanner({ onScan }) {
  const onScanRef = useRef(onScan);
  onScanRef.current = onScan;

  useEffect(() => {
    let scanner;
    let cancelled = false;

    async function start() {
      const { Html5QrcodeScanner } = await import("html5-qrcode");
      if (cancelled) return;
      scanner = new Html5QrcodeScanner(
        "eventra-qr-reader",
        { fps: 8, qrbox: { width: 240, height: 240 } },
        false
      );
      scanner.render(
        (decodedText) => {
          if (decodedText) onScanRef.current(decodedText);
        },
        () => {}
      );
    }

    start();

    return () => {
      cancelled = true;
      scanner?.clear().catch(() => {});
    };
  }, []);

  return <div id="eventra-qr-reader" className="overflow-hidden rounded-2xl bg-zinc-50" />;
}
