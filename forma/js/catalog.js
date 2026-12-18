"use strict";

const filters = [...document.querySelectorAll("[data-filter]")];
const cards = [...document.querySelectorAll("[data-group]")];
const catalog = document.querySelector(".catalog");
const catalogStatus = document.querySelector("#catalog-status");
const search = document.querySelector("#catalog-search");
const sort = document.querySelector("#catalog-sort");
const empty = document.querySelector("#catalog-empty");
const dock = document.querySelector(".cart-dock");
const requestedGroup = new URLSearchParams(location.search).get("group");
let activeFilter = filters.some(button => button.dataset.filter === requestedGroup) ? requestedGroup : "all";

function updateCatalog() {
  const query = search.value.toLocaleLowerCase("ru").trim();
  let visible = 0;
  const ordered = [...cards];
  if (sort.value !== "default") {
    const direction = sort.value === "asc" ? 1 : -1;
    ordered.sort((a, b) => direction * (PRODUCTS[a.id].price - PRODUCTS[b.id].price));
  }
  for (const card of ordered) {
    const inGroup = activeFilter === "all" || card.dataset.group === activeFilter;
    const matches = card.querySelector(".card-body").textContent.toLocaleLowerCase("ru").includes(query);
    card.hidden = !(inGroup && matches);
    if (!card.hidden) visible += 1;
    catalog.append(card);
  }
  for (const button of filters) {
    button.setAttribute("aria-pressed", String(button.dataset.filter === activeFilter));
  }
  catalogStatus.textContent = "Позиций: " + visible;
  empty.hidden = visible !== 0;
}

function updateCartDock() {
  dock.hidden = Object.keys(cart).length === 0;
}

for (const button of filters) {
  button.addEventListener("click", () => {
    activeFilter = button.dataset.filter;
    updateCatalog();
  });
}
search.addEventListener("input", updateCatalog);
sort.addEventListener("change", updateCatalog);

for (const button of document.querySelectorAll("[data-add]")) {
  button.addEventListener("click", () => {
    const id = button.dataset.add;
    const quantity = cart[id] ?? 0;
    if (quantity === QUANTITY_LIMIT) {
      catalogStatus.textContent = PRODUCTS[id].name + ": достигнут лимит";
      return;
    }
    setQuantity(id, quantity + 1);
    updateCartDock();
    catalogStatus.textContent = PRODUCTS[id].name + " в корзине: " + cart[id] + " шт.";
  });
}

document.querySelector(".catalog-tools").hidden = false;
updateCatalog();
updateCartDock();
