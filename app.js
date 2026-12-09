// API URL ကို သတ်မှတ်ပါ
const API_URL = "https://api.mmapp.store"; 

// Admin Token (နောက်ပိုင်း Login စနစ် ထည့်ရင် သုံးဖို့)
// လက်ရှိ Demo အတွက် ခဏထားထားပါ
let adminToken = ""; 

async function loadDashboardData() {
    try {
        // ၁။ Delivery တွေ ဆွဲထုတ်မယ် (Admin API လိုအပ်ပါတယ်)
        const res = await fetch(`${API_URL}/api/admin/deliveries`, {
            headers: { 'Authorization': `Bearer ${adminToken}` }
        });
        const data = await res.json();

        if (!res.ok) throw new Error(data.error || 'Failed to load');

        // ဒေတာတွေကို ဇယားထဲ ထည့်မယ်
        const tbody = document.querySelector('.data-table tbody');
        tbody.innerHTML = data.deliveries.map(del => `
            <tr>
                <td>#${del.reference_number}</td>
                <td>${del.drop_addr}</td>
                <td>${del.driver_name || 'Unassigned'}</td>
                <td>$${del.cod_amount}</td>
                <td><span class="badge ${del.status}">${del.status}</span></td>
                <td>
                    <button class="btn btn-primary" onclick="assignDriver('${del.id}')">Assign</button>
                </td>
            </tr>
        `).join('');

    } catch (err) {
        console.error(err);
        alert('Error loading data: ' + err.message);
    }
}

// Page စဖွင့်တာနဲ့ Data တွေ Load မယ်
window.onload = () => {
    // နောက်ပိုင်း Admin Login စနစ် ထည့်ပြီးမှ ဒါကို ခေါ်ပါ
    // loadDashboardData(); 
    console.log("Admin Dashboard Loaded");
};
