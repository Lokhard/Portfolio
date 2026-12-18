"use strict";

const STORAGE_KEY = "forma-cart-v1";
const QUERY_KEY = "bag";
const QUANTITY_LIMIT = 99;
const isLocal = location.protocol === "file:";

function normalizeCart(object) {
  if (!object || typeof object !== "object") return {};
  return Object.fromEntries(
    Object.entries(object).filter(([id, quantity]) =>
      Object.hasOwn(PRODUCTS, id) &&
      Number.isInteger(quantity) && quantity > 0 && quantity <= QUANTITY_LIMIT
    )
  );
}

function readCart() {
  const url = new URL(location.href);
  try {
    // Для file:// состояние переносится по ссылкам, не полагаясь на localStorage.
    const raw = isLocal ? url.searchParams.get(QUERY_KEY) : localStorage.getItem(STORAGE_KEY);
    return normalizeCart(JSON.parse(raw));
  } catch {
    return {};
  }
}

let cart = readCart();

function syncCart() {
  const count = Object.values(cart).reduce((sum, quantity) => sum + quantity, 0);
  document.querySelectorAll("[data-count]").forEach((badge) => {
    badge.textContent = count;
  });
  if (!isLocal) return;

  const serialized = JSON.stringify(cart);
  const current = new URL(location.href);
  current.searchParams.set(QUERY_KEY, serialized);
  try {
    history.replaceState(null, "", current.href);
  } catch {
    // Старые локальные просмотрщики могут запретить обновление адреса.
  }

  document.querySelectorAll('a[href*=".html"]').forEach((link) => {
    const next = new URL(link.getAttribute("href"), location.href);
    if (next.protocol === "file:") {
      next.searchParams.set(QUERY_KEY, serialized);
      link.href = next.href;
    }
  });
}

function saveCart() {
  if (!isLocal) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // Если браузер запрещает запись, корзина сохранится до смены страницы.
    }
  }
  syncCart();
}

function setQuantity(id, value) {
  if (!Object.hasOwn(PRODUCTS, id)) return;
  if (value > 0) cart[id] = Math.min(QUANTITY_LIMIT, value);
  else delete cart[id];
  saveCart();
}

syncCart();
