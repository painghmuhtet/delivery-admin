// delivery-admin/app.js
// Worker ရဲ့ တိုက်ရိုက် လိပ်စာကို သုံးထားပါတယ် (api.mmapp.store က 522 Error တက်နေလို့)
const API_URL = "https://delivery-api.painghmuhtet.workers.dev";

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
        ...options, 
        headers, 
        credentials: "omit"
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
        addCell(row, delivery.drop_addr || delivery.drop_address || "—");
        addCell(row, delivery.driver_name || "Unassigned");
        addCell(row, `$${Number(delivery.cod_amount || 0).toFixed(2)}`);

        const statusCell = addCell(row, "");
        const badge = document.createElement("span");
        badge.className = "badge";
        badge.textContent = delivery.status || "UNKNOWN";
        badge.classList.add(String(delivery.status || "unknown").toUpperCase().replace(/[^A-Z0-9_]/g, ""));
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
    try {
        const data = await apiRequest("/api/admin/deliveries");
        const deliveries = data.deliveries || [];
        
        // Stats တွေ တွက်ချက်မယ်
        const total = deliveries.length;
        const pending = deliveries.filter(d => d.status === 'REQUESTED').length;
        const activeDrivers = new Set(deliveries.filter(d => d.driver_id).map(d => d.driver_id)).size;
        const totalCod = deliveries.reduce((sum, d) => sum + (d.cod_remitted ? 0 : Number(d.cod_amount || 0)), 0);

        // UI မှာ ပြမယ်
        setStat(1, total);
        setStat(2, pending);
        setStat(3, `$${totalCod.toFixed(2)}`);
        setStat(4, activeDrivers);

        renderDeliveries(deliveries);

    } catch (err) {
        console.error(err);
        const tbody = document.querySelector(".data-table tbody");
        if (tbody) {
            tbody.innerHTML = `<tr><td colspan="6" style="text-align:center; color:red;">Error: ${err.message}</td></tr>`;
        }
    }
}

async function assignDriver(deliveryId, btnElement) {
    const driverId = prompt("Enter Driver ID to assign (e.g., fj-demo-driver-01):");
    if (!driverId) return;

    btnElement.disabled = true;
    btnElement.textContent = "Assigning...";

    try {
        await apiRequest(`/api/admin/deliveries/${deliveryId}/assign`, {
            method: 'PATCH',
            body: JSON.stringify({ driverId })
        });
        alert('Driver assigned successfully');
        loadDashboard(); // ဒေတာ ပြန် Load မယ်
    } catch (err) {
        alert(err.message);
        btnElement.disabled = false;
        btnElement.textContent = "Assign";
    }
}

// Page စဖွင့်တာနဲ့ Data တွေ Load မယ်
window.onload = () => {
    loadDashboard();
};
