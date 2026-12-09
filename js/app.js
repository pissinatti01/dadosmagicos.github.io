import { GAMES_CATALOG, RENTAL_PLANS, RENTAL_ADDONS } from "./games-data.js";
import {
  initCustomerDb,
  getDbMode,
  getCurrentCustomer,
  registerCustomer,
  loginCustomer,
  loginWithGoogle,
  logoutCustomer,
  updateCustomerProfile,
  toggleCustomerFavorite,
  getCustomerCart,
  upsertCartItem,
  setCartItemQuantity,
  removeCartItem,
  placeCustomerOrder,
  getCustomerOrders,
  cancelCustomerOrder
} from "./customer-db.js";

const DELIVERY_FEE = 12;

const state = {
  carouselIndex: 0,
  carouselTimer: null,
  searchQuery: "",
  selectedCategory: "Todos",
  playerFilter: "all",
  sortBy: "featured",
  cart: [],
  activeGame: null,
  activeMediaIndex: 0,
  activePlanId: "fim_de_semana",
  activeAddonId: "padrao",
  activeStartDate: getTomorrowIso(),
  activeQty: 1,
  activeInfoTab: "about",
  videoTimer: null,
  videoPlaying: false,
  videoProgress: 0,
  pendingCheckoutAfterAuth: false
};

function getTomorrowIso() {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().slice(0, 10);
}

function addDaysBr(isoDate, days) {
  if (!isoDate) return "";
  const [y, m, d] = isoDate.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + days);
  return dt.toLocaleDateString("pt-BR");
}

function formatBRL(value) {
  return Number(value || 0).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL"
  });
}

function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function showToast(message, type = "info") {
  const container = document.getElementById("toast-container");
  const toast = document.createElement("div");
  toast.className = `toast toast-${type}`;
  toast.textContent = message;
  container.appendChild(toast);
  setTimeout(() => {
    toast.remove();
  }, 4200);
}

function computeUnitPrice(game, planId, addonId) {
  const plan = RENTAL_PLANS.find((p) => p.id === planId) || RENTAL_PLANS[0];
  const addon = RENTAL_ADDONS.find((a) => a.id === addonId) || RENTAL_ADDONS[0];
  return Math.round((game.dailyPrice * plan.multiplier + addon.extraPrice) * 100) / 100;
}

function isFavorited(gameId) {
  const customer = getCurrentCustomer();
  const favs = customer?.profile?.favorites || [];
  return favs.includes(gameId);
}

/* ===========================
   CARROSSEL (PRIMEIRA PARTE)
   =========================== */
const featuredGames = GAMES_CATALOG.filter((g) => g.featured);

function renderCarousel() {
  const track = document.getElementById("carousel-track");
  const dots = document.getElementById("carousel-dots");

  track.innerHTML = featuredGames
    .map(
      (game) => `
      <article class="carousel-slide">
        <div class="slide-visual">
          <div class="slide-image-frame">
            <img src="${escapeHtml(game.coverImage)}" alt="${escapeHtml(game.title)}" />
            <span class="slide-badge">${escapeHtml(game.tag)}</span>
          </div>
        </div>
        <div class="slide-copy">
          <span class="slide-category">${escapeHtml(game.category)}</span>
          <h1 class="slide-title">${escapeHtml(game.title)}</h1>
          <p class="slide-desc">${escapeHtml(game.shortDesc)}</p>
          <div class="slide-specs">
            <span class="spec-chip">👥 ${escapeHtml(game.players)}</span>
            <span class="spec-chip">⏱️ ${escapeHtml(game.durationLabel)}</span>
            <span class="spec-chip">🎯 ${escapeHtml(game.ageRating)}</span>
          </div>
          <div class="slide-price-row">
            <span class="slide-price">${formatBRL(game.dailyPrice)}</span>
            <span class="slide-price-unit">/ diária • ou ${formatBRL(computeUnitPrice(game, "fim_de_semana", "padrao"))} no fim de semana</span>
          </div>
          <div class="slide-actions">
            <button type="button" class="btn btn-gold" data-open-game="${escapeHtml(game.id)}">
              Ver Fotos, Vídeo e Alugar
            </button>
            <a href="#catalogo" class="btn btn-outline">Ver Catálogo Completo</a>
          </div>
        </div>
      </article>
    `
    )
    .join("");

  dots.innerHTML = featuredGames
    .map(
      (game, idx) => `
      <button type="button" class="carousel-dot ${idx === 0 ? "active" : ""}" data-slide-index="${idx}" aria-label="Ir para ${escapeHtml(game.title)}"></button>
    `
    )
    .join("");

  track.querySelectorAll("[data-open-game]").forEach((btn) => {
    btn.addEventListener("click", () => openProductModal(btn.dataset.openGame));
  });

  dots.querySelectorAll("[data-slide-index]").forEach((dot) => {
    dot.addEventListener("click", () => {
      goToSlide(Number(dot.dataset.slideIndex));
      restartCarouselAutoplay();
    });
  });

  updateCarouselPosition();
}

function updateCarouselPosition() {
  const track = document.getElementById("carousel-track");
  track.style.transform = `translateX(-${state.carouselIndex * 100}%)`;
  document.querySelectorAll(".carousel-dot").forEach((dot, idx) => {
    dot.classList.toggle("active", idx === state.carouselIndex);
  });
}

