// AJ Billing cloud API client.
// Bills, menu items, categories and settings are stored in the shared PostgreSQL database.
// Only the temporary cart/theme/session remain in this browser.

const DEFAULT_CATEGORIES = [
  { id: 1, name: "VEG BIRYANI" }, { id: 2, name: "NON-VEG BIRYANI" }, { id: 3, name: "ARABIAN MANDI" }, { id: 4, name: "COOL & BEVARAGES" },
  { id: 5, name: "VEG CURRIES" }, { id: 6, name: "NON-VEG CURRIES" }, { id: 7, name: "VEG & NON-VEG RICE" }, { id: 8, name: "VEG SOUP" },
  { id: 9, name: "NON-VEG SOUP" }, { id: 10, name: "STARTER VEG." }, { id: 11, name: "STARTER NON-VEG." }, { id: 12, name: "TANDOORI" },
  { id: 13, name: "ROTI'S" }
];
const DEFAULT_SETTINGS = { restaurant_name: "AJ Restaurant", address: "Main Road, Sudimalla, Telangana – 507123", phone: "📞 9866330527", paper_size: "80mm" };

const TOKEN_KEY = "rb_token";
const USER_KEY = "rb_user";
const LOCAL_MIGRATED_KEY = "rb_cloud_migrated_v1";

function token() { return localStorage.getItem(TOKEN_KEY) || ""; }
function getLocal(key, fallback) { try { const v=localStorage.getItem(key); return v ? JSON.parse(v) : fallback; } catch { return fallback; } }
function headers(json=true) { const h={}; if(json) h["Content-Type"]="application/json"; if(token()) h.Authorization=`Bearer ${token()}`; return h; }

async function request(path, options={}) {
  const res = await fetch(`/api/${path}`, { ...options, headers: { ...headers(options.body !== undefined), ...(options.headers||{}) } });
  let body = null;
  try { body = await res.json(); } catch { body = null; }
  if (!res.ok || body === null) {
    if (res.status === 401) {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
      window.dispatchEvent(new Event("auth-invalid"));
    }
    throw new Error(body?.message || `Request failed (${res.status})`);
  }
  return body;
}

async function migrateOldBrowserData() {
  if (localStorage.getItem(LOCAL_MIGRATED_KEY)) return;
  const oldBills=getLocal("rb_bills",[]);
  const oldItems=getLocal("rb_items",[]);
  const oldCats=getLocal("rb_categories",DEFAULT_CATEGORIES);
  const oldSettings=getLocal("rb_settings",DEFAULT_SETTINGS);
  try {
    await request("sync", { method:"POST", body:JSON.stringify({ bills:oldBills, items:oldItems, categories:oldCats, settings:oldSettings }) });
    localStorage.setItem(LOCAL_MIGRATED_KEY,"1");
  } catch(e) { console.warn("Cloud migration will retry:",e.message); }
}

const cache = new Map();
const inflight = new Map();
const CACHE_TTL_MS = 30000;

function clearApiCache(...keys) {
  if (!keys.length) {
    cache.clear();
    inflight.clear();
    return;
  }
  for (const k of keys) {
    cache.delete(k);
    inflight.delete(k);
  }
}

async function cachedGet(key, path) {
  const hit = cache.get(key);
  if (hit && Date.now() - hit.ts < CACHE_TTL_MS) {
    return hit.data;
  }
  if (inflight.has(key)) {
    return inflight.get(key);
  }
  const p = request(path)
    .then(data => {
      cache.set(key, { data, ts: Date.now() });
      return data;
    })
    .finally(() => {
      inflight.delete(key);
    });
  inflight.set(key, p);
  return p;
}

export async function login(username,password) {
  clearApiCache();
  const data=await request("login",{method:"POST",body:JSON.stringify({username,password})});
  localStorage.setItem(TOKEN_KEY,data.token); localStorage.setItem(USER_KEY,JSON.stringify(data.user));
  await migrateOldBrowserData();
  return data.user;
}
export function getCurrentUser(){
  const t = localStorage.getItem(TOKEN_KEY);
  const u = getLocal(USER_KEY, null);
  if (!t || !u) return null;
  return u;
}
export function logout(){ clearApiCache(); localStorage.removeItem(TOKEN_KEY); localStorage.removeItem(USER_KEY); }

export async function getCategories(){ return cachedGet("categories", "categories"); }
export async function addCategory(name){ const r = await request("categories",{method:"POST",body:JSON.stringify({name})}); clearApiCache("categories","items"); return r; }
export async function editCategory(id,name){ const r = await request(`categories/${id}`,{method:"PUT",body:JSON.stringify({name})}); clearApiCache("categories","items"); return r; }
export async function deleteCategory(id){ const r = await request(`categories/${id}`,{method:"DELETE"}); clearApiCache("categories","items"); return r; }

export async function getItems(reseed=false){
  if (reseed) clearApiCache("items", "categories");
  return cachedGet("items", "items" + (reseed ? "?reseed=true" : ""));
}
export async function addItem(data){ const r = await request("items",{method:"POST",body:JSON.stringify(data)}); clearApiCache("items"); return r; }
export async function editItem(id,data){ const r = await request(`items/${id}`,{method:"PUT",body:JSON.stringify(data)}); clearApiCache("items"); return r; }
export async function deleteItem(id){ const r = await request(`items/${id}`,{method:"DELETE"}); clearApiCache("items"); return r; }

export function getCart(){ return getLocal("rb_cart",[]); }
export function saveCart(cart){ localStorage.setItem("rb_cart",JSON.stringify(cart||[])); }

export async function getSettings(){ return cachedGet("settings", "settings"); }
export async function saveSettings(data){ const r = await request("settings",{method:"PUT",body:JSON.stringify(data)}); clearApiCache("settings"); return r; }

export async function createBill(data){ const r = await request("bills",{method:"POST",body:JSON.stringify(data)}); clearApiCache("bills","daily"); return r; }
export async function getBills(){ return cachedGet("bills", "bills"); }
export async function getBill(id){ return request(`bills/${id}`); }
export async function deleteBill(id){ const r = await request(`bills/${id}`,{method:"DELETE"}); clearApiCache("bills","daily"); return r; }
export async function getSalesReport(){ return cachedGet("daily", "daily"); }
export async function clearData(password){ const r = await request("clear",{method:"POST",body:JSON.stringify({password})}); clearApiCache("bills","daily"); return r; }

export const api={login,getCurrentUser,logout,categories:getCategories,addCategory,editCategory,deleteCategory,items:getItems,addItem,editItem,deleteItem,settings:getSettings,saveSettings,createBill,bills:getBills,bill:getBill,deleteBill,daily:getSalesReport,clearData,getCart,saveCart};
