// 16px food icons used by the 붕어빵 포차 / 매점 러시 minigames (public/tycoons.js).
const packFoods = { cola: "soda_coke", pastry: "pastry_brioche", peach: "jam_peach", cheese: "cake_cheese", cider: "soda_sprite" };
const originals = new Set(["jjagyechi", "rabokki", "skewer", "eolbaksa", "ashatchu", "coffee"]);

export function foodPixelPath(itemId) {
  if (originals.has(itemId)) return "original/food/" + itemId;
  return Object.hasOwn(packFoods, itemId) ? "foods/" + packFoods[itemId] : null;
}

export function setFoodPixel(element, itemId) {
  const path = foodPixelPath(itemId);
  element.setAttribute("aria-hidden", "true");
  element.toggleAttribute("data-original-pixel", originals.has(itemId));
  if (path) element.style.setProperty("--food-pixel", 'url("./assets/' + path + '.png")');
}