function goToSlide(index) {
  const total = featuredGames.length;
  state.carouselIndex = ((index % total) + total) % total;
  updateCarouselPosition();
}

function restartCarouselAutoplay() {
  clearInterval(state.carouselTimer);
  state.carouselTimer = setInterval(() => {
    goToSlide(state.carouselIndex + 1);
  }, 5500);
}

function setupCarouselEvents() {
  document.getElementById("carousel-prev").addEventListener("click", () => {
    goToSlide(state.carouselIndex - 1);
    restartCarouselAutoplay();
  });

  document.getElementById("carousel-next").addEventListener("click", () => {
    goToSlide(state.carouselIndex + 1);
    restartCarouselAutoplay();
  });

  const wrapper = document.getElementById("hero-carousel");
  wrapper.addEventListener("mouseenter", () => clearInterval(state.carouselTimer));
  wrapper.addEventListener("mouseleave", restartCarouselAutoplay);

  let touchStartX = 0;
  wrapper.addEventListener(
    "touchstart",
    (e) => {
      touchStartX = e.changedTouches[0].clientX;
    },
    { passive: true }
  );
  wrapper.addEventListener(
    "touchend",
    (e) => {
      const diff = e.changedTouches[0].clientX - touchStartX;
      if (Math.abs(diff) > 45) {
        goToSlide(state.carouselIndex + (diff < 0 ? 1 : -1));
        restartCarouselAutoplay();
      }
    },
    { passive: true }
  );

  restartCarouselAutoplay();
}

/* ===========================
   CATÁLOGO COMPLETO (SEGUNDA PARTE)
   =========================== */
function renderCategoryPills() {
  const categories = ["Todos", ...new Set(GAMES_CATALOG.map((g) => g.category))];
  const container = document.getElementById("category-pills");
  container.innerHTML = categories
    .map(
      (cat) => `
      <button type="button" class="category-pill ${cat === state.selectedCategory ? "active" : ""}" data-category="${escapeHtml(cat)}">
        ${escapeHtml(cat)}
      </button>
    `
    )
    .join("");

  container.querySelectorAll("[data-category]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.selectedCategory = btn.dataset.category;
      renderCategoryPills();
      renderCatalog();
    });
  });
}

function getFilteredGames() {
  const q = state.searchQuery.trim().toLowerCase();
  const list = GAMES_CATALOG.filter((game) => {
    const matchesCat = state.selectedCategory === "Todos" || game.category === state.selectedCategory;
    const matchesPlayers = state.playerFilter === "all" || game.playerBuckets.includes(state.playerFilter);
    const matchesQuery =
      !q ||
      game.title.toLowerCase().includes(q) ||
      game.category.toLowerCase().includes(q) ||
      game.shortDesc.toLowerCase().includes(q) ||
      game.publisher.toLowerCase().includes(q);
    return matchesCat && matchesPlayers && matchesQuery;
  });

  if (state.sortBy === "price-asc") list.sort((a, b) => a.dailyPrice - b.dailyPrice);
  else if (state.sortBy === "price-desc") list.sort((a, b) => b.dailyPrice - a.dailyPrice);
  else if (state.sortBy === "duration-asc") list.sort((a, b) => a.durationMinutes - b.durationMinutes);
  else list.sort((a, b) => Number(b.featured) - Number(a.featured) || b.rentalsCount - a.rentalsCount);

  return list;
}

function renderCatalog() {
  const grid = document.getElementById("catalog-grid");
  const countEl = document.getElementById("catalog-count");
  const games = getFilteredGames();

  countEl.textContent =
    games.length === 1
      ? "1 jogo encontrado no catálogo"
      : `${games.length} jogos encontrados no catálogo`;

  if (games.length === 0) {
    grid.innerHTML = `
      <div class="empty-state">
        <h3>Nenhum jogo encontrado com esses filtros</h3>
        <p>Tente limpar a busca ou selecionar outra categoria.</p>
      </div>
    `;
    return;
  }

  grid.innerHTML = games
    .map((game) => {
      const fav = isFavorited(game.id);
      return `
        <article class="game-card" data-game-card="${escapeHtml(game.id)}" tabindex="0" role="button" aria-label="Abrir detalhes de ${escapeHtml(game.title)}">
          <div class="game-card-media">
            <img src="${escapeHtml(game.coverImage)}" alt="${escapeHtml(game.title)}" loading="lazy" />
            <span class="card-tag">${escapeHtml(game.tag)}</span>
            ${
              game.isGenericCover
                ? `<div class="card-placeholder-banner">Foto genérica — adicione a foto real deste jogo depois</div>`
                : ""
            }
            <span class="card-media-pill">📷 4 fotos + 🎬 vídeo</span>
            <button type="button" class="card-fav-btn ${fav ? "active" : ""}" data-fav-id="${escapeHtml(game.id)}" aria-label="Favoritar ${escapeHtml(game.title)}">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path></svg>
            </button>
          </div>
          <div class="game-card-body">
            <div class="card-category-line">
              <span>${escapeHtml(game.category)}</span>
              <span class="card-rating">★ ${game.rating.toFixed(1)}</span>
            </div>
            <h3 class="card-title">${escapeHtml(game.title)}</h3>
            <p class="card-subtitle">${escapeHtml(game.shortDesc)}</p>
            <div class="card-specs-mini">
              <span>👥 ${escapeHtml(game.players)}</span>
              <span>⏱️ ${escapeHtml(game.durationLabel)}</span>
            </div>
            <div class="card-footer-row">
              <div class="card-price-block">
                <span class="card-price">${formatBRL(game.dailyPrice)}</span>
                <span class="card-price-sub">por diária</span>
              </div>
              <span class="card-open-pill">Ver &amp; Alugar</span>
            </div>
          </div>
        </article>
      `;
    })
    .join("");

  grid.querySelectorAll("[data-game-card]").forEach((card) => {
    card.addEventListener("click", (e) => {
      if (e.target.closest("[data-fav-id]")) return;
      openProductModal(card.dataset.gameCard);
    });
    card.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        openProductModal(card.dataset.gameCard);
      }
    });
  });

  grid.querySelectorAll("[data-fav-id]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      handleFavoriteClick(btn.dataset.favId);
    });
  });
}

