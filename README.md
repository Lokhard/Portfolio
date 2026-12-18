# Alan — Frontend Portfolio / 2026

Три оригинальных учебных веб-концепта. Созданы с помощью ИИ, не являются работами для действующих заказчиков. Корзина и оформление заказа демонстрационные: реальные заказы и платежи не отправляются.

## Проекты
- **VEYRA** — одностраничный предметный концепт: фотореалистичная визуализация, материалы, параллакс и настраиваемый свет. [Документация](veyra/README.md).
- **FORMA** — магазин интерьерных объектов: каталог, поиск/сортировка, нативный dialog, выбор количества и корзина в localStorage. [Документация](forma/README.md).
- **ORBITA** — цифровая выставка процедурных частиц: Canvas, морфинг, указатель, пауза, управление сценой. [Документация](orbita/README.md).

## Локальный запуск

Распакуйте архив, сохраняя структуру каталогов. Из директории с index.html запустите:
```sh
python -m http.server 8000
```
Откройте http://localhost:8000.

## Публикация на GitHub Pages

Статический сайт без сборки и сервера данных. Файл .nojekyll и относительные ссылки позволяют разместить его в корне репозитория. В Settings → Pages выберите Deploy from a branch → main → /(root), сохраните. GitHub покажет URL после успешной публикации. [Документация GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site).

## Проверка

```sh
python tests/audit.py
node --test tests/*.test.cjs
```

Необязательный браузерный тест: в корне проекта выполните `npm install --no-save --package-lock=false playwright`, затем `npx playwright install chromium`. Запустите HTTP-сервер, затем `node tests/browser-smoke.mjs http://localhost:8000/`. Можно передать опубликованный GitHub Pages URL.

## Исходники

HTML, CSS и JS отделены; сайт не требует npm, CDN или фреймворка для работы. Личные контакты, ключи, данные и пароли не включены.
