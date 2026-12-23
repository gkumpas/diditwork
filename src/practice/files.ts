import type { RawTable } from '../data/parseFile';
import { parseCsv, parseXlsx } from '../data/parseFile';
import type { PracticeFile } from '../ui/practice';
import taqueriaUrl from './files/taqueria-happy-hour.csv?url';
import flowersUrl from './files/flower-shop-items.csv?url';
import panaderiaUrl from './files/panaderia-ventas.xlsx?url';
import foodtruckUrl from './files/food-truck-new-menu.csv?url';

/** Where each practice file is served, for the Guide's download links (same origin, hashed name). */
export const PRACTICE_URL: Record<PracticeFile['id'], string> = {
  taqueria: taqueriaUrl,
  flowers: flowersUrl,
  panaderia: panaderiaUrl,
  foodtruck: foodtruckUrl,
};

/**
 * The file's contents, loaded as a separate chunk only when someone opens that shop, so the app
 * itself stays small. Dynamic import rather than fetch: the app makes no network calls of its own.
 */
const LOADERS: Record<PracticeFile['id'], () => Promise<RawTable>> = {
  taqueria: () => import('./files/taqueria-happy-hour.csv?raw').then((m) => parseCsv(m.default)),
  flowers: () => import('./files/flower-shop-items.csv?raw').then((m) => parseCsv(m.default)),
  foodtruck: () => import('./files/food-truck-new-menu.csv?raw').then((m) => parseCsv(m.default)),
  panaderia: () => import('./files/panaderia-ventas.xlsx?inline').then((m) => parseXlsx(dataUrlToBuffer(m.default))),
};

export function loadPracticeTable(id: PracticeFile['id']): Promise<RawTable> {
  return LOADERS[id]();
}

function dataUrlToBuffer(url: string): ArrayBuffer {
  const bin = atob(url.slice(url.indexOf(',') + 1));
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes.buffer;
}
