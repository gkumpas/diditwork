/**
 * The systems the "Where do I get this file?" help covers. `checked` is true only once a real
 * export from that system has loaded in the app; the help says so either way.
 */
export const POS = [
  { id: 'square', checked: false, steps: 4 },
  { id: 'clover', checked: false, steps: 4 },
  { id: 'toast', checked: false, steps: 4 },
  { id: 'shopify', checked: false, steps: 4 },
  { id: 'epos', checked: false, steps: 4 },
  { id: 'sheet', checked: true, steps: 2 },
] as const;

export type PosId = (typeof POS)[number]['id'];
