// How those one meets in the trade look (data/trade.js, data/artisan.js).
import { SKINS, HAIR_COLORS, HAT_COLORS, JACKET_COLORS, TROUSER_COLORS, SCARF_COLORS } from './look.js';
const L = (skin, hairColor, hair, jacket, extra = {}) => ({ skin: SKINS[skin], hairColor: HAIR_COLORS[hairColor % HAIR_COLORS.length], hair, jacket: JACKET_COLORS[jacket], hatStyle: 'none', beard: 'none', pack: 'none', trousers: TROUSER_COLORS[jacket % 5], ...extra });
export const TRADE_LOOK = {
  berit: L(1, 4, 'bun', 2, { coat: 'plain', hatStyle: 'brim', hat: HAT_COLORS[2], neck: 'scarf', scarf: SCARF_COLORS[0], face: 'glasses' }),
  edla: L(3, 1, 'braids', 1, { coat: 'knitted', hatStyle: 'beanie', hat: HAT_COLORS[1], pack: 'basket' }),
  lund: L(0, 3, 'short', 4, { coat: 'apron', beard: 'short' }), nord: L(2, 0, 'plait', 0, { coat: 'checked', hatStyle: 'cap', hat: HAT_COLORS[0] }), ferry: L(4, 0, 'curly', 2, { hatStyle: 'cap', hat: HAT_COLORS[2], coat: 'knitted' }),
  halden: L(1, 2, 'swept', 3, { coat: 'apron', face: 'glasses' }), vass: L(2, 4, 'short', 4, { coat: 'plain', hatStyle: 'brim', hat: HAT_COLORS[4], beard: 'full' }), asby: L(3, 0, 'long', 3, { coat: 'knitted', neck: 'scarf', scarf: SCARF_COLORS[1] }),
  agda: L(1, 4, 'bun', 1, { coat: 'apron' }), tor: L(2, 4, 'none', 3, { beard: 'full', hatStyle: 'cap', hat: HAT_COLORS[3] }), ingrid: L(3, 0, 'swept', 4, { face: 'glasses', neck: 'scarf', scarf: SCARF_COLORS[2] }), emil: L(0, 2, 'curly', 1, { beard: 'short', coat: 'checked' }),
  saga: L(0, 3, 'short', 2, { coat: 'plain', hatStyle: 'brim', hat: HAT_COLORS[3] }), ove: L(4, 0, 'short', 0, { neck: 'scarf', scarf: SCARF_COLORS[3 % SCARF_COLORS.length] }), mira: L(2, 1, 'plait', 2, { coat: 'knitted' }), jon: L(1, 1, 'long', 1, { hatStyle: 'brim', hat: HAT_COLORS[0], beard: 'short' }),
  elsa: L(1, 2, 'braids', 0, { face: 'freckles' }), bo: L(3, 0, 'short', 4, { coat: 'apron', hatStyle: 'beanie', hat: HAT_COLORS[2] }), liv: L(0, 3, 'plait', 2, { coat: 'knitted', hatStyle: 'beanie', hat: HAT_COLORS[4] }), nils: L(2, 2, 'swept', 3, { face: 'freckles', coat: 'checked' }),
};
