import { useEffect, useState } from 'react';
import QRCode from 'qrcode';

export function QrCodeBox({ value, size = 148 }: { value: string; size?: number }) {
  const [dataUrl, setDataUrl] = useState<string>('');

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(value, {
      width: size * 2,
      margin: 2,
      color: {
        dark: '#100D1C',
        light: '#F8F7FC',
      },
    })
      .then((url) => {
        if (active) setDataUrl(url);
      })
      .catch(() => {
        if (active) setDataUrl('');
      });
    return () => {
      active = false;
    };
  }, [value, size]);

  return (
    <div
      className="rounded-xl bg-[#F8F7FC] border-[3px] border-[#100D1C] p-1.5 inline-flex items-center justify-center shrink-0"
      style={{ width: size, height: size, boxShadow: '0 4px 0 #100D1C' }}
    >
      {dataUrl ? (
        <img
          src={dataUrl}
          alt={`QR code to join room`}
          className="w-full h-full object-contain rounded-md"
        />
      ) : (
        <span className="text-xs font-mono text-[#100D1C]/60">QR</span>
      )}
    </div>
  );
}
