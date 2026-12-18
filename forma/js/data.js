"use strict";

// Каталог отделён от логики корзины. Цена указана в тенге.
const PRODUCTS = Object.freeze({
  arc:   { name: "Arc 01",   price: 44900 },
  fold:  { name: "Fold 02",  price: 12900 },
  line:  { name: "Line 03",  price: 79900 },
  still: { name: "Still 04", price: 16900 },
  halo:  { name: "Halo 05",  price: 59900 },
  grid:  { name: "Grid 06",  price: 25900 },
});

const priceFormat = new Intl.NumberFormat("ru-RU");
function formatPrice(value) {
  return priceFormat.format(value) + " ₸";
}