/* ===========================
   MODAL ESTILO SHEIN
   =========================== */
function stopMockVideo() {
  clearInterval(state.videoTimer);
  state.videoPlaying = false;
  state.videoProgress = 0;
}

function openProductModal(gameId) {
  const game = GAMES_CATALOG.find((g) => g.id === gameId);
  if (!game) return;

  stopMockVideo();
  state.activeGame = game;
  state.activeMediaIndex = 0;
  state.activePlanId = "fim_de_semana";
  state.activeAddonId = "padrao";
  state.activeStartDate = getTomorrowIso();
  state.activeQty = 1;
  state.activeInfoTab = "about";

  document.getElementById("modal-breadcrumb").textContent = `Catálogo > ${game.category} > ${game.title}`;
  document.getElementById("modal-game-title").textContent = game.title;
  document.getElementById("modal-publisher").textContent = game.publisher;
  document.getElementById("modal-rating").textContent = game.rating.toFixed(1);
  document.getElementById("modal-rentals").textContent = `(${game.rentalsCount} aluguéis realizados)`;

  document.getElementById("modal-specs").innerHTML = `
    <span class="spec-chip">👥 ${escapeHtml(game.players)}</span>
    <span class="spec-chip">⏱️ ${escapeHtml(game.durationLabel)}</span>
    <span class="spec-chip">🎯 ${escapeHtml(game.ageRating)}</span>
    <span class="spec-chip">🧠 ${escapeHtml(game.complexity)}</span>
  `;

  document.getElementById("modal-start-date").value = state.activeStartDate;
  document.getElementById("modal-start-date").min = new Date().toISOString().slice(0, 10);
  document.getElementById("qty-value").textContent = "1";

  renderSheinGallery();
  renderSheinSelectors();
  updateSheinPriceBox();
  renderSheinInfoTab();
  updateModalFavButton();

  const modal = document.getElementById("product-modal");
  modal.hidden = false;
  modal.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
}

function closeProductModal() {
  stopMockVideo();
  const modal = document.getElementById("product-modal");
  modal.hidden = true;
  modal.setAttribute("aria-hidden", "true");
  document.body.style.overflow = "";
}

function renderSheinGallery() {
  const game = state.activeGame;
  if (!game) return;
  const thumbsEl = document.getElementById("modal-thumbs");
  const stageEl = document.getElementById("modal-stage");

  thumbsEl.innerHTML = game.media
    .map((m, idx) => {
      const thumbImg = m.type === "video" ? m.poster : m.thumb;
      return `
        <button type="button" class="thumb-item ${idx === state.activeMediaIndex ? "active" : ""}" data-media-idx="${idx}" aria-label="${escapeHtml(m.caption)}">
          <img src="${escapeHtml(thumbImg)}" alt="${escapeHtml(m.caption)}" />
          ${m.type === "video" ? `<span class="thumb-video-badge">▶ VÍDEO</span>` : ""}
        </button>
      `;
    })
    .join("");

  thumbsEl.querySelectorAll("[data-media-idx]").forEach((btn) => {
    btn.addEventListener("click", () => {
      stopMockVideo();
      state.activeMediaIndex = Number(btn.dataset.mediaIdx);
      renderSheinGallery();
    });
  });

  const activeMedia = game.media[state.activeMediaIndex];
  if (activeMedia.type === "video") {
    if (activeMedia.videoUrl) {
      stageEl.innerHTML = `
        <div class="video-stage-box">
          <video controls autoplay muted playsinline poster="${escapeHtml(activeMedia.poster)}">
            <source src="${escapeHtml(activeMedia.videoUrl)}" type="video/mp4" />
          </video>
        </div>
      `;
    } else {
      stageEl.innerHTML = `
        <div class="video-stage-box">
          <div class="video-mock-player">
            <button type="button" class="video-play-circle" id="mock-video-play" aria-label="Reproduzir prévia de vídeo">▶</button>
            <strong>Espaço para Vídeo de ${escapeHtml(game.title)}</strong>
            <p style="margin:0; font-size:0.86rem; color:#9eb4ca; max-width:34ch;">
              Prévia demonstrativa. Quando gravar seu vídeo (.mp4), adicione o caminho em <code>videoUrl</code> no arquivo <code>js/games-data.js</code>.
            </p>
            <div class="video-mock-timeline">
              <div class="video-mock-progress" id="mock-video-progress"></div>
            </div>
            <span id="mock-video-status" style="font-size:0.78rem; color:#efc66c;">Clique no play para simular a apresentação do jogo</span>
          </div>
        </div>
      `;
      document.getElementById("mock-video-play").addEventListener("click", toggleMockVideoPlayback);
    }
  } else {
    stageEl.innerHTML = `
      <img src="${escapeHtml(activeMedia.src)}" alt="${escapeHtml(game.title)}" />
      <div class="stage-caption">
        <span>${escapeHtml(activeMedia.caption)}</span>
        <strong>${activeMedia.isGeneric ? "Genérica" : "Oficial"}</strong>
      </div>
    `;
  }
}

