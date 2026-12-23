/** Recuerda el último árbol abierto, para que Diagnóstico y Bitácora lo propongan. */
const KEY = 'raizviva.lastTree';

export const lastTree = {
  get: () => {
    try {
      return localStorage.getItem(KEY);
    } catch {
      return null;
    }
  },
  set: (id: string) => {
    try {
      localStorage.setItem(KEY, id);
    } catch {
      /* almacenamiento no disponible: no pasa nada */
    }
  },
};
