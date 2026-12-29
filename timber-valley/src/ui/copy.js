// Copying a text, also where the browser has no clipboard to offer: a page that
// is not on https (a phone that plays from a computer at home) has none. Then the
// old way is tried, and if that fails too the text stays selected in its box for
// the player to copy by hand. Never says that it is copied when it is not.
export const BY_HAND = 'Hold a finger on the text to copy it';
// Selects all of a box, on an iPhone as well, where select() alone does not.
export function selectAll(box) { box.focus({ preventScroll: true }); box.select(); try { box.setSelectionRange(0, box.value.length); } catch { /* not a text box */ } }
function oldWay(text, box) {
  const back = document.activeElement, own = box ?? document.createElement('textarea');
  if (!box) { own.value = text; own.readOnly = true; own.style.cssText = 'position:fixed;top:0;left:0;width:1px;height:1px;opacity:0;font-size:16px'; document.body.append(own); }
  selectAll(own); let ok = false; try { ok = document.execCommand('copy'); } catch { /* not here either */ }
  if (!box) { own.remove(); back?.focus?.({ preventScroll: true }); }
  return ok;
}
// `box`, if given, already shows the text. Call it straight from a tap.
export async function copyText(text, box = null) {
  if (box) selectAll(box);
  if (navigator.clipboard?.writeText) { try { await navigator.clipboard.writeText(text); return true; } catch { /* not allowed: the old way */ } }
  return oldWay(text, box);
}
