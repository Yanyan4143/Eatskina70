// --- Data ---
let inventory = [], cart = {};
const inventoryEl = document.getElementById('inventory');
const cartLinesEl = document.getElementById('cartLines');
const subtotalEl = document.getElementById('subtotal');
const changeOutputEl = document.getElementById('changeOutput');
const searchInput = document.getElementById('search');
const categoryFilter = document.getElementById('categoryFilter');
const menuBtn = document.getElementById('menuBtn');
const menuBtnMobile = document.getElementById('menuBtnMobile');
const cartPanel = document.getElementById('cartPanel');
const historyPanel = document.getElementById('historyPanel');
const cashInput = document.getElementById('cashInput');
const addItemModal = document.getElementById('addItemModal');
const newItemName = document.getElementById('newItemName');
const newItemPrice = document.getElementById('newItemPrice');
const newItemCategory = document.getElementById('newItemCategory');
const newItemImage = document.getElementById('newItemImage');
const removeItemModal = document.getElementById('removeItemModal');
const removeItemList = document.getElementById('removeItemList');
const cancelRemoveItem = document.getElementById('cancelRemoveItem');
const openRemove = document.getElementById('openRemove');
const openAdd = document.getElementById('openAdd');
const burgerBtn = document.getElementById('burgerBtn');
const burgerDropdown = document.getElementById('burgerDropdown');
const cartBtnMobile = document.getElementById('cartBtnMobile');
const exportButtons = document.getElementById('exportButtons');

