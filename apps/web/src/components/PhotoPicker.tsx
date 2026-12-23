import { Camera } from 'lucide-react';
import { useEffect, useId, useState } from 'react';
import { compressImage } from '../lib/image';

/**
 * Área para tomar o elegir una foto. En el celular abre la cámara directamente.
 * Entrega la foto ya reducida para que suba rápido.
 */
export function PhotoPicker({
  onChange,
  hint = 'Hojas, tronco o raíces',
}: {
  onChange: (file: File | null) => void;
  hint?: string;
}) {
  const id = useId();
  const [preview, setPreview] = useState<string | null>(null);

  useEffect(() => () => void (preview && URL.revokeObjectURL(preview)), [preview]);

  async function handle(e: React.ChangeEvent<HTMLInputElement>) {
    const original = e.target.files?.[0];
    if (!original) return;
    const file = await compressImage(original);
    setPreview(URL.createObjectURL(file));
    onChange(file);
  }

  return (
    <label
      htmlFor={id}
      className="relative flex h-[200px] cursor-pointer flex-col items-center justify-center gap-2.5 overflow-hidden rounded-[18px] border-2 border-dashed border-[#9AA89F] bg-white text-moss"
    >
      {preview ? (
        <>
          <img src={preview} alt="Foto elegida" className="absolute inset-0 size-full object-cover" />
          <span className="relative rounded-full bg-white/90 px-3 py-1.5 text-sm font-semibold">
            Cambiar foto
          </span>
        </>
      ) : (
        <>
          <Camera className="size-10" strokeWidth={1.5} aria-hidden="true" />
          <span className="text-[15px] font-semibold">Abrir cámara o galería</span>
          <span className="text-[13px] text-muted">{hint}</span>
        </>
      )}
      <input
        id={id}
        type="file"
        accept="image/*"
        capture="environment"
        className="sr-only"
        onChange={handle}
      />
    </label>
  );
}