function toggleMockVideoPlayback() {
  const btn = document.getElementById("mock-video-play");
  const bar = document.getElementById("mock-video-progress");
  const status = document.getElementById("mock-video-status");
  if (!btn || !bar || !status) return;

  if (state.videoPlaying) {
    clearInterval(state.videoTimer);
    state.videoPlaying = false;
    btn.classList.remove("playing");
    btn.textContent = "▶";
    status.textContent = "Prévia pausada";
    return;
  }

  state.videoPlaying = true;
  btn.classList.add("playing");
  btn.textContent = "❚❚";
  status.textContent = `Reproduzindo unboxing & regras rápidas de ${state.activeGame.title}...`;

  state.videoTimer = setInterval(() => {
    state.videoProgress = (state.videoProgress + 5) % 105;
    bar.style.width = `${Math.min(100, state.videoProgress)}%`;
    if (state.videoProgress >= 100) {
      status.textContent = "Prévia concluída! Adicione o jogo ao carrinho ou veja mais fotos.";
      clearInterval(state.videoTimer);
      state.videoPlaying = false;
      btn.classList.remove("playing");
      btn.textContent = "▶";
    }
  }, 200);
}

function renderSheinSelectors() {
  const game = state.activeGame;
  const planWrap = document.getElementById("modal-plan-options");
  const addonWrap = document.getElementById("modal-addon-options");

  planWrap.innerHTML = RENTAL_PLANS.map((plan) => {
    const price = Math.round(game.dailyPrice * plan.multiplier * 100) / 100;
    return `
      <button type="button" class="chip-option ${plan.id === state.activePlanId ? "active" : ""}" data-plan-id="${plan.id}">
        ${escapeHtml(plan.label)} — ${formatBRL(price)}
      </button>
    `;
  }).join("");

  planWrap.querySelectorAll("[data-plan-id]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.activePlanId = btn.dataset.planId;
      renderSheinSelectors();
      updateSheinPriceBox();
    });
  });

  addonWrap.innerHTML = RENTAL_ADDONS.map(
    (addon) => `
      <button type="button" class="chip-option ${addon.id === state.activeAddonId ? "active" : ""}" data-addon-id="${addon.id}">
        ${escapeHtml(addon.label)}
      </button>
    `
  ).join("");

  addonWrap.querySelectorAll("[data-addon-id]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.activeAddonId = btn.dataset.addonId;
      renderSheinSelectors();
      updateSheinPriceBox();
    });
  });
}

function updateSheinPriceBox() {
  const game = state.activeGame;
  if (!game) return;
  const plan = RENTAL_PLANS.find((p) => p.id === state.activePlanId) || RENTAL_PLANS[0];
  const unitPrice = computeUnitPrice(game, state.activePlanId, state.activeAddonId);
  const total = unitPrice * state.activeQty;

  document.getElementById("modal-price").textContent = formatBRL(total);
  document.getElementById("modal-price-tag").textContent =
    state.activeQty > 1 ? `(${state.activeQty}x • ${plan.shortLabel})` : `por ${plan.shortLabel}`;

  const returnDate = addDaysBr(state.activeStartDate, plan.days);
  document.getElementById("modal-return-note").textContent = returnDate
    ? `Retirada em ${addDaysBr(state.activeStartDate, 0)} • Devolução prevista em ${returnDate}`
    : "Escolha a data de retirada.";
}

function renderSheinInfoTab() {
  const game = state.activeGame;
  if (!game) return;
  const panel = document.getElementById("modal-tab-content");

  document.querySelectorAll(".shein-tab-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.tab === state.activeInfoTab);
  });

  if (state.activeInfoTab === "about") {
    panel.innerHTML = `<p style="margin:0;">${escapeHtml(game.aboutText)}</p>`;
  } else if (state.activeInfoTab === "rules") {
    panel.innerHTML = `<ul>${game.howToPlay.map((step) => `<li>${escapeHtml(step)}</li>`).join("")}</ul>`;
  } else {
    panel.innerHTML = `<ul>${game.boxContents.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>`;
  }
}

function updateModalFavButton() {
  const btn = document.getElementById("modal-fav-btn");
  if (!state.activeGame) return;
  btn.classList.toggle("active", isFavorited(state.activeGame.id));
}

