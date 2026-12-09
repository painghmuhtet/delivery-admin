// delivery-admin/app.js
const API_URL = "https://api.mmapp.store";

function getAdminToken() {
  return localStorage.getItem("adminToken") ||
    localStorage.getItem("admin_token") ||
    localStorage.getItem("token") || "";
}

async function apiRequest(path, options = {}) {
  const headers = new Headers(options.headers || {});
  headers.set("Accept", "application/json");
  if (options.body) headers.set("Content-Type", "application/json");
  const token = getAdminToken();
  if (token) headers.set("Authorization", `Bearer ${token}`);

  const response = await fetch(`${API_URL}${path}`, {
    ...options, headers, credentials: "omit"
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (response.status === 401 || response.status === 403) {
      throw new Error("Admin login required or session expired.");
    }
    throw new Error(data.error || `API request failed (${response.status})`);
  }
  return data;
}

function setStat(index, value) {
  const el = document.querySelector(`.stat-card:nth-child(${index}) p`);
  if (el) el.textContent = String(value);
}

function addCell(row, value) {
  const td = document.createElement("td");
  td.textContent = value == null ? "—" : String(value);
  row.appendChild(td);
  return td;
}

function renderDeliveries(deliveries) {
  const tbody = document.querySelector(".data-table tbody");
  if (!tbody) return;
  tbody.replaceChildren();

  if (!deliveries.length) {
    const row = document.createElement("tr");
    const td = addCell(row, "No deliveries found.");
    td.colSpan = 6;
    td.style.textAlign = "center";
    tbody.appendChild(row);
    return;
  }

  deliveries.forEach(delivery => {
    const row = document.createElement("tr");
    addCell(row, delivery.reference_number ? `#${delivery.reference_number}` : delivery.id);
    addCell(row, delivery.drop_addr || delivery.drop_address);
    addCell(row, delivery.driver_name || "Unassigned");
    addCell(row, `$${Number(delivery.cod_amount || 0).toFixed(2)}`);

    const statusCell = addCell(row, "");
    const badge = document.createElement("span");
    badge.className = "badge";
    badge.textContent = delivery.status || "UNKNOWN";
    badge.classList.add(String(delivery.status || "unknown").toUpperCase().replace(/[^A-Z0-9_-]/g, ""));
    statusCell.appendChild(badge);

    const actionCell = document.createElement("td");
    const button = document.createElement("button");
    button.className = delivery.status === "REQUESTED" ? "btn btn-primary" : "btn";
    button.textContent = delivery.status === "REQUESTED" ? "Assign" : "View";
    if (delivery.status === "REQUESTED") {
      button.addEventListener("click", () => assignDriver(delivery.id, button));
    } else {
      button.disabled = true;
    }
    actionCell.appendChild(button);
    row.appendChild(actionCell);
    tbody.appendChild(row);
  });
}

async function loadDashboard() {
  const tbody = document.querySelector(".data-table tbody");
  try {
    const data = await apiRequest("/api/admin/deliveries");
    const deliveries = Array.isArray(data.deliveries) ? data.deliveries : [];
    renderDeliveries(deliveries);
    setStat(1, deliveries.length);
    setStat(2, deliveries.filter(d => d.status === "REQUESTED").length);
    const cod = deliveries.reduce((sum, d) =>
      sum + ((d.cod_remitted === true || d.cod_remitted === 1) ? 0 : Number(d.cod_amount || 0)), 0);
    setStat(3, `$${cod.toFixed(2)}`);
  } catch (error) {
    console.error("Dashboard load error:", error);
    if (tbody) {
      const row = document.createElement("tr");
      const td = addCell(row, error.message);
      td.colSpan = 6;
      td.style.textAlign = "center";
      tbody.replaceChildren(row);
    }
  }
}

async function assignDriver(deliveryId, button) {
  const driverId = window.prompt("Enter Driver ID (e.g. fj-demo-driver-01):");
  if (!driverId || !driverId.trim()) return;
  if (button) button.disabled = true;
  try {
    await apiRequest(`/api/admin/deliveries/${encodeURIComponent(deliveryId)}/assign`, {
      method: "PATCH",
      body: JSON.stringify({ driverId: driverId.trim() })
    });
    window.alert("Driver assigned.");
    await loadDashboard();
  } catch (error) {
    window.alert(error.message);
  } finally {
    if (button) button.disabled = false;
  }
}

window.loadDashboard = loadDashboard;
window.assignDriver = assignDriver;
document.addEventListener("DOMContentLoaded", loadDashboard);