// --- Helpers ---
function uid(){ return Date.now().toString(36) + Math.random().toString(36).slice(2,7); }
function escapeHtml(str){ if(typeof str!=='string') str = String(str||''); return str.replace(/[&<>"'`=\/]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;','/':'&#x2F;','`':'&#x60;','=':'&#x3D;'}[c])); }
function parseCurrencyInput(v){ const n=parseFloat(String(v).replace(/[^0-9.\-]/g,'')); return isNaN(n)?0:n; }

// --- Load / Save ---
function saveInv(){ localStorage.setItem('pos_inventory_v1', JSON.stringify(inventory)); broadcastChange('pos_inventory_v1'); }
function loadInv(){ inventory = JSON.parse(localStorage.getItem('pos_inventory_v1') || '[]'); }

function saveHistory(h){ localStorage.setItem('pos_history_v1', JSON.stringify(h)); broadcastChange('pos_history_v1'); }
function loadHistory(){ return JSON.parse(localStorage.getItem('pos_history_v1') || '[]'); }

function saveCart(){ localStorage.setItem('pos_cart_v1', JSON.stringify(cart)); broadcastChange('pos_cart_v1'); }
function loadCart(){ cart = JSON.parse(localStorage.getItem('pos_cart_v1') || '{}'); }

// --- Broadcast changes for realtime sync ---
function broadcastChange(key){ localStorage.setItem('pos_last_update', JSON.stringify({key, time:Date.now()})); }

// --- Inventory Rendering ---
function renderInventory(){
    const search = searchInput.value.toLowerCase();
    const category = categoryFilter.value;
    inventoryEl.innerHTML = '';
    inventory.filter(it => (category==='all'||it.category===category) && (it.name.toLowerCase().includes(search)||it.code?.toLowerCase().includes(search)))
             .forEach(it=>{
        const el = document.createElement('div');
        el.className = 'item';
        el.innerHTML = `
            ${it.image?`<img src="${it.image}" alt="${escapeHtml(it.name)}">`:''}
            <div class="item-content">
                <strong>${escapeHtml(it.name)}</strong>
                <div>Category: ${escapeHtml(it.category)}</div>
                <div>₱${it.price.toFixed(2)}</div>
                <button data-id="${it.id}">Add</button>
            </div>`;
        inventoryEl.appendChild(el);
    });
    inventoryEl.querySelectorAll('button').forEach(btn=>btn.addEventListener('click',()=>addToCart(btn.dataset.id)));
}

// --- Cart Functions ---
function addToCart(id){
    const it = inventory.find(x=>x.id===id); if(!it) return;
    if(!cart[id]) cart[id] = {item: it, qty:0};
    cart[id].qty += 1;
    renderCart();
    saveCart();
}

function changeQty(id, delta){
    if(!cart[id]) return;
    cart[id].qty += delta;
    if(cart[id].qty <= 0) delete cart[id];
    renderCart();
    saveCart();
}

function renderCart(){
    cartLinesEl.innerHTML = '';
    Object.values(cart).forEach(line=>{
        const l = document.createElement('div'); l.className='line';
        l.innerHTML = `
        <div style="display:flex;gap:8px;align-items:center">
            ${line.item.image?`<img src="${line.item.image}">`:''}
            <div>
                <div>${escapeHtml(line.item.name)}</div>
                <div style="font-size:12px;opacity:0.8">₱${(line.item.price*line.qty).toFixed(2)} x ${line.qty} = ₱${(line.item.price*line.qty).toFixed(2)}</div>
            </div>
        </div>
        <div style="display:flex;gap:6px">
            <button class="qty-btn minus">-</button>
            <button class="qty-btn plus">+</button>
        </div>`;
        cartLinesEl.appendChild(l);
        l.querySelector('.minus').addEventListener('click',()=>changeQty(line.item.id,-1));
        l.querySelector('.plus').addEventListener('click',()=>changeQty(line.item.id,1));
    });
    subtotalEl.textContent = '₱'+Object.values(cart).reduce((s,l)=>s+l.item.price*l.qty,0).toFixed(2);
    updateSales();
}

// --- Clear Cart ---
function clearCart(){ cart={}; renderCart(); saveCart(); }

// --- Update subtotal & change ---
function updateSales(){
    const subtotal = Object.values(cart).reduce((s,l)=>s+l.item.price*l.qty,0);
    const cash = parseCurrencyInput(cashInput.value);
    changeOutputEl.textContent = (cash-subtotal>=0?cash-subtotal:0).toFixed(2);
}

// --- Checkout ---
function checkout(){
    const subtotal = Object.values(cart).reduce((s,l)=>s+l.item.price*l.qty,0);
    if(subtotal <=0){ alert('Cart empty'); return; }
    const cash = parseCurrencyInput(cashInput.value);
    if(cash < subtotal){ alert('Insufficient cash'); return; }
    const itemsArr = Object.values(cart).map(l=>({id:l.item.id,name:l.item.name,price:l.item.price,qty:l.qty}));
    const hist = loadHistory();
    hist.unshift({id:uid(), time:new Date().toISOString(), items:itemsArr, subtotal});
    saveHistory(hist);
    cart={}; renderCart(); renderHistory();
    cartPanel.style.display='flex'; historyPanel.style.display='none';
    alert('Sale recorded!');
}

// --- Sales History ---
function renderHistory(){
    const hist = loadHistory();
    const historyListEl = document.getElementById('historyList');
    historyListEl.innerHTML='';
    if(!hist.length){ historyListEl.innerHTML='<div style="text-align:center;opacity:0.7">No sales yet</div>'; return; }
    hist.forEach(s=>{
        const el = document.createElement('div'); el.className='history-line';
        const t = new Date(s.time);
        const dateStr = `${t.toLocaleDateString()} ${t.getHours()}:${t.getMinutes().toString().padStart(2,'0')}`;
        el.innerHTML = `<div>${dateStr}</div><div>₱${s.subtotal.toFixed(2)}</div>`;
        el.addEventListener('click',()=>{
            const d = document.createElement('div'); d.className='modal'; d.style.display='flex';
            d.innerHTML = `<div class="modal-content">
                <h4>Sale details</h4>
                <div>${(s.items||[]).map(it=>`${escapeHtml(it.name)} x${it.qty} = ₱${(it.price*it.qty).toFixed(2)}`).join('<br>')}</div>
                <button id="closeDetail">Close</button>
            </div>`;
            document.body.appendChild(d);
            d.querySelector('#closeDetail').addEventListener('click',()=>document.body.removeChild(d));
        });
        historyListEl.appendChild(el);
    });
}

// --- Export Functions ---
function exportExcel(){
    const hist = loadHistory();
    if(!hist.length){ alert('No sales history'); return; }
    const rows = hist.map(s=>({Date:new Date(s.time).toLocaleString(), Items:(s.items||[]).map(it=>`${it.name} x ${it.qty} = ₱${(it.price*it.qty).toFixed(2)}`).join(", "), Subtotal:s.subtotal}));
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(rows, {header:["Date","Items","Subtotal"]});
    XLSX.utils.book_append_sheet(wb, ws,"SalesHistory");
    XLSX.writeFile(wb,"Sales_History.xlsx");
}

function exportPDF(){
    const hist = loadHistory();
    if(!hist.length){ alert('No sales history'); return; }
    const doc = new jsPDF(); doc.setFontSize(18); doc.text("Sales History",14,22);
    const tableData = hist.map(s=>[new Date(s.time).toLocaleString(),(s.items||[]).map(it=>`${it.name} x${it.qty} = ₱${(it.price*it.qty).toFixed(2)}`).join(", "), `₱${s.subtotal.toFixed(2)}`]);
    doc.autoTable({head:[['Date','Items','Subtotal']], body:tableData,startY:30,styles:{fontSize:10}, headStyles:{fillColor:[42,157,143],textColor:255,halign:'center'}, alternateRowStyles:{fillColor:[224,247,250]}, columnStyles:{2:{halign:'right'}}});
    doc.save('Sales_History.pdf');
}

// --- Add / Remove Items ---
openAdd.addEventListener('click',()=>addItemModal.style.display='flex');
document.getElementById('cancelNewItem').addEventListener('click',()=>addItemModal.style.display='none');
document.getElementById('saveNewItem').addEventListener('click',()=>{
    const name=newItemName.value.trim();
    const price=parseFloat(newItemPrice.value);
    const category=newItemCategory.value;
    const file=newItemImage.files[0];
    if(!name||isNaN(price)){alert('Enter valid name & price'); return;}
    const pushItem = (img='')=>{
        inventory.push({id:uid(),name,price,category,image:img});
        saveInv(); renderInventory(); addItemModal.style.display='none';
        newItemName.value=''; newItemPrice.value=''; newItemImage.value='';
    };
    if(file){
        const reader = new FileReader();
        reader.onload = e=>pushItem(e.target.result);
        reader.readAsDataURL(file);
    } else pushItem();
});

openRemove.addEventListener('click',()=>{ renderRemoveList(); removeItemModal.style.display='flex'; });
cancelRemoveItem.addEventListener('click',()=>removeItemModal.style.display='none');

function renderRemoveList(){
    removeItemList.innerHTML='';
    if(!inventory.length){ removeItemList.innerHTML='<div style="opacity:0.7;text-align:center">No items</div>'; return;}
    inventory.forEach(it=>{
        const div = document.createElement('div');
        div.style.display='flex'; div.style.justifyContent='space-between'; div.style.alignItems='center';
        div.innerHTML = `<div>${escapeHtml(it.name)} - ₱${it.price.toFixed(2)}</div><button>Remove</button>`;
        div.querySelector('button').addEventListener('click',()=>{
            inventory = inventory.filter(x=>x.id!==it.id);
            saveInv(); renderInventory(); renderRemoveList();
        });
        removeItemList.appendChild(div);
    });
}

// --- Menu / Burger Buttons ---
menuBtn.addEventListener('click',()=>{ historyPanel.style.display='flex'; cartPanel.style.display='none'; exportButtons.style.display='flex'; });
menuBtnMobile.addEventListener('click',()=>{ historyPanel.style.display='flex'; cartPanel.style.display='none'; burgerDropdown.style.display='none'; exportButtons.style.display='flex'; });
document.getElementById('goToCart').addEventListener('click',()=>{ cartPanel.style.display='flex'; historyPanel.style.display='none'; exportButtons.style.display='none'; });
document.getElementById('goToCartMobile').addEventListener('click',()=>{ cartPanel.style.display='flex'; historyPanel.style.display='none'; burgerDropdown.style.display='none'; exportButtons.style.display='none'; });
burgerBtn.addEventListener('click',()=>burgerDropdown.style.display = burgerDropdown.style.display==='flex'?'none':'flex');
document.addEventListener('click',e=>{if(!burgerDropdown.contains(e.target) && e.target!==burgerBtn) burgerDropdown.style.display='none';});
document.getElementById('openAddMobile').addEventListener('click',()=>{ addItemModal.style.display='flex'; burgerDropdown.style.display='none'; });
document.getElementById('openRemoveMobile').addEventListener('click',()=>{ renderRemoveList(); removeItemModal.style.display='flex'; burgerDropdown.style.display='none'; });
cartBtnMobile.addEventListener('click',()=>{ cartPanel.style.display='flex'; historyPanel.style.display='none'; burgerDropdown.style.display='none'; });

// --- Exports ---
document.getElementById('exportExcelBtn').addEventListener('click',exportExcel);
document.getElementById('exportPdfBtn').addEventListener('click',exportPDF);

// --- Event Listeners ---
searchInput.addEventListener('input',renderInventory);
categoryFilter.addEventListener('change',renderInventory);
document.getElementById('checkoutBtn').addEventListener('click',checkout);
document.getElementById('clearCart').addEventListener('click',clearCart);
cashInput.addEventListener('input',updateSales);

document.getElementById('logoutBtn').addEventListener('click', ()=>{ localStorage.removeItem('pos_user'); window.location.href='index.html'; });

// --- Idle Auto Logout ---
let idleTime=0;
const maxIdleMinutes=10;
setInterval(()=>{ idleTime++; if(idleTime>=maxIdleMinutes) logoutUser(); },60000);
['mousemove','keydown','click','scroll'].forEach(evt=>{document.addEventListener(evt,()=>idleTime=0);});
function logoutUser(){ localStorage.removeItem('pos_user'); window.location.href='index.html'; }

// --- Storage listener for realtime updates ---
window.addEventListener('storage', e=>{
    if(!e.key) return;
    if(e.key==='pos_inventory_v1'){ loadInv(); renderInventory(); renderRemoveList(); }
    if(e.key==='pos_history_v1'){ renderHistory(); renderCart(); }
    if(e.key==='pos_cart_v1'){ loadCart(); renderCart(); }
});

// --- Init ---
loadInv(); loadCart(); renderInventory(); renderCart(); renderHistory();
