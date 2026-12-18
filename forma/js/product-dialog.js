"use strict";

// Illustrative specifications for a fictional collection, not real inventory.
const PRODUCT_DETAILS = {
  arc: { description: "Мягкий направленный свет для рабочего стола и вечернего чтения.", material: "Металл, матовое покрытие", size: "42 × 28 × 18 см" },
  fold: { description: "Геометрический поднос для ключей, украшений и маленьких предметов.", material: "Окрашенный металл", size: "28 × 18 × 3 см" },
  line: { description: "Лаконичный силуэт для зоны чтения, гостиной или студии.", material: "Металл, рассеиватель", size: "145 × 30 × 30 см" },
  still: { description: "Скульптурная ваза, выразительная и с цветами, и без них.", material: "Керамика", size: "24 × 16 × 16 см" },
  halo: { description: "Круглая форма и рассеянный свет для обеденной зоны.", material: "Металл, рассеиватель", size: "Ø 45 см" },
  grid: { description: "Графичный текстильный акцент для кресла или дивана.", material: "Шерстяная смесь", size: "130 × 170 см" },
};
const productDialog = document.querySelector("#product-dialog");
const productQuantity = document.querySelector("#product-quantity");
const productFeedback = document.querySelector("#product-feedback");
let selectedProductId = null;
let productTrigger = null;

function showProduct(id, trigger) {
  const product = PRODUCTS[id];
  const details = PRODUCT_DETAILS[id];
  if (!product || !details) return;
  selectedProductId = id;
  productTrigger = trigger;
  const image = productDialog.querySelector("#product-image");
  image.src = `img/${id}.svg`;
  image.alt = product.name;
  productDialog.querySelector("#product-title").textContent = product.name;
  productDialog.querySelector("#product-type").textContent = document.getElementById(id).querySelector(".card-body p").textContent;
  productDialog.querySelector("#product-price").textContent = formatPrice(product.price);
  productDialog.querySelector("#product-description").textContent = details.description;
  const specs = productDialog.querySelector("#product-specs");
  specs.replaceChildren();
  for (const [label, value] of [["Материал", details.material], ["Размер", details.size]]) {
    const term = document.createElement("dt");
    const definition = document.createElement("dd");
    term.textContent = label;
    definition.textContent = value;
    specs.append(term, definition);
  }
  productQuantity.value = 1;
  productFeedback.textContent = "";
  productDialog.showModal();
}

for (const button of document.querySelectorAll("[data-detail]")) {
  button.addEventListener("click", () => showProduct(button.dataset.detail, button));
}
productDialog.querySelector(".dialog-close").addEventListener("click", () => productDialog.close());
productDialog.addEventListener("close", () => productTrigger?.focus());
productDialog.addEventListener("click", event => {
  if (event.target === productDialog) productDialog.close();
});
productDialog.querySelector("#product-add").addEventListener("click", () => {
  if (!productQuantity.reportValidity()) return;
  const quantity = Number(productQuantity.value);
  const current = cart[selectedProductId] ?? 0;
  if (!Number.isInteger(quantity) || quantity < 1 || quantity + current > QUANTITY_LIMIT) {
    productFeedback.textContent = "Допустимо не более 99 единиц одного товара.";
    return;
  }
  setQuantity(selectedProductId, current + quantity);
  updateCartDock();
  productFeedback.textContent = `Добавлено: ${quantity} шт. В корзине: ${cart[selectedProductId]} шт.`;
});
