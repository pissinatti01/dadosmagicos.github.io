import { FIREBASE_CONFIG, isFirebaseConfigured } from "./firebase-config.js";

const FIREBASE_CDN_VERSION = "10.14.1";
const DEMO_USERS_KEY = "dm_demo_users_v1";
const DEMO_SESSION_KEY = "dm_demo_session_uid_v1";
const DEMO_DATA_PREFIX = "dm_demo_vault_";
const GUEST_CART_KEY = "dm_guest_cart_v1";

let mode = isFirebaseConfigured() ? "firebase" : "demo";
let fbApp = null;
let fbAuth = null;
let fbDb = null;
let authMod = null;
let fsMod = null;
let currentUser = null;
let currentProfile = null;
let authListener = null;
let isExplicitAuthFlow = false;

function sanitizeText(value, maxLen = 120) {
  return String(value ?? "")
    .trim()
    .slice(0, maxLen);
}

async function sha256Hex(text) {
  const data = new TextEncoder().encode(text);
  const hashBuffer = await window.crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function getDemoVault(uid) {
  return readJson(`${DEMO_DATA_PREFIX}${uid}`, {
    profile: null,
    cart: {},
    orders: []
  });
}

function saveDemoVault(uid, vault) {
  writeJson(`${DEMO_DATA_PREFIX}${uid}`, vault);
}

export function getGuestCart() {
  const list = readJson(GUEST_CART_KEY, []);
  return Array.isArray(list) ? list : [];
}

export function saveGuestCart(items) {
  writeJson(GUEST_CART_KEY, items);
}

export function clearGuestCart() {
  localStorage.removeItem(GUEST_CART_KEY);
}

export function getDbMode() {
  return mode;
}

export function getCurrentCustomer() {
  return currentUser
    ? { user: currentUser, profile: currentProfile }
    : null;
}

function notifyAuthChanged() {
  if (typeof authListener === "function") {
    authListener(getCurrentCustomer());
  }
}

async function ensureFirebaseModules() {
  if (fbApp && fbAuth && fbDb) return;
  const base = `https://www.gstatic.com/firebasejs/${FIREBASE_CDN_VERSION}`;
  const [appModule, authModule, firestoreModule] = await Promise.all([
    import(`${base}/firebase-app.js`),
    import(`${base}/firebase-auth.js`),
    import(`${base}/firebase-firestore.js`)
  ]);
  authMod = authModule;
  fsMod = firestoreModule;
  fbApp = appModule.initializeApp(FIREBASE_CONFIG);
  fbAuth = authMod.getAuth(fbApp);
  fbDb = fsMod.getFirestore(fbApp);
}

async function loadFirebaseProfile(user) {
  const userRef = fsMod.doc(fbDb, "users", user.uid);
  const snap = await fsMod.getDoc(userRef);
  if (snap.exists()) {
    return snap.data();
  }
  const now = fsMod.serverTimestamp();
  const initialProfile = {
    uid: user.uid,
    name: sanitizeText(user.displayName || "Aventureiro(a)", 80),
    email: sanitizeText(user.email || "", 120),
    phone: "",
    neighborhood: "",
    role: "customer",
    favorites: [],
    createdAt: now,
    updatedAt: now
  };
  await fsMod.setDoc(userRef, initialProfile);
  const freshSnap = await fsMod.getDoc(userRef);
  return freshSnap.exists() ? freshSnap.data() : initialProfile;
}

export async function initCustomerDb(onAuthChange) {
  authListener = onAuthChange;

  if (mode === "firebase") {
    try {
      await ensureFirebaseModules();
      authMod.onAuthStateChanged(fbAuth, async (user) => {
        if (isExplicitAuthFlow) return;
        currentUser = user || null;
        if (user) {
          currentProfile = await loadFirebaseProfile(user);
          await syncGuestCartToCustomer();
        } else {
          currentProfile = null;
        }
        notifyAuthChanged();
      });
      return;
    } catch (err) {
      console.error("Falha ao iniciar Firebase; alternando para modo demo:", err);
      mode = "demo";
    }
  }

  // Modo Demonstração Local (isolado por UID no navegador)
  const savedUid = localStorage.getItem(DEMO_SESSION_KEY);
  if (savedUid) {
    const vault = getDemoVault(savedUid);
    if (vault.profile) {
      currentUser = { uid: savedUid, email: vault.profile.email };
      currentProfile = vault.profile;
    } else {
      localStorage.removeItem(DEMO_SESSION_KEY);
    }
  }
  notifyAuthChanged();
}

export async function registerCustomer({ name, email, phone, neighborhood, password }) {
  const cleanName = sanitizeText(name, 80);
  const cleanEmail = sanitizeText(email, 120).toLowerCase();
  const cleanPhone = sanitizeText(phone, 25);
  const cleanNeighborhood = sanitizeText(neighborhood, 100);

  if (cleanName.length < 2) throw new Error("Informe seu nome completo.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) throw new Error("E-mail inválido.");
  if (cleanPhone.length < 8) throw new Error("Informe um WhatsApp ou telefone válido.");
  if (!password || password.length < 6) throw new Error("A senha deve ter ao menos 6 caracteres.");

  if (mode === "firebase") {
    isExplicitAuthFlow = true;
    try {
      const cred = await authMod.createUserWithEmailAndPassword(fbAuth, cleanEmail, password);
      await authMod.updateProfile(cred.user, { displayName: cleanName });
      const now = fsMod.serverTimestamp();
      const profileDoc = {
        uid: cred.user.uid,
        name: cleanName,
        email: cleanEmail,
        phone: cleanPhone,
        neighborhood: cleanNeighborhood,
        role: "customer",
        favorites: [],
        createdAt: now,
        updatedAt: now
      };
      await fsMod.setDoc(fsMod.doc(fbDb, "users", cred.user.uid), profileDoc);
      currentUser = cred.user;
      currentProfile = profileDoc;
      await syncGuestCartToCustomer();
      notifyAuthChanged();
      return getCurrentCustomer();
    } finally {
      isExplicitAuthFlow = false;
    }
  }

  const users = readJson(DEMO_USERS_KEY, {});
  if (users[cleanEmail]) {
    throw new Error("Já existe uma conta cadastrada com este e-mail.");
  }

  const uid = "demo_" + (await sha256Hex(cleanEmail + ":" + Date.now())).slice(0, 20);
  const salt = uid.slice(0, 12);
  const passwordHash = await sha256Hex(`${salt}:${password}`);

  users[cleanEmail] = { uid, salt, passwordHash };
  writeJson(DEMO_USERS_KEY, users);

  const nowIso = new Date().toISOString();
  const profile = {
    uid,
    name: cleanName,
    email: cleanEmail,
    phone: cleanPhone,
    neighborhood: cleanNeighborhood,
    role: "customer",
    favorites: [],
    createdAt: nowIso,
    updatedAt: nowIso
  };
  saveDemoVault(uid, { profile, cart: {}, orders: [] });
  localStorage.setItem(DEMO_SESSION_KEY, uid);
  currentUser = { uid, email: cleanEmail };
  currentProfile = profile;
  await syncGuestCartToCustomer();
  notifyAuthChanged();
  return getCurrentCustomer();
}

export async function loginCustomer({ email, password }) {
  const cleanEmail = sanitizeText(email, 120).toLowerCase();
  if (!cleanEmail || !password) throw new Error("Preencha e-mail e senha.");

  if (mode === "firebase") {
    const cred = await authMod.signInWithEmailAndPassword(fbAuth, cleanEmail, password);
    currentUser = cred.user;
    currentProfile = await loadFirebaseProfile(cred.user);
    await syncGuestCartToCustomer();
    notifyAuthChanged();
    return getCurrentCustomer();
  }

  const users = readJson(DEMO_USERS_KEY, {});
  const record = users[cleanEmail];
  if (!record) {
    throw new Error("E-mail ou senha incorretos.");
  }
  const candidateHash = await sha256Hex(`${record.salt}:${password}`);
  if (candidateHash !== record.passwordHash) {
    throw new Error("E-mail ou senha incorretos.");
  }

  const vault = getDemoVault(record.uid);
  localStorage.setItem(DEMO_SESSION_KEY, record.uid);
  currentUser = { uid: record.uid, email: cleanEmail };
  currentProfile = vault.profile;
  await syncGuestCartToCustomer();
  notifyAuthChanged();
  return getCurrentCustomer();
}

export async function loginWithGoogle() {
  if (mode === "firebase") {
    const provider = new authMod.GoogleAuthProvider();
    const cred = await authMod.signInWithPopup(fbAuth, provider);
    currentUser = cred.user;
    currentProfile = await loadFirebaseProfile(cred.user);
    await syncGuestCartToCustomer();
    notifyAuthChanged();
    return getCurrentCustomer();
  }

  // Simulação segura no modo demo local
  const demoEmail = "visitante.google@dadosmagicos.demo";
  const users = readJson(DEMO_USERS_KEY, {});
  let uid = users[demoEmail]?.uid;
  if (!uid) {
    uid = "demo_google_cliente";
    users[demoEmail] = { uid, salt: "google", passwordHash: "oauth" };
    writeJson(DEMO_USERS_KEY, users);
    const nowIso = new Date().toISOString();
    saveDemoVault(uid, {
      profile: {
        uid,
        name: "Cliente Google (Demo)",
        email: demoEmail,
        phone: "(11) 99999-0000",
        neighborhood: "Centro",
        role: "customer",
        favorites: [],
        createdAt: nowIso,
        updatedAt: nowIso
      },
      cart: {},
      orders: []
    });
  }
  const vault = getDemoVault(uid);
  localStorage.setItem(DEMO_SESSION_KEY, uid);
  currentUser = { uid, email: demoEmail };
  currentProfile = vault.profile;
  await syncGuestCartToCustomer();
  notifyAuthChanged();
  return getCurrentCustomer();
}

export async function logoutCustomer() {
  if (mode === "firebase" && fbAuth) {
    await authMod.signOut(fbAuth);
  }
  localStorage.removeItem(DEMO_SESSION_KEY);
  currentUser = null;
  currentProfile = null;
  notifyAuthChanged();
}

export async function updateCustomerProfile({ name, phone, neighborhood }) {
  if (!currentUser) throw new Error("Faça login para atualizar seu perfil.");
  const cleanName = sanitizeText(name, 80);
  const cleanPhone = sanitizeText(phone, 25);
  const cleanNeighborhood = sanitizeText(neighborhood, 100);
  if (cleanName.length < 2) throw new Error("Nome inválido.");

  if (mode === "firebase") {
    const userRef = fsMod.doc(fbDb, "users", currentUser.uid);
    await fsMod.updateDoc(userRef, {
      name: cleanName,
      phone: cleanPhone,
      neighborhood: cleanNeighborhood,
      updatedAt: fsMod.serverTimestamp()
    });
    currentProfile = {
      ...currentProfile,
      name: cleanName,
      phone: cleanPhone,
      neighborhood: cleanNeighborhood
    };
    notifyAuthChanged();
    return currentProfile;
  }

  const vault = getDemoVault(currentUser.uid);
  vault.profile = {
    ...vault.profile,
    name: cleanName,
    phone: cleanPhone,
    neighborhood: cleanNeighborhood,
    updatedAt: new Date().toISOString()
  };
  saveDemoVault(currentUser.uid, vault);
  currentProfile = vault.profile;
  notifyAuthChanged();
  return currentProfile;
}

export async function toggleCustomerFavorite(gameId) {
  if (!currentUser || !currentProfile) {
    throw new Error("AUTH_REQUIRED");
  }
  const cleanId = sanitizeText(gameId, 60);
  const prev = Array.isArray(currentProfile.favorites) ? currentProfile.favorites : [];
  const exists = prev.includes(cleanId);
  const next = exists ? prev.filter((id) => id !== cleanId) : [...prev, cleanId].slice(0, 50);

  if (mode === "firebase") {
    await fsMod.updateDoc(fsMod.doc(fbDb, "users", currentUser.uid), {
      favorites: next,
      updatedAt: fsMod.serverTimestamp()
    });
  } else {
    const vault = getDemoVault(currentUser.uid);
    vault.profile.favorites = next;
    vault.profile.updatedAt = new Date().toISOString();
    saveDemoVault(currentUser.uid, vault);
  }

  currentProfile = { ...currentProfile, favorites: next };
  notifyAuthChanged();
  return !exists;
}

export function buildCartItemId({ gameId, planId, addonId, startDate }) {
  return `${gameId}__${planId}__${addonId}__${startDate}`.replace(/[^a-zA-Z0-9_-]/g, "_");
}

export async function getCustomerCart() {
  if (!currentUser) {
    return getGuestCart();
  }

  if (mode === "firebase") {
    const colRef = fsMod.collection(fbDb, "users", currentUser.uid, "cart");
    const snap = await fsMod.getDocs(colRef);
    const items = [];
    snap.forEach((docSnap) => {
      items.push({ id: docSnap.id, ...docSnap.data() });
    });
    return items;
  }

  const vault = getDemoVault(currentUser.uid);
  return Object.entries(vault.cart || {}).map(([id, data]) => ({ id, ...data }));
}

export async function upsertCartItem(item) {
  const cartItemId = buildCartItemId(item);
  const qty = Math.min(10, Math.max(1, Math.trunc(Number(item.quantity) || 1)));

  if (!currentUser) {
    const guest = getGuestCart();
    const idx = guest.findIndex((x) => x.id === cartItemId);
    if (idx >= 0) {
      guest[idx].quantity = Math.min(10, guest[idx].quantity + qty);
    } else {
      guest.push({ id: cartItemId, ...item, quantity: qty });
    }
    saveGuestCart(guest);
    return guest;
  }

  if (mode === "firebase") {
    const itemRef = fsMod.doc(fbDb, "users", currentUser.uid, "cart", cartItemId);
    const existing = await fsMod.getDoc(itemRef);
    if (existing.exists()) {
      const nextQty = Math.min(10, (existing.data().quantity || 1) + (item.deltaMode ? item.deltaQty : qty));
      await fsMod.updateDoc(itemRef, {
        quantity: Math.max(1, nextQty),
        updatedAt: fsMod.serverTimestamp()
      });
    } else {
      await fsMod.setDoc(itemRef, {
        uid: currentUser.uid,
        gameId: sanitizeText(item.gameId, 60),
        gameTitle: sanitizeText(item.gameTitle, 100),
        planId: sanitizeText(item.planId, 30),
        planLabel: sanitizeText(item.planLabel, 40),
        addonId: sanitizeText(item.addonId, 30),
        startDate: sanitizeText(item.startDate, 10),
        quantity: qty,
        unitPrice: Number(item.unitPrice),
        createdAt: fsMod.serverTimestamp(),
        updatedAt: fsMod.serverTimestamp()
      });
    }
    return getCustomerCart();
  }

  const vault = getDemoVault(currentUser.uid);
  vault.cart = vault.cart || {};
  if (vault.cart[cartItemId]) {
    const nextQty = Math.min(10, vault.cart[cartItemId].quantity + (item.deltaMode ? item.deltaQty : qty));
    vault.cart[cartItemId].quantity = Math.max(1, nextQty);
    vault.cart[cartItemId].updatedAt = new Date().toISOString();
  } else {
    const nowIso = new Date().toISOString();
    vault.cart[cartItemId] = {
      uid: currentUser.uid,
      gameId: sanitizeText(item.gameId, 60),
      gameTitle: sanitizeText(item.gameTitle, 100),
      planId: sanitizeText(item.planId, 30),
      planLabel: sanitizeText(item.planLabel, 40),
      addonId: sanitizeText(item.addonId, 30),
      startDate: sanitizeText(item.startDate, 10),
      quantity: qty,
      unitPrice: Number(item.unitPrice),
      createdAt: nowIso,
      updatedAt: nowIso
    };
  }
  saveDemoVault(currentUser.uid, vault);
  return getCustomerCart();
}

export async function setCartItemQuantity(cartItemId, newQty) {
  const qty = Math.min(10, Math.max(1, Math.trunc(Number(newQty) || 1)));

  if (!currentUser) {
    const guest = getGuestCart().map((x) => (x.id === cartItemId ? { ...x, quantity: qty } : x));
    saveGuestCart(guest);
    return guest;
  }

  if (mode === "firebase") {
    const itemRef = fsMod.doc(fbDb, "users", currentUser.uid, "cart", cartItemId);
    await fsMod.updateDoc(itemRef, {
      quantity: qty,
      updatedAt: fsMod.serverTimestamp()
    });
    return getCustomerCart();
  }

  const vault = getDemoVault(currentUser.uid);
  if (vault.cart?.[cartItemId]) {
    vault.cart[cartItemId].quantity = qty;
    vault.cart[cartItemId].updatedAt = new Date().toISOString();
    saveDemoVault(currentUser.uid, vault);
  }
  return getCustomerCart();
}

export async function removeCartItem(cartItemId) {
  if (!currentUser) {
    const guest = getGuestCart().filter((x) => x.id !== cartItemId);
    saveGuestCart(guest);
    return guest;
  }

  if (mode === "firebase") {
    await fsMod.deleteDoc(fsMod.doc(fbDb, "users", currentUser.uid, "cart", cartItemId));
    return getCustomerCart();
  }

  const vault = getDemoVault(currentUser.uid);
  if (vault.cart) {
    delete vault.cart[cartItemId];
    saveDemoVault(currentUser.uid, vault);
  }
  return getCustomerCart();
}

export async function syncGuestCartToCustomer() {
  if (!currentUser) return;
  const guest = getGuestCart();
  if (!guest.length) return;
  for (const item of guest) {
    await upsertCartItem(item);
  }
  clearGuestCart();
}

export async function placeCustomerOrder({ deliveryMethod, addressNote, items, totalAmount }) {
  if (!currentUser || !currentProfile) {
    throw new Error("AUTH_REQUIRED");
  }
  if (!items || items.length === 0) {
    throw new Error("Seu carrinho está vazio.");
  }

  const customerName = sanitizeText(currentProfile.name || "Cliente", 80);
  const customerPhone = sanitizeText(currentProfile.phone || "Não informado", 25);
  const safeDelivery = deliveryMethod === "entrega" ? "entrega" : "retirada";
  const safeAddressNote = sanitizeText(addressNote || "", 200);
  const itemsSummary = items.slice(0, 25).map((item) =>
    sanitizeText(
      `${item.gameTitle} | ${item.planLabel} | Qtd: ${item.quantity} | Retirada: ${item.startDate} | R$ ${(
        item.unitPrice * item.quantity
      )
        .toFixed(2)
        .replace(".", ",")}`,
      180
    )
  );
  const itemCount = items.reduce((acc, it) => acc + Math.trunc(Number(it.quantity || 1)), 0);
  const safeTotal = Number(Number(totalAmount).toFixed(2));

  if (mode === "firebase") {
    const batch = fsMod.writeBatch(fbDb);
    const orderRef = fsMod.doc(fsMod.collection(fbDb, "users", currentUser.uid, "orders"));
    batch.set(orderRef, {
      uid: currentUser.uid,
      customerName,
      customerPhone: customerPhone.length >= 8 ? customerPhone : "(00) 00000-0000",
      deliveryMethod: safeDelivery,
      addressNote: safeAddressNote,
      itemsSummary,
      itemCount,
      totalAmount: safeTotal,
      status: "pendente",
      createdAt: fsMod.serverTimestamp(),
      updatedAt: fsMod.serverTimestamp()
    });

    for (const item of items) {
      const cartRef = fsMod.doc(fbDb, "users", currentUser.uid, "cart", item.id);
      batch.delete(cartRef);
    }
    await batch.commit();
    return orderRef.id;
  }

  const vault = getDemoVault(currentUser.uid);
  const orderId = "PED-" + Math.random().toString(36).slice(2, 8).toUpperCase();
  const nowIso = new Date().toISOString();
  vault.orders = vault.orders || [];
  vault.orders.unshift({
    id: orderId,
    uid: currentUser.uid,
    customerName,
    customerPhone,
    deliveryMethod: safeDelivery,
    addressNote: safeAddressNote,
    itemsSummary,
    itemCount,
    totalAmount: safeTotal,
    status: "pendente",
    createdAt: nowIso,
    updatedAt: nowIso
  });
  vault.cart = {};
  saveDemoVault(currentUser.uid, vault);
  return orderId;
}

export async function getCustomerOrders() {
  if (!currentUser) return [];

  if (mode === "firebase") {
    const q = fsMod.query(
      fsMod.collection(fbDb, "users", currentUser.uid, "orders"),
      fsMod.orderBy("createdAt", "desc"),
      fsMod.limit(25)
    );
    const snap = await fsMod.getDocs(q);
    const orders = [];
    snap.forEach((docSnap) => {
      orders.push({ id: docSnap.id, ...docSnap.data() });
    });
    return orders;
  }

  const vault = getDemoVault(currentUser.uid);
  return vault.orders || [];
}

export async function cancelCustomerOrder(orderId) {
  if (!currentUser) throw new Error("AUTH_REQUIRED");

  if (mode === "firebase") {
    await fsMod.updateDoc(fsMod.doc(fbDb, "users", currentUser.uid, "orders", orderId), {
      status: "cancelado",
      updatedAt: fsMod.serverTimestamp()
    });
    return;
  }

  const vault = getDemoVault(currentUser.uid);
  const target = (vault.orders || []).find((o) => o.id === orderId);
  if (target && target.status === "pendente") {
    target.status = "cancelado";
    target.updatedAt = new Date().toISOString();
    saveDemoVault(currentUser.uid, vault);
  }
}