async function handleAddToCart(openDrawerAfter = false) {
  const game = state.activeGame;
  if (!game) return;
  const plan = RENTAL_PLANS.find((p) => p.id === state.activePlanId) || RENTAL_PLANS[0];
  const unitPrice = computeUnitPrice(game, state.activePlanId, state.activeAddonId);

  try {
    state.cart = await upsertCartItem({
      gameId: game.id,
      gameTitle: game.title,
      planId: plan.id,
      planLabel: plan.label,
      addonId: state.activeAddonId,
      startDate: state.activeStartDate || getTomorrowIso(),
      quantity: state.activeQty,
      unitPrice
    });
    renderCart();
    showToast(`${game.title} adicionado ao seu carrinho!`, "success");
    if (openDrawerAfter) {
      closeProductModal();
      openCartDrawer();
    }
  } catch (err) {
    showToast(err.message || "Erro ao adicionar ao carrinho.", "error");
  }
}

/* ===========================
   FAVORITOS & CARRINHO
   =========================== */
async function handleFavoriteClick(gameId) {
  try {
    const added = await toggleCustomerFavorite(gameId);
    renderCatalog();
    updateModalFavButton();
    showToast(added ? "Jogo salvo nos seus favoritos!" : "Removido dos favoritos.", "info");
  } catch (err) {
    if (err.message === "AUTH_REQUIRED") {
      showToast("Entre ou cadastre-se para salvar seus jogos favoritos!", "info");
      openAuthModal("register");
    } else {
      showToast(err.message || "Não foi possível atualizar favoritos.", "error");
    }
  }
}

function openCartDrawer() {
  renderCart();
  const drawer = document.getElementById("cart-drawer");
  drawer.hidden = false;
  drawer.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
}

function closeCartDrawer() {
  const drawer = document.getElementById("cart-drawer");
  drawer.hidden = true;
  drawer.setAttribute("aria-hidden", "true");
  document.body.style.overflow = "";
}

function renderCart() {
  const customer = getCurrentCustomer();
  const itemsEl = document.getElementById("cart-items");
  const ownerStatus = document.getElementById("cart-owner-status");
  const badge = document.getElementById("cart-count");
  const checkoutArea = document.getElementById("cart-checkout-area");

  const totalCount = state.cart.reduce((sum, it) => sum + Number(it.quantity || 1), 0);
  badge.textContent = String(totalCount);

  if (customer) {
    ownerStatus.textContent = `Salvo no banco seguro de ${customer.profile?.name || customer.user.email}`;
  } else {
    ownerStatus.textContent = "Visitante • Cadastre-se para salvar e finalizar no seu banco";
  }

  if (state.cart.length === 0) {
    itemsEl.innerHTML = `
      <div class="cart-empty">
        <p style="font-size:1.1rem; color:#fdf0c8; margin-bottom:0.4rem;">Seu carrinho está vazio</p>
        <p>Explore o catálogo e clique em qualquer jogo para escolher seu plano de aluguel.</p>
      </div>
    `;
    checkoutArea.hidden = true;
    return;
  }

  checkoutArea.hidden = false;
  itemsEl.innerHTML = state.cart
    .map((item) => {
      const game = GAMES_CATALOG.find((g) => g.id === item.gameId);
      const cover = game?.coverImage || "Pilar principal.jpeg";
      const addonLabel = item.addonId === "kit_arcano" ? " • Com Kit Arcano" : "";
      const lineTotal = Number(item.unitPrice) * Number(item.quantity);
      return `
        <div class="cart-item">
          <img src="${escapeHtml(cover)}" alt="${escapeHtml(item.gameTitle)}" />
          <div>
            <h4 class="cart-item-title">${escapeHtml(item.gameTitle)}</h4>
            <p class="cart-item-meta">
              ${escapeHtml(item.planLabel)}${addonLabel}<br />
              Retirada: ${escapeHtml(addDaysBr(item.startDate, 0))}
            </p>
            <div class="cart-item-controls">
              <div class="cart-mini-qty">
                <button type="button" data-cart-minus="${escapeHtml(item.id)}" aria-label="Diminuir">−</button>
                <span>${item.quantity}</span>
                <button type="button" data-cart-plus="${escapeHtml(item.id)}" aria-label="Aumentar">+</button>
              </div>
              <strong>${formatBRL(lineTotal)}</strong>
              <button type="button" class="cart-remove-btn" data-cart-remove="${escapeHtml(item.id)}">Remover</button>
            </div>
          </div>
        </div>
      `;
    })
    .join("");

  itemsEl.querySelectorAll("[data-cart-minus]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const target = state.cart.find((i) => i.id === btn.dataset.cartMinus);
      if (!target) return;
      if (target.quantity <= 1) {
        state.cart = await removeCartItem(target.id);
      } else {
        state.cart = await setCartItemQuantity(target.id, target.quantity - 1);
      }
      renderCart();
    });
  });

  itemsEl.querySelectorAll("[data-cart-plus]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const target = state.cart.find((i) => i.id === btn.dataset.cartPlus);
      if (!target) return;
      state.cart = await setCartItemQuantity(target.id, Math.min(10, target.quantity + 1));
      renderCart();
    });
  });

  itemsEl.querySelectorAll("[data-cart-remove]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      state.cart = await removeCartItem(btn.dataset.cartRemove);
      renderCart();
    });
  });

  updateCartTotals();
}

