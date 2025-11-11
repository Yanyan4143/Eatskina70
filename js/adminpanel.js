// --- Data & DOM Elements ---
let inventory = JSON.parse(localStorage.getItem('pos_inventory_v1') || '[]');
let history = JSON.parse(localStorage.getItem('pos_history_v1') || '[]');

const totalSalesEl = document.getElementById('totalSales');
const totalItemsEl = document.getElementById('totalItems');
const totalUsersEl = document.getElementById('totalUsers');

const inventoryList = document.getElementById('inventoryList');
const auditList = document.getElementById('auditList');
const salesList = document.getElementById('salesList');

const tabs = document.querySelectorAll('.nav-btn');
const tabContents = document.querySelectorAll('.tab-content');
const logoutBtn = document.getElementById('logoutBtn');

// --- Chart Setup ---
let salesChart, categoryChart, topItemsChart;
function initCharts(){
    const salesCtx = document.getElementById('salesChart').getContext('2d');
    salesChart = new Chart(salesCtx,{
        type:'line',
        data:{labels:[], datasets:[{label:'Sales', data:[], borderColor:'#2A9D8F', backgroundColor:'rgba(42,157,143,0.2)'}]},
        options:{responsive:true, maintainAspectRatio:false}
    });

    const categoryCtx = document.getElementById('categoryChart').getContext('2d');
    categoryChart = new Chart(categoryCtx,{
        type:'doughnut',
        data:{labels:[], datasets:[{label:'Category Sales', data:[], backgroundColor:['#2A9D8F','#21867A','#74C69D','#52B788']}]},
        options:{responsive:true, maintainAspectRatio:false}
    });

    const topItemsCtx = document.getElementById('topItemsChart').getContext('2d');
    topItemsChart = new Chart(topItemsCtx,{
        type:'bar',
        data:{labels:[], datasets:[{label:'Top Items', data:[], backgroundColor:'#2A9D8F'}]},
        options:{responsive:true, maintainAspectRatio:false, indexAxis:'y'}
    });
}

// --- Tab Navigation ---
tabs.forEach(btn=>{
    btn.addEventListener('click',()=>{
        tabs.forEach(b=>b.classList.remove('active'));
        btn.classList.add('active');
        const tab = btn.dataset.tab;
        tabContents.forEach(c=>c.style.display=c.id===tab?'block':'none');
    });
});

// --- Render Functions ---
function renderInventory(){
    inventoryList.innerHTML = '';
    if(!inventory.length){ inventoryList.innerHTML='<div class="empty">No items in inventory</div>'; return; }
    inventory.forEach(it=>{
        const div = document.createElement('div');
        div.className='inventory-card';
        div.innerHTML=`<div class="truncate">${it.name} - ₱${it.price.toFixed(2)}</div>
                       <button onclick="removeInventoryItem('${it.id}')">Remove</button>`;
        inventoryList.appendChild(div);
    });
}

function renderSales(){
    salesList.innerHTML = '';
    if(!history.length){ salesList.innerHTML='<div class="empty">No sales yet</div>'; return; }
    history.forEach(s=>{
        const div = document.createElement('div');
        div.className='sales-card';
        const t = new Date(s.time);
        div.innerHTML=`<div>${t.toLocaleString()} - ₱${s.subtotal.toFixed(2)}</div>`;
        salesList.appendChild(div);
    });
}

function renderAudit(){
    auditList.innerHTML = '';
    if(!history.length){ auditList.innerHTML='<div class="empty">No audit logs</div>'; return; }
    history.forEach(s=>{
        const div = document.createElement('div');
        div.className='audit-card';
        const t = new Date(s.time);
        div.innerHTML=`<div>Sale ID: ${s.id} | ${t.toLocaleString()} | ₱${s.subtotal.toFixed(2)}</div>`;
        auditList.appendChild(div);
    });
}

// --- Remove Inventory Item ---
function removeInventoryItem(id){
    inventory = inventory.filter(it=>it.id!==id);
    localStorage.setItem('pos_inventory_v1', JSON.stringify(inventory));
    renderInventory();
}

// --- Stats & Charts Update ---
function updateDashboard(){
    // Stats
    totalSalesEl.textContent = '₱'+history.reduce((a,s)=>a+s.subtotal,0).toFixed(2);
    totalItemsEl.textContent = inventory.length;
    totalUsersEl.textContent = 1;

    // Sales Chart (daily total)
    const salesMap = {};
    history.forEach(s=>{
        const d = new Date(s.time).toLocaleDateString();
        salesMap[d] = (salesMap[d]||0)+s.subtotal;
    });
    salesChart.data.labels = Object.keys(salesMap);
    salesChart.data.datasets[0].data = Object.values(salesMap);
    salesChart.update();

    // Category Chart
    const catMap = {};
    history.forEach(s=>{
        s.items.forEach(it=>{
            catMap[it.category] = (catMap[it.category]||0)+it.qty;
        });
    });
    categoryChart.data.labels = Object.keys(catMap);
    categoryChart.data.datasets[0].data = Object.values(catMap);
    categoryChart.update();

    // Top Items Chart
    const itemMap = {};
    history.forEach(s=>{
        s.items.forEach(it=>{
            itemMap[it.name] = (itemMap[it.name]||0)+it.qty;
        });
    });
    const topItems = Object.entries(itemMap).sort((a,b)=>b[1]-a[1]).slice(0,10);
    topItemsChart.data.labels = topItems.map(x=>x[0]);
    topItemsChart.data.datasets[0].data = topItems.map(x=>x[1]);
    topItemsChart.update();
}

// --- Logout ---
logoutBtn.addEventListener('click',()=>{
    localStorage.removeItem('pos_user');
    window.location.href='index.html';
});

// --- Init ---
initCharts();
renderInventory();
renderSales();
renderAudit();
updateDashboard();

// --- Live Update for Cashier Panel ---
window.addEventListener('storage', e=>{
    if(['pos_inventory_v1','pos_history_v1'].includes(e.key)){
        inventory = JSON.parse(localStorage.getItem('pos_inventory_v1')||'[]');
        history = JSON.parse(localStorage.getItem('pos_history_v1')||'[]');
        renderInventory(); renderSales(); renderAudit(); updateDashboard();
    }
});
