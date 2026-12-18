"use strict";

const items = document.querySelector("#cart-items");
const summary = document.querySelector("#total");
const statusLine = document.querySelector("#cart-status");
const template = document.querySelector("#row-template");
const checkout = document.querySelector("#checkout");

function renderCart() {
  items.replaceChildren();
  let subtotal = 0;

  for (const [id, quantity] of Object.entries(cart)) {
    const { name, price } = PRODUCTS[id];
    const row = template.content.firstElementChild.cloneNode(true);
    row.dataset.id = id;
    row.querySelector("img").src = "img/" + id + ".svg";
    row.querySelector("h2").textContent = name;
    row.querySelector(".line-price").textContent = formatPrice(price * quantity);
    row.querySelector("output").textContent = quantity;
    row.querySelector("[data-action=minus]").setAttribute("aria-label", "Уменьшить количество: " + name);
    row.querySelector("[data-action=plus]").setAttribute("aria-label", "Увеличить количество: " + name);
    row.querySelector("[data-action=remove]").setAttribute("aria-label", "Убрать из корзины: " + name);
    items.append(row);
    subtotal += price * quantity;
  }

  if (!items.firstElementChild) {
    const empty = document.createElement("p");
    empty.className = "empty";
    empty.append("Пока ничего нет. ");
    const link = document.createElement("a");
    link.href = "catalog.html";
    link.textContent = "Перейти в каталог";
    empty.append(link);
    items.append(empty);
  }
  summary.textContent = formatPrice(subtotal);
  checkout.disabled = Object.keys(cart).length === 0;
  syncCart();
}

items.addEventListener("click", (event) => {
  const button = event.target.closest("[data-action]");
  if (!button) return;
  const row = button.closest("[data-id]");
  const id = row.dataset.id;
  const quantity = cart[id];
  const action = button.dataset.action;
  const next = action === "remove" ? 0 : quantity + (action === "plus" ? 1 : -1);
  if (next > QUANTITY_LIMIT) {
    statusLine.textContent = PRODUCTS[id].name + ": достигнут лимит";
    return;
  }
  setQuantity(id, next);
  renderCart();
  statusLine.textContent = next
    ? PRODUCTS[id].name + " в корзине: " + next + " шт."
    : PRODUCTS[id].name + " убран из корзины.";
  const replacement = items.querySelector('[data-id="' + id + '"] [data-action="' + action + '"]');
  (replacement ?? items.querySelector("button, a") ?? checkout).focus();
});

checkout.addEventListener("click", () => {
  statusLine.textContent = "Демозаказ готов. Данные не отправлены, оплата не списана.";
});

renderCart();
