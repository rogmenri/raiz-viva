import type { HealthStatus } from '../api/types';

/**
 * Miniatura del árbol cuando aún no hay foto: un ícono de línea según la especie,
 * sobre fondo arena si necesita revisión o salvia si está bien (como en el prototipo).
 */
export function TreeIcon({
  scientificName,
  health,
  size = 56,
  photoUrl,
}: {
  scientificName?: string;
  health?: HealthStatus;
  size?: number;
  photoUrl?: string;
}) {
  const warm = health === 'CHECK';
  const box = { width: size, height: size };
  if (photoUrl) {
    return <img src={photoUrl} alt="" style={box} className="shrink-0 rounded-xl object-cover" />;
  }
  const stroke = warm ? '#6B4A2E' : '#2F4A3A';
  const genus = scientificName?.split(' ')[0]?.toLowerCase();
  return (
    <div
      style={box}
      className={`flex shrink-0 items-center justify-center rounded-xl ${warm ? 'bg-sand' : 'bg-sage'}`}
    >
      <svg
        width={size * 0.46}
        height={size * 0.46}
        viewBox="0 0 24 24"
        fill="none"
        stroke={stroke}
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        {genus === 'juniperus' ? (
          <>
            <path d="M12 21v-6" />
            <path d="M5 15l7-11 7 11z" />
          </>
        ) : genus === 'ficus' ? (
          <>
            <path d="M12 21v-7" />
            <circle cx="12" cy="9" r="5" />
          </>
        ) : genus === 'ulmus' ? (
          <>
            <path d="M12 21v-9" />
            <path d="M12 12c-3 0-6-2-6-5 2-2 4-2 6 0 2-2 4-2 6 0 0 3-3 5-6 5z" />
          </>
        ) : (
          <>
            <path d="M12 21v-8" />
            <path d="M12 13c-4 0-6-3-6-7 4 0 6 3 6 7z" />
            <path d="M12 13c4 0 6-3 6-7-4 0-6 3-6 7z" />
          </>
        )}
      </svg>
    </div>
  );
}