function updateCartTotals() {
  const subtotal = state.cart.reduce((sum, it) => sum + Number(it.unitPrice) * Number(it.quantity), 0);
  const deliveryMethod = document.querySelector('input[name="deliveryMethod"]:checked')?.value || "retirada";
  const deliveryCost = deliveryMethod === "entrega" ? DELIVERY_FEE : 0;
  const grandTotal = subtotal + deliveryCost;

  document.getElementById("cart-subtotal").textContent = formatBRL(subtotal);
  document.getElementById("cart-delivery-fee").textContent = deliveryCost > 0 ? formatBRL(deliveryCost) : "Grátis";
  document.getElementById("cart-total").textContent = formatBRL(grandTotal);
  return { deliveryMethod, grandTotal };
}

async function handleCheckoutSubmit() {
  const customer = getCurrentCustomer();
  if (!customer) {
    state.pendingCheckoutAfterAuth = true;
    closeCartDrawer();
    openAuthModal("register");
    showToast("Crie seu cadastro ou faça login para concluir o aluguel no seu banco privado!", "info");
    return;
  }

  const { deliveryMethod, grandTotal } = updateCartTotals();
  const addressNote = document.getElementById("checkout-address-note").value;
  if (deliveryMethod === "entrega" && addressNote.trim().length < 6) {
    showToast("Informe o endereço completo para o delivery local.", "error");
    return;
  }

  const btn = document.getElementById("checkout-submit-btn");
  btn.disabled = true;
  btn.textContent = "Registrando reserva...";

  try {
    const orderId = await placeCustomerOrder({
      deliveryMethod,
      addressNote,
      items: state.cart,
      totalAmount: grandTotal
    });
    state.cart = await getCustomerCart();
    renderCart();
    closeCartDrawer();
    showToast(`Reserva ${orderId} salva com sucesso na sua conta!`, "success");
    openAuthModal("orders");
  } catch (err) {
    showToast(err.message || "Erro ao finalizar reserva.", "error");
  } finally {
    btn.disabled = false;
    btn.textContent = "Finalizar Reserva no Meu Banco";
  }
}

/* ===========================
   AUTENTICAÇÃO & CONTA DO CLIENTE
   =========================== */
function openAuthModal(defaultTab = "login") {
  const modal = document.getElementById("auth-modal");
  const badge = document.getElementById("auth-db-badge");
  const dbMode = getDbMode();

  badge.textContent =
    dbMode === "firebase"
      ? "🔒 Firebase Auth + Firestore protegidos por regras de segurança"
      : "🛡️ Modo Demonstração Local (dados isolados por cliente — configure o Firebase para nuvem)";
  badge.classList.toggle("demo", dbMode !== "firebase");

  const customer = getCurrentCustomer();
  const loggedOutView = document.getElementById("auth-logged-out-view");
  const loggedInView = document.getElementById("auth-logged-in-view");

  if (customer) {
    loggedOutView.hidden = true;
    loggedInView.hidden = false;
    switchAccountTab(defaultTab === "orders" || defaultTab === "favorites" ? defaultTab : "profile");
  } else {
    loggedOutView.hidden = false;
    loggedInView.hidden = true;
    switchLoggedOutTab(defaultTab === "register" ? "register" : "login");
  }

  modal.hidden = false;
  modal.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
}

function closeAuthModal() {
  const modal = document.getElementById("auth-modal");
  modal.hidden = true;
  modal.setAttribute("aria-hidden", "true");
  document.body.style.overflow = "";
}

function switchLoggedOutTab(tab) {
  document.querySelectorAll("[data-auth-tab]").forEach((b) => {
    b.classList.toggle("active", b.dataset.authTab === tab);
  });
  document.getElementById("login-form").hidden = tab !== "login";
  document.getElementById("register-form").hidden = tab !== "register";
  document.getElementById("login-error").hidden = true;
  document.getElementById("register-error").hidden = true;
}

async function switchAccountTab(tab) {
  document.querySelectorAll("[data-account-tab]").forEach((b) => {
    b.classList.toggle("active", b.dataset.accountTab === tab);
  });
  document.getElementById("account-tab-profile").hidden = tab !== "profile";
  document.getElementById("account-tab-orders").hidden = tab !== "orders";
  document.getElementById("account-tab-favorites").hidden = tab !== "favorites";

  if (tab === "orders") await renderOrdersList();
  if (tab === "favorites") renderFavoritesList();
}

