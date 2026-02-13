// const API_BASE = "http://localhost:8000/api/stores";

// export async function fetchStores() {
//   const res = await fetch(API_BASE);
//   return res.json();
// }

// export async function createStore(payload) {
//   const res = await fetch(API_BASE, {
//     method: "POST",
//     headers: { "Content-Type": "application/json" },
//     body: JSON.stringify(payload),
//   });
//   return res.json();
// }

// export async function deleteStore(id) {
//   return fetch(`${API_BASE}/${id}`, {
//     method: "DELETE",
//   });
// }
const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:8000/api/stores";

export async function fetchStores() {
  const res = await fetch(API_BASE);
  return res.json();
}

export async function createStore(payload) {
  const res = await fetch(API_BASE, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload), // <--- FIXED: Added closing ) here
  });
  return res.json();
}

export async function deleteStore(id) {
  return fetch(`${API_BASE}/${id}`, {
    method: "DELETE",
  });
}
