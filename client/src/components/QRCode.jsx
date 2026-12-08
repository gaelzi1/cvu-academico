
import { QRCodeCanvas } from "qrcode.react";

export default function QRCodeCVU({ url }) {
  const descargarQR = () => {
    const canvas = document.getElementById("qr-cvu");

    if (!canvas) return;

    const enlace = document.createElement("a");
    enlace.href = canvas.toDataURL("image/png");
    enlace.download = "CVU-investigador.png";
    enlace.click();
  };

  return (
    <div className="flex flex-col items-center gap-3 rounded-xl border border-slate-200 bg-white p-5">
      <p className="font-semibold text-slate-800">
        Código QR del CVU
      </p>

      <QRCodeCanvas
        id="qr-cvu"
        value={`${window.location.origin}${url}`}
        size={100}
        level="H"
      />

      <p className="text-center text-xs text-slate-500">
        Escanea para consultar el perfil académico.
      </p>

      <button
        onClick={descargarQR}
        className="rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white hover:opacity-90"
      >
        Descargar QR
      </button>
    </div>
  );
}