async function renderOrdersList() {
  const wrap = document.getElementById("orders-list");
  wrap.innerHTML = `<p style="color:#9eb4ca;">Carregando seus pedidos...</p>`;
  try {
    const orders = await getCustomerOrders();
    if (!orders.length) {
      wrap.innerHTML = `<p style="color:#9eb4ca;">Você ainda não possui reservas registradas.</p>`;
      return;
    }
    wrap.innerHTML = orders
      .map(
        (order) => `
        <div class="order-card">
          <div class="order-card-head">
            <strong>Pedido ${escapeHtml(order.id)}</strong>
            <span class="order-status ${escapeHtml(order.status)}">${escapeHtml(order.status)}</span>
          </div>
          <div style="font-size:0.82rem; color:#9eb4ca;">
            Recebimento: ${order.deliveryMethod === "entrega" ? "Delivery Local" : "Retirada na Loja"} • Total: <strong style="color:#efc66c;">${formatBRL(order.totalAmount)}</strong>
          </div>
          <ul class="order-items-ul">
            ${(order.itemsSummary || []).map((line) => `<li>${escapeHtml(line)}</li>`).join("")}
          </ul>
          ${
            order.status === "pendente"
              ? `<button type="button" class="btn btn-ghost" style="padding:0.4rem 0.75rem; font-size:0.78rem;" data-cancel-order="${escapeHtml(order.id)}">Cancelar Reserva</button>`
              : ""
          }
        </div>
      `
      )
      .join("");

    wrap.querySelectorAll("[data-cancel-order]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        await cancelCustomerOrder(btn.dataset.cancelOrder);
        showToast("Reserva cancelada.", "info");
        renderOrdersList();
      });
    });
  } catch (err) {
    wrap.innerHTML = `<p style="color:#fca5a5;">${escapeHtml(err.message)}</p>`;
  }
}

function renderFavoritesList() {
  const wrap = document.getElementById("favorites-list");
  const favIds = getCurrentCustomer()?.profile?.favorites || [];
  const favGames = GAMES_CATALOG.filter((g) => favIds.includes(g.id));

  if (!favGames.length) {
    wrap.innerHTML = `<p style="color:#9eb4ca;">Você ainda não favoritou nenhum jogo.</p>`;
    return;
  }

  wrap.innerHTML = favGames
    .map(
      (g) => `
      <div class="fav-row-card">
        <div class="fav-row-left">
          <img src="${escapeHtml(g.coverImage)}" alt="${escapeHtml(g.title)}" />
          <div>
            <strong>${escapeHtml(g.title)}</strong>
            <div style="font-size:0.8rem; color:#efc66c;">${formatBRL(g.dailyPrice)} / diária</div>
          </div>
        </div>
        <button type="button" class="btn btn-outline" style="padding:0.45rem 0.8rem; font-size:0.8rem;" data-open-fav="${escapeHtml(g.id)}">Abrir</button>
      </div>
    `
    )
    .join("");

  wrap.querySelectorAll("[data-open-fav]").forEach((btn) => {
    btn.addEventListener("click", () => {
      closeAuthModal();
      openProductModal(btn.dataset.openFav);
    });
  });
}

function updateHeaderAccountUi(customer) {
  const top = document.getElementById("account-label-top");
  const main = document.getElementById("account-label-main");
  const dot = document.getElementById("auth-status-dot");

  if (customer) {
    const firstName = (customer.profile?.name || customer.user.email || "Cliente").split(" ")[0];
    top.textContent = "Conectado";
    main.textContent = firstName;
    dot.classList.add("online");

    document.getElementById("profile-summary-name").textContent = customer.profile?.name || "Cliente";
    document.getElementById("profile-summary-email").textContent = customer.profile?.email || customer.user.email || "";
    document.getElementById("profile-uid-pill").textContent = `Banco: ${customer.user.uid.slice(0, 10)}…`;
    document.getElementById("prof-name").value = customer.profile?.name || "";
    document.getElementById("prof-phone").value = customer.profile?.phone || "";
    document.getElementById("prof-neighborhood").value = customer.profile?.neighborhood || "";
  } else {
    top.textContent = "Conta";
    main.textContent = "Entrar / Cadastrar";
    dot.classList.remove("online");
  }
}

/* ===========================
   EVENT LISTENERS & INIT
   =========================== */
function bindGlobalEvents() {
  // Menu mobile
  const mobileBtn = document.getElementById("mobile-menu-btn");
  const mainNav = document.getElementById("main-nav");
  mobileBtn.addEventListener("click", () => {
    const open = mainNav.classList.toggle("open");
    mobileBtn.setAttribute("aria-expanded", String(open));
  });
  mainNav.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => mainNav.classList.remove("open"));
  });

  // Filtros catálogo
  document.getElementById("catalog-search").addEventListener("input", (e) => {
    state.searchQuery = e.target.value;
    renderCatalog();
  });
  document.getElementById("player-filter").addEventListener("change", (e) => {
    state.playerFilter = e.target.value;
    renderCatalog();
  });
  document.getElementById("sort-filter").addEventListener("change", (e) => {
    state.sortBy = e.target.value;
    renderCatalog();
  });

  // Modal Shein
  document.getElementById("product-modal-close").addEventListener("click", closeProductModal);
  document.getElementById("product-modal").addEventListener("click", (e) => {
    if (e.target.id === "product-modal") closeProductModal();
  });
  document.getElementById("modal-start-date").addEventListener("change", (e) => {
    state.activeStartDate = e.target.value;
    updateSheinPriceBox();
  });
  document.getElementById("qty-minus").addEventListener("click", () => {
    state.activeQty = Math.max(1, state.activeQty - 1);
    document.getElementById("qty-value").textContent = String(state.activeQty);
    updateSheinPriceBox();
  });
  document.getElementById("qty-plus").addEventListener("click", () => {
    state.activeQty = Math.min(10, state.activeQty + 1);
    document.getElementById("qty-value").textContent = String(state.activeQty);
    updateSheinPriceBox();
  });
  document.getElementById("modal-add-cart").addEventListener("click", () => handleAddToCart(false));
  document.getElementById("modal-rent-now").addEventListener("click", () => handleAddToCart(true));
  document.getElementById("modal-fav-btn").addEventListener("click", () => {
    if (state.activeGame) handleFavoriteClick(state.activeGame.id);
  });
  document.querySelectorAll(".shein-tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.activeInfoTab = btn.dataset.tab;
      renderSheinInfoTab();
    });
  });

  // Auth modal
  document.getElementById("auth-btn").addEventListener("click", () => openAuthModal("login"));
  document.getElementById("footer-account-link").addEventListener("click", () => openAuthModal("register"));
  document.getElementById("auth-modal-close").addEventListener("click", closeAuthModal);
  document.getElementById("auth-modal").addEventListener("click", (e) => {
    if (e.target.id === "auth-modal") closeAuthModal();
  });
  document.querySelectorAll("[data-auth-tab]").forEach((btn) => {
    btn.addEventListener("click", () => switchLoggedOutTab(btn.dataset.authTab));
  });
  document.querySelectorAll("[data-account-tab]").forEach((btn) => {
    btn.addEventListener("click", () => switchAccountTab(btn.dataset.accountTab));
  });

  document.getElementById("login-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const errEl = document.getElementById("login-error");
    errEl.hidden = true;
    try {
      await loginCustomer({
        email: document.getElementById("login-email").value,
        password: document.getElementById("login-password").value
      });
      closeAuthModal();
      showToast("Bem-vindo(a) de volta à Dados Mágicos!", "success");
      if (state.pendingCheckoutAfterAuth) {
        state.pendingCheckoutAfterAuth = false;
        openCartDrawer();
      }
    } catch (err) {
      errEl.textContent = err.message || "Não foi possível entrar.";
      errEl.hidden = false;
    }
  });

  document.getElementById("register-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const errEl = document.getElementById("register-error");
    errEl.hidden = true;
    try {
      await registerCustomer({
        name: document.getElementById("reg-name").value,
        email: document.getElementById("reg-email").value,
        phone: document.getElementById("reg-phone").value,
        neighborhood: document.getElementById("reg-neighborhood").value,
        password: document.getElementById("reg-password").value
      });
      closeAuthModal();
      showToast("Cadastro criado! Seu banco de dados privado está ativo.", "success");
      if (state.pendingCheckoutAfterAuth) {
        state.pendingCheckoutAfterAuth = false;
        openCartDrawer();
      }
    } catch (err) {
      errEl.textContent = err.message || "Erro ao criar cadastro.";
      errEl.hidden = false;
    }
  });

  document.getElementById("google-auth-btn").addEventListener("click", async () => {
    try {
      await loginWithGoogle();
      closeAuthModal();
      showToast("Conectado com Google! Carrinho sincronizado.", "success");
      if (state.pendingCheckoutAfterAuth) {
        state.pendingCheckoutAfterAuth = false;
        openCartDrawer();
      }
    } catch (err) {
      showToast(err.message || "Erro ao conectar com Google.", "error");
    }
  });

  document.getElementById("profile-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    try {
      await updateCustomerProfile({
        name: document.getElementById("prof-name").value,
        phone: document.getElementById("prof-phone").value,
        neighborhood: document.getElementById("prof-neighborhood").value
      });
      showToast("Dados atualizados com segurança!", "success");
    } catch (err) {
      showToast(err.message || "Erro ao salvar dados.", "error");
    }
  });

  document.getElementById("logout-btn").addEventListener("click", async () => {
    await logoutCustomer();
    closeAuthModal();
    showToast("Você saiu da sua conta.", "info");
  });

  // Cart drawer
  document.getElementById("cart-btn").addEventListener("click", openCartDrawer);
  document.getElementById("footer-cart-link").addEventListener("click", openCartDrawer);
  document.getElementById("cart-close-btn").addEventListener("click", closeCartDrawer);
  document.getElementById("cart-drawer").addEventListener("click", (e) => {
    if (e.target.id === "cart-drawer") closeCartDrawer();
  });
  document.querySelectorAll('input[name="deliveryMethod"]').forEach((radio) => {
    radio.addEventListener("change", updateCartTotals);
  });
  document.getElementById("checkout-submit-btn").addEventListener("click", handleCheckoutSubmit);

  // ESC fecha modais
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      closeProductModal();
      closeAuthModal();
      closeCartDrawer();
    }
  });
}

async function init() {
  document.getElementById("current-year").textContent = String(new Date().getFullYear());
  renderCarousel();
  setupCarouselEvents();
  renderCategoryPills();
  renderCatalog();
  bindGlobalEvents();

  await initCustomerDb(async (customer) => {
    updateHeaderAccountUi(customer);
    state.cart = await getCustomerCart();
    renderCart();
    renderCatalog();
    updateModalFavButton();
  });
}

init();
