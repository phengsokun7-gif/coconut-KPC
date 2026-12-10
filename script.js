// កំណត់គណនី និងលេខសម្ងាត់សម្រាប់ Admin
const ADMIN_CREDENTIALS = {
    username: 'Pnsk',
    password: '9393',
};


const STORE_NAME = 'ហាងដូងស្រស់ធម្មជាតិ';

// ទិន្នន័យផលិតផលដូងលំនាំដើម (Default Coconuts)
const DEFAULT_PRODUCTS = [
    {
        id: 'prod-1',
        name: 'ដូងខ្ទិះក្រអូប',
        price: 4500,
        desc: 'ទឹកផ្អែមឈ្ងុយ សាច់ទន់ល្មើយ',
        image: '',
        emoji: '🥥'
    },
    {
        id: 'prod-2',
        name: 'ដូងតឿ',
        price: 4000,
        desc: 'ផ្លែតូចល្មម ទឹកផ្អែមមុតឆ្ងាញ់',
        image: '',
        emoji: '🌴'
    },
    {
        id: 'prod-3',
        name: 'ដូងភ្លើង',
        price: 5500,
        desc: 'សំបកពណ៌ទឹកក្រូច ជំនួយសុខភាព',
        image: '',
        emoji: '🔥'
    },
    {
        id: 'prod-4',
        name: 'ដូងគូលែន',
        price: 5000,
        desc: 'ទឹកច្រើន ត្រជាក់បំពង់ក',
        image: '',
        emoji: '⛰️'
    }
];

// ទាញយកទិន្នន័យពី LocalStorage ដោយមានការការពារ Error
let products = [...DEFAULT_PRODUCTS];
try {
    const savedProducts = JSON.parse(localStorage.getItem('coconutProducts'));
    if (Array.isArray(savedProducts) && savedProducts.length > 0) {
        products = savedProducts;
    }
} catch (err) {
    products = [...DEFAULT_PRODUCTS];
}

let orders = [];
try {
    const savedOrders = JSON.parse(localStorage.getItem('coconutOrders'));
    if (Array.isArray(savedOrders)) {
        orders = savedOrders;
    }
} catch (err) {
    orders = [];
}

// កន្ត្រកទំនិញរបស់អតិថិជន (Cart)
let cart = [];
try {
    const savedCart = JSON.parse(localStorage.getItem('coconutCart'));
    if (Array.isArray(savedCart)) {
        cart = savedCart;
    }
} catch (err) {
    cart = [];
}

// ការកំណត់ Telegram Bot
let telegramConfig = { botToken: '', chatId: '' };
try {
    const savedTg = JSON.parse(localStorage.getItem('coconutTelegramConfig'));
    if (savedTg && typeof savedTg === 'object') {
        telegramConfig = {
            botToken: savedTg.botToken || '',
            chatId: savedTg.chatId || ''
        };
    }
} catch (err) {
    telegramConfig = { botToken: '', chatId: '' };
}

let isAdminLoggedIn = sessionStorage.getItem('isAdminLoggedIn') === 'true';
let uploadedPreviewImage = '';

// ធាតុផ្សំក្នុង HTML
const form = document.getElementById('coconut-order-form');
const qtyInput = document.getElementById('quantity');
const coconutGrid = document.getElementById('coconut-types');
const payCards = document.querySelectorAll('.pay-card');
const qrPreview = document.getElementById('qr-preview');

// ចាប់ផ្តើមដំណើរការ
renderCoconutProducts();
renderCartAndSummary();
renderHistory();
updateAdminNavState();
loadTelegramFormInputs();
updateMapPreviewFromInput();

// ==========================================
// បង្កើត Link និងរូបផែនទី Google Maps (Map Embed)
// ==========================================
function buildGoogleMapsUrl(locationText) {
    if (!locationText) return '';
    const urlMatch = locationText.match(/https?:\/\/[^\s]+/i);
    if (urlMatch) {
        return urlMatch[0];
    }
    const coordMatch = locationText.match(/(-?\d+\.\d+)\s*,\s*(-?\d+\.\d+)/);
    if (coordMatch) {
        return `https://www.google.com/maps?q=${coordMatch[1]},${coordMatch[2]}`;
    }
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(locationText)}`;
}

function buildGoogleMapsEmbedUrl(locationText) {
    if (!locationText) return '';
    const coordMatch = locationText.match(/(-?\d+\.\d+)\s*,\s*(-?\d+\.\d+)/);
    if (coordMatch) {
        return `https://www.google.com/maps?q=${coordMatch[1]},${coordMatch[2]}&z=16&output=embed`;
    }
    const qMatch = locationText.match(/[?&]q=([^&\s]+)/i);
    if (qMatch && qMatch[1]) {
        return `https://www.google.com/maps?q=${encodeURIComponent(decodeURIComponent(qMatch[1]))}&z=16&output=embed`;
    }
    const cleanText = locationText.replace(/https?:\/\/[^\s]+/gi, '').trim();
    if (!cleanText) return '';
    return `https://www.google.com/maps?q=${encodeURIComponent(cleanText)}&z=15&output=embed`;
}

function updateMapPreviewFromInput() {
    const locInput = document.getElementById('customerLocation');
    const boxEl = document.getElementById('map-preview-box');
    const frameEl = document.getElementById('map-preview-frame');
    const extLinkEl = document.getElementById('map-external-link');

    if (!locInput || !boxEl || !frameEl) return;

    const rawText = locInput.value.trim();
    const embedUrl = buildGoogleMapsEmbedUrl(rawText);
    const mapUrl = buildGoogleMapsUrl(rawText);

    if (embedUrl) {
        frameEl.src = embedUrl;
        if (extLinkEl && mapUrl) extLinkEl.href = mapUrl;
        boxEl.classList.remove('hidden');
    } else {
        frameEl.src = '';
        boxEl.classList.add('hidden');
    }
}

// ==========================================
// យកទីតាំងបច្ចុប្បន្នរបស់អតិថិជន (GPS)
// ==========================================
function getCurrentLocation() {
    const locInput = document.getElementById('customerLocation');
    const statusEl = document.getElementById('gps-status');

    if (!navigator.geolocation) {
        alert('Browser របស់អ្នកមិនគាំទ្រការយកទីតាំង GPS ទេ។ សូមវាយទីតាំងដោយផ្ទាល់។');
        return;
    }

    if (statusEl) statusEl.textContent = '⏳ កំពុងស្វែងរកទីតាំងបច្ចុប្បន្ន...';

    navigator.geolocation.getCurrentPosition(
        function(position) {
            const lat = position.coords.latitude.toFixed(6);
            const lng = position.coords.longitude.toFixed(6);
            const mapLink = `https://www.google.com/maps?q=${lat},${lng}`;
            locInput.value = `ទីតាំង GPS (${lat}, ${lng}) — ${mapLink}`;
            updateMapPreviewFromInput();
            if (statusEl) {
                statusEl.innerHTML = `<span style="color:#2e7d32; font-weight:bold;">✅ បានយកទីតាំងបច្ចុប្បន្នរួចរាល់!</span>`;
            }
        },
        function() {
            if (statusEl) {
                statusEl.innerHTML = `<span style="color:#c62828;">⚠️ មិនអាចទាញទីតាំងបានទេ។ សូមវាយទីតាំង ឬដាក់ Link Google Maps ដោយផ្ទាល់។</span>`;
            }
        }
    );
}

// ==========================================
// ផ្នែក Telegram Bot ផ្ញើវិក្កយបត្រ
// ==========================================
function loadTelegramFormInputs() {
    const tokenEl = document.getElementById('tgBotToken');
    const chatEl = document.getElementById('tgChatId');
    if (tokenEl) tokenEl.value = telegramConfig.botToken || '';
    if (chatEl) chatEl.value = telegramConfig.chatId || '';
}

document.getElementById('telegram-config-form').addEventListener('submit', function(e) {
    e.preventDefault();
    const botToken = document.getElementById('tgBotToken').value.trim();
    const chatId = document.getElementById('tgChatId').value.trim();
    const statusEl = document.getElementById('tg-status-msg');

    telegramConfig = { botToken, chatId };
    localStorage.setItem('coconutTelegramConfig', JSON.stringify(telegramConfig));

    if (statusEl) {
        statusEl.innerHTML = `<span style="color:#2e7d32;">✅ បានរក្សាទុក Telegram Bot រួចរាល់!</span>`;
    }
});

function formatOrderInvoiceMessage(order) {
    const mapUrl = buildGoogleMapsUrl(order.location);
    const itemsListText = Array.isArray(order.items) && order.items.length > 0
        ? order.items.map(it => `  • ${it.name}: ${it.qty} ផ្លែ (${(it.price * it.qty).toLocaleString()} ៛)`).join('\n')
        : `  • ${order.itemsSummaryText || ''}`;

    return [
        `🧾 *វិក្កយបត្របញ្ជាទិញថ្មី — ${order.storeName || STORE_NAME}*`,
        `━━━━━━━━━━━━━━━━━━━━`,
        `🆔 លេខកូដ៖ *${order.id}*`,
        `🕒 កាលបរិច្ឆេទ៖ ${order.date}`,
        `🏪 កន្លែងទិញ៖ ${order.storeName || STORE_NAME}`,
        `📞 លេខទូរស័ព្ទ៖ \`${order.phone}\``,
        `📍 ទីតាំង៖ ${order.location}`,
        mapUrl ? `🗺️ ផែនទី Google Maps៖ [បើកមើលទីតាំង](${mapUrl})` : '',
        `🔪 របៀបចិត៖ ${order.peelStyle}`,
        `🥥 *មុខទំនិញក្នុងកន្ត្រក (${order.quantity} ផ្លែ)*៖`,
        itemsListText,
        `💳 ការទូទាត់៖ ${order.paymentMethod}`,
        `💰 *សរុបត្រូវបង់៖ ${order.totalPrice}*`,
        `📌 ស្ថានភាព៖ ${order.status}`
    ].filter(Boolean).join('\n');
}

async function sendInvoiceToTelegram(order) {
    if (!telegramConfig.botToken || !telegramConfig.chatId) {
        return { ok: false, reason: 'no_config' };
    }

    const endpoint = `https://api.telegram.org/bot${encodeURIComponent(telegramConfig.botToken)}/sendMessage`;
    const text = formatOrderInvoiceMessage(order);

    try {
        const res = await fetch(endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                chat_id: telegramConfig.chatId,
                text: text,
                parse_mode: 'Markdown',
                disable_web_page_preview: false
            })
        });
        const data = await res.json();
        if (data && data.ok) {
            return { ok: true };
        }
        return { ok: false, reason: (data && data.description) || 'telegram_error' };
    } catch (err) {
        return { ok: false, reason: 'network_error' };
    }
}

async function sendTestTelegramMessage() {
    const botToken = document.getElementById('tgBotToken').value.trim();
    const chatId = document.getElementById('tgChatId').value.trim();
    const statusEl = document.getElementById('tg-status-msg');

    if (!botToken || !chatId) {
        alert('⚠️ សូមបំពេញ Bot Token និង Chat ID ជាមុនសិន។');
        return;
    }

    telegramConfig = { botToken, chatId };
    localStorage.setItem('coconutTelegramConfig', JSON.stringify(telegramConfig));

    if (statusEl) statusEl.innerHTML = `<span style="color:#0277bd;">⏳ កំពុងផ្ញើសារតេស្ត...</span>`;

    const endpoint = `https://api.telegram.org/bot${encodeURIComponent(botToken)}/sendMessage`;
    try {
        const res = await fetch(endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                chat_id: chatId,
                text: `✅ *តេស្តជោគជ័យ!* Telegram Bot របស់ *${STORE_NAME}* បានភ្ជាប់រួចរាល់សម្រាប់ទទួលវិក្កយបត្របញ្ជាទិញ។`,
                parse_mode: 'Markdown'
            })
        });
        const data = await res.json();
        if (data && data.ok) {
            if (statusEl) statusEl.innerHTML = `<span style="color:#2e7d32;">✅ បានផ្ញើសារតេស្តចូល Telegram ជោគជ័យ!</span>`;
        } else {
            if (statusEl) statusEl.innerHTML = `<span style="color:#c62828;">❌ ផ្ញើមិនបាន៖ ${data.description || 'ពិនិត្យ Token/Chat ID'}</span>`;
        }
    } catch (err) {
        if (statusEl) statusEl.innerHTML = `<span style="color:#c62828;">❌ បរាជ័យក្នុងការតភ្ជាប់ទៅ Telegram API។</span>`;
    }
}

async function resendOrderToTelegram(index) {
    const order = orders[index];
    if (!order) return;

    if (!telegramConfig.botToken || !telegramConfig.chatId) {
        alert('⚠️ សូមកំណត់ Telegram Bot Token និង Chat ID នៅផ្នែកខាងលើជាមុនសិន។');
        return;
    }

    const result = await sendInvoiceToTelegram(order);
    if (result.ok) {
        alert('✅ បានផ្ញើវិក្កយបត្រ #' + order.id + ' ចូល Telegram Bot រួចរាល់!');
    } else {
        alert('⚠️ ផ្ញើទៅ Telegram មិនបានទេ (' + result.reason + ')។');
    }
}

// ==========================================
// ផ្នែកកន្ត្រក (Shopping Cart)
// ==========================================
function saveCart() {
    localStorage.setItem('coconutCart', JSON.stringify(cart));
}

function addSelectedCoconutToCart() {
    const selectedCoconut = document.querySelector('input[name="coconutType"]:checked');
    if (!selectedCoconut) {
        alert('សូមជ្រើសរើសប្រភេទដូងជាមុនសិន!');
        return;
    }

    const name = selectedCoconut.value;
    const price = parseInt(selectedCoconut.dataset.price, 10) || 0;
    const qtyToAdd = parseInt(qtyInput.value, 10) || 1;

    const existingIndex = cart.findIndex(item => item.name === name);
    if (existingIndex > -1) {
        cart[existingIndex].qty += qtyToAdd;
        cart[existingIndex].price = price;
    } else {
        cart.push({
            name: name,
            price: price,
            qty: qtyToAdd
        });
    }

    saveCart();
    renderCartAndSummary();
    qtyInput.value = 1;
}

function changeCartItemQty(index, delta) {
    if (!cart[index]) return;
    const updatedQty = cart[index].qty + delta;
    if (updatedQty <= 0) {
        cart.splice(index, 1);
    } else {
        cart[index].qty = updatedQty;
    }
    saveCart();
    renderCartAndSummary();
}

function removeCartItem(index) {
    cart.splice(index, 1);
    saveCart();
    renderCartAndSummary();
}

function clearCart() {
    if (cart.length === 0) return;
    cart = [];
    saveCart();
    renderCartAndSummary();
}

function renderCartAndSummary() {
    const cartListEl = document.getElementById('cart-items-list');
    const cartBadgeEl = document.getElementById('cart-items-badge');
    const navCartCountEl = document.getElementById('nav-cart-count');
    const selectedPeel = document.querySelector('input[name="peelStyle"]:checked');

    const totalQty = cart.reduce((sum, item) => sum + item.qty, 0);
    const subtotal = cart.reduce((sum, item) => sum + (item.price * item.qty), 0);
    const deliveryFee = totalQty === 0 ? 0 : (totalQty >= 5 ? 0 : 3000);
    const grandTotal = subtotal + deliveryFee;

    if (cartBadgeEl) cartBadgeEl.textContent = totalQty;
    if (navCartCountEl) navCartCountEl.textContent = totalQty;

    if (cartListEl) {
        if (cart.length === 0) {
            cartListEl.innerHTML = '<p class="cart-empty-msg">កន្ត្រកនៅទទេ។ សូមជ្រើសរើសប្រភេទដូងខាងឆ្វេង រួចចុច <strong>«ដាក់ចូលកន្ត្រក»</strong> (អាចរើសបានច្រើនមុខក្នុងពេលតែមួយ)។</p>';
        } else {
            cartListEl.innerHTML = cart.map((item, idx) => `
                <div class="cart-item">
                    <div class="cart-item-info">
                        <div class="cart-item-name">🥥 ${item.name}</div>
                        <div class="cart-item-sub">${item.price.toLocaleString()} ៛ × ${item.qty} = <strong>${(item.price * item.qty).toLocaleString()} ៛</strong></div>
                    </div>
                    <div class="cart-item-actions">
                        <button type="button" class="cart-qty-btn" onclick="changeCartItemQty(${idx}, -1)">-</button>
                        <span class="cart-qty-val">${item.qty}</span>
                        <button type="button" class="cart-qty-btn" onclick="changeCartItemQty(${idx}, 1)">+</button>
                        <button type="button" class="cart-remove-btn" onclick="removeCartItem(${idx})">✕</button>
                    </div>
                </div>
            `).join('');
        }
    }

    document.getElementById('sum-store').textContent = STORE_NAME;
    document.getElementById('sum-peel').textContent = selectedPeel ? selectedPeel.value.split(' (')[0] : '-';
    document.getElementById('sum-qty').textContent = totalQty + ' ផ្លែ';

    if (totalQty === 0) {
        document.getElementById('sum-delivery').innerHTML = '0 ៛ <small>(ឥតគិតថ្លៃបើសរុបចាប់ពី 5 ផ្លែ)</small>';
    } else if (deliveryFee === 0) {
        document.getElementById('sum-delivery').innerHTML = '<span style="color:#2e7d32;font-weight:bold;">ឥតគិតថ្លៃ (0 ៛)</span>';
    } else {
        document.getElementById('sum-delivery').innerHTML = '3,000 ៛ <small>(ឥតគិតថ្លៃបើសរុបចាប់ពី 5 ផ្លែ)</small>';
    }

    document.getElementById('sum-total').textContent = grandTotal.toLocaleString() + ' ៛';
}

// បង្ហាញបញ្ជីប្រភេទដូងសម្រាប់អតិថិជនជ្រើសរើស
function renderCoconutProducts() {
    if (!coconutGrid) return;

    if (products.length === 0) {
        coconutGrid.innerHTML = '<p style="color:#607d8b;">មិនទាន់មានផលិតផលដូងទេ។ សូម Admin បន្ថែមផលិតផល។</p>';
        return;
    }

    coconutGrid.innerHTML = products.map((prod, idx) => {
        const isFirst = idx === 0;
        const visualHtml = prod.image
            ? `<img src="${prod.image}" alt="${prod.name}">`
            : `<span class="emoji-fallback">${prod.emoji || '🥥'}</span>`;

        return `
            <label class="coconut-card ${isFirst ? 'selected' : ''}">
                <input type="radio" name="coconutType" value="${prod.name}" data-price="${prod.price}" ${isFirst ? 'checked' : ''}>
                <div class="coconut-img-wrap">${visualHtml}</div>
                <h3>${prod.name}</h3>
                <p class="desc">${prod.desc}</p>
                <span class="price">${Number(prod.price).toLocaleString()} ៛ / ផ្លែ</span>
            </label>
        `;
    }).join('');

    document.querySelectorAll('.coconut-card').forEach(card => {
        card.addEventListener('click', () => {
            document.querySelectorAll('.coconut-card').forEach(c => c.classList.remove('selected'));
            card.classList.add('selected');
            const radio = card.querySelector('input');
            if (radio) radio.checked = true;
        });
    });
}

// ប្តូរផ្ទាំង (Tab)
function switchTab(tabId, btnElement) {
    document.querySelectorAll('.tab-content').forEach(tab => tab.classList.remove('active'));
    document.querySelectorAll('.nav-btn').forEach(btn => btn.classList.remove('active'));

    const targetTab = document.getElementById(tabId);
    if (targetTab) targetTab.classList.add('active');

    if (btnElement) {
        btnElement.classList.add('active');
    }

    if (tabId === 'admin-section') {
        renderAdminDashboard();
    }
}

// ==========================================
// ផ្នែកគ្រប់គ្រងការ Login របស់ Admin
// ==========================================
function handleAdminNavClick() {
    if (isAdminLoggedIn) {
        switchTab('admin-section', document.getElementById('btn-tab-admin'));
    } else {
        document.getElementById('login-error').classList.add('hidden');
        document.getElementById('adminPass').value = '';
        document.getElementById('admin-login-modal').classList.remove('hidden');
    }
}

function closeLoginModal() {
    document.getElementById('admin-login-modal').classList.add('hidden');
}

document.getElementById('admin-login-form').addEventListener('submit', function(e) {
    e.preventDefault();
    const user = document.getElementById('adminUser').value.trim();
    const pass = document.getElementById('adminPass').value.trim();

    if (user === ADMIN_CREDENTIALS.username && pass === ADMIN_CREDENTIALS.password) {
        isAdminLoggedIn = true;
        sessionStorage.setItem('isAdminLoggedIn', 'true');
        closeLoginModal();
        updateAdminNavState();
        switchTab('admin-section', document.getElementById('btn-tab-admin'));
    } else {
        document.getElementById('login-error').classList.remove('hidden');
    }
});

function logoutAdmin() {
    isAdminLoggedIn = false;
    sessionStorage.removeItem('isAdminLoggedIn');
    updateAdminNavState();
    switchTab('order-section', document.getElementById('btn-tab-order'));
}

function updateAdminNavState() {
    const adminBtn = document.getElementById('btn-tab-admin');
    if (!adminBtn) return;
    if (isAdminLoggedIn) {
        adminBtn.textContent = '🛡️ ផ្ទាំងគ្រប់គ្រង (Admin)';
        adminBtn.classList.add('logged-in');
    } else {
        adminBtn.textContent = '🔒 អ្នកគ្រប់គ្រង';
        adminBtn.classList.remove('logged-in');
    }
}

// ==========================================
// ផ្នែកបន្ថែមផលិតផល និងរូបភាពដោយ Admin
// ==========================================
function handleImageFileSelect(event) {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function(e) {
        uploadedPreviewImage = e.target.result;
        document.getElementById('prodImageUrl').value = '';
        updateImagePreview(uploadedPreviewImage);
    };
    reader.readAsDataURL(file);
}

function handleImageUrlInput(event) {
    const url = event.target.value.trim();
    if (url) {
        document.getElementById('prodImageFile').value = '';
        uploadedPreviewImage = url;
        updateImagePreview(url);
    } else {
        uploadedPreviewImage = '';
        updateImagePreview('');
    }
}

function updateImagePreview(imgSrc) {
    const container = document.getElementById('image-preview-container');
    if (!container) return;
    if (imgSrc) {
        container.innerHTML = `<img src="${imgSrc}" alt="Preview">`;
    } else {
        container.innerHTML = `<span class="preview-emoji">🥥</span>`;
    }
}

document.getElementById('add-product-form').addEventListener('submit', function(e) {
    e.preventDefault();

    try {
        const name = document.getElementById('prodName').value.trim();
        const price = parseInt(document.getElementById('prodPrice').value, 10);
        const desc = document.getElementById('prodDesc').value.trim();

        if (!name || isNaN(price) || price <= 0) {
            alert('⚠️ សូមបំពេញឈ្មោះ និងតម្លៃដូងឱ្យបានត្រឹមត្រូវ។');
            return;
        }

        const newProd = {
            id: 'prod-' + Date.now(),
            name: name,
            price: price,
            desc: desc || 'ដូងស្រស់ធម្មជាតិ',
            image: uploadedPreviewImage || '',
            emoji: '🥥'
        };

        products.push(newProd);
        localStorage.setItem('coconutProducts', JSON.stringify(products));

        this.reset();
        uploadedPreviewImage = '';
        updateImagePreview('');

        renderCoconutProducts();
        renderAdminProducts();

        alert('✅ បានបន្ថែមផលិតផល «' + name + '» រួចរាល់!');
    } catch (err) {
        products.pop();
        alert('⚠️ រក្សាទុកមិនបានទេ (ជាទូទៅមកពីរូបភាពធំពេកសម្រាប់ LocalStorage)។ សូមសាកល្បងរូបភាពតូចជាងមុន ឬដាក់ Link រូបភាពជំនួស។');
    }
});

function renderAdminProducts() {
    const listEl = document.getElementById('admin-product-list');
    const countEl = document.getElementById('admin-prod-count');
    if (!listEl) return;

    if (countEl) countEl.textContent = products.length;

    if (products.length === 0) {
        listEl.innerHTML = '<p style="color:#607d8b;">មិនទាន់មានផលិតផលទេ។</p>';
        return;
    }

    listEl.innerHTML = products.map((prod, idx) => {
        const thumb = prod.image
            ? `<img src="${prod.image}" alt="${prod.name}">`
            : `<span style="font-size:2rem;">${prod.emoji || '🥥'}</span>`;

        return `
            <div class="admin-prod-card">
                <div>
                    <div class="admin-prod-thumb">${thumb}</div>
                    <div class="admin-prod-title">${prod.name}</div>
                    <div style="font-size:0.8rem; color:#607d8b;">${prod.desc}</div>
                    <div class="admin-prod-price">${Number(prod.price).toLocaleString()} ៛ / ផ្លែ</div>
                </div>
                <button type="button" class="btn-remove-prod" onclick="deleteProduct(${idx})">🗑️ លុបផលិតផល</button>
            </div>
        `;
    }).join('');
}

function deleteProduct(index) {
    const targetName = products[index].name;
    if (!confirm('តើអ្នកពិតជាចង់លុប «' + targetName + '» ចេញពីបញ្ជីលក់មែនទេ?')) return;

    products.splice(index, 1);
    localStorage.setItem('coconutProducts', JSON.stringify(products));
    renderCoconutProducts();
    renderAdminProducts();
}

function resetDefaultProducts() {
    if (!confirm('តើអ្នកចង់ត្រឡប់ទៅរកបញ្ជីផលិតផលដូងលំនាំដើមវិញមែនទេ?')) return;

    products = [...DEFAULT_PRODUCTS];
    localStorage.setItem('coconutProducts', JSON.stringify(products));
    renderCoconutProducts();
    renderAdminProducts();
}

// ==========================================
// ផ្នែកបញ្ជាទិញរបស់អតិថិជន
// ==========================================
document.querySelectorAll('input[name="peelStyle"]').forEach(radio => {
    radio.addEventListener('change', renderCartAndSummary);
});

function changeQty(amount) {
    let current = parseInt(qtyInput.value, 10) || 1;
    let updated = current + amount;
    if (updated >= 1 && updated <= 100) {
        qtyInput.value = updated;
    }
}

payCards.forEach(card => {
    card.addEventListener('click', () => {
        payCards.forEach(c => c.classList.remove('selected'));
        card.classList.add('selected');
        const radio = card.querySelector('input');
        if (radio) {
            radio.checked = true;
            if (radio.value === 'ABA KHQR' || radio.value === 'Wing Bank') {
                qrPreview.classList.remove('hidden');
            } else {
                qrPreview.classList.add('hidden');
            }
        }
    });
});

form.addEventListener('submit', async function(e) {
    e.preventDefault();

    if (cart.length === 0) {
        alert('⚠️ កន្ត្រករបស់អ្នកនៅទទេ! សូមជ្រើសរើសប្រភេទដូង ហើយចុច «ដាក់ចូលកន្ត្រក» ជាមុនសិន។');
        return;
    }

    const selectedPeel = document.querySelector('input[name="peelStyle"]:checked');
    const selectedPayment = document.querySelector('input[name="paymentMethod"]:checked');

    const totalQty = cart.reduce((sum, item) => sum + item.qty, 0);
    const subtotal = cart.reduce((sum, item) => sum + (item.price * item.qty), 0);
    const deliveryFee = totalQty >= 5 ? 0 : 3000;
    const totalAmount = subtotal + deliveryFee;

    const itemsSummaryText = cart.map(item => `${item.name} (${item.qty} ផ្លែ)`).join(' + ');

    const orderId = 'DG-' + Math.floor(100000 + Math.random() * 900000);
    const now = new Date();
    const dateStr = now.toLocaleDateString('km-KH') + ' ម៉ោង ' + now.toLocaleTimeString('km-KH', { hour: '2-digit', minute: '2-digit' });

    const newOrder = {
        id: orderId,
        date: dateStr,
        storeName: STORE_NAME,
        items: [...cart],
        itemsSummaryText: itemsSummaryText,
        quantity: totalQty,
        peelStyle: selectedPeel ? selectedPeel.value : '',
        phone: document.getElementById('phone').value.trim(),
        location: document.getElementById('customerLocation').value.trim(),
        paymentMethod: selectedPayment ? selectedPayment.value : 'COD',
        totalNumeric: totalAmount,
        totalPrice: totalAmount.toLocaleString() + ' ៛',
        status: 'កំពុងរៀបចំ'
    };

    orders.unshift(newOrder);
    localStorage.setItem('coconutOrders', JSON.stringify(orders));

    cart = [];
    saveCart();

    // ផ្ញើវិក្កយបត្រចូល Telegram Bot ដោយស្វ័យប្រវត្តិ (ប្រសិនបើបានកំណត់)
    await sendInvoiceToTelegram(newOrder);

    document.getElementById('modal-order-id').textContent = orderId;
    document.getElementById('success-modal').classList.remove('hidden');

    renderHistory();
    renderCartAndSummary();
    form.reset();
    updateMapPreviewFromInput();
    const gpsStatus = document.getElementById('gps-status');
    if (gpsStatus) {
        gpsStatus.textContent = 'អ្នកអាចវាយឈ្មោះទីតាំង ចម្លង Link ផែនទីដាក់ចូល ឬចុច «យកទីតាំងបច្ចុប្បន្ន»។';
    }
    qtyInput.value = 1;
    renderCoconutProducts();
    payCards.forEach(c => c.classList.remove('selected'));
    if (payCards[0]) {
        payCards[0].classList.add('selected');
        const firstRadio = payCards[0].querySelector('input');
        if (firstRadio) firstRadio.checked = true;
    }
    qrPreview.classList.add('hidden');
});

function closeModalAndViewHistory() {
    document.getElementById('success-modal').classList.add('hidden');
    switchTab('history-section', document.getElementById('btn-tab-history'));
}

// ==========================================
// ផ្នែកបង្ហាញប្រវត្តិ (អតិថិជន)
// ==========================================
function renderHistory() {
    const listContainer = document.getElementById('order-history-list');
    const countEl = document.getElementById('order-count');
    if (countEl) countEl.textContent = orders.length;

    if (!listContainer) return;

    if (orders.length === 0) {
        listContainer.innerHTML = '<p style="text-align:center; color:#607d8b; padding:30px;">មិនទាន់មានប្រវត្តិការបញ្ជាទិញនៅឡើយទេ។</p>';
        return;
    }

    listContainer.innerHTML = orders.map((order, index) => {
        const isCompleted = order.status === 'បានទទួលរួចរាល់';
        const isCancelled = order.status === 'បានបោះបង់';
        let badgeClass = 'delivering';
        if (isCompleted) badgeClass = 'completed';
        if (isCancelled) badgeClass = 'cancelled';

        const productLine = order.itemsSummaryText
            ? `${order.itemsSummaryText} — <strong>សរុប ${order.quantity} ផ្លែ</strong>`
            : `${order.coconutType || ''} × ${order.quantity} ផ្លែ`;

        const locText = order.location || [order.houseAddress, order.khan].filter(Boolean).join(', ');
        const storeText = order.storeName || STORE_NAME;

        return `
            <div class="history-item">
                <div class="history-top">
                    <div>
                        <strong>លេខកូដ៖ ${order.id}</strong>
                        <span style="color:#607d8b; font-size:0.85rem; margin-left:8px;">(${order.date})</span>
                    </div>
                    <span class="badge ${badgeClass}">${order.status}</span>
                </div>
                <div class="history-details">
                    <p>🏪 <strong>កន្លែងទិញ៖</strong> ${storeText}</p>
                    <p>🥥 <strong>ផលិតផល៖</strong> ${productLine} (${order.peelStyle})</p>
                    <p>📞 <strong>លេខទូរស័ព្ទ៖</strong> ${order.phone}</p>
                    <p>📍 <strong>ទីតាំង៖</strong> ${locText}</p>
                    <p>💳 <strong>ការទូទាត់៖</strong> ${order.paymentMethod} | <strong>តម្លៃសរុប៖</strong> <span style="color:#2e7d32; font-weight:bold;">${order.totalPrice}</span></p>
                    ${(!isCompleted && !isCancelled) ? `<button class="btn-receive" onclick="markAsReceived(${index})">✔️ បញ្ជាក់ថាបានទទួលដូងរួច</button>` : ''}
                </div>
            </div>
        `;
    }).join('');
}

function markAsReceived(index) {
    orders[index].status = 'បានទទួលរួចរាល់';
    localStorage.setItem('coconutOrders', JSON.stringify(orders));
    renderHistory();
}

// ==========================================
// ផ្នែកផ្ទាំងគ្រប់គ្រងសម្រាប់ Admin
// ==========================================
function renderAdminDashboard() {
    renderAdminProducts();
    loadTelegramFormInputs();

    const adminList = document.getElementById('admin-order-list');
    const totalCount = orders.length;
    const completedCount = orders.filter(o => o.status === 'បានទទួលរួចរាល់').length;
    const pendingCount = orders.filter(o => o.status !== 'បានទទួលរួចរាល់' && o.status !== 'បានបោះបង់').length;
    const totalRevenue = orders
        .filter(o => o.status !== 'បានបោះបង់')
        .reduce((sum, o) => sum + (o.totalNumeric || 0), 0);

    document.getElementById('admin-total-orders').textContent = totalCount;
    document.getElementById('admin-pending-orders').textContent = pendingCount;
    document.getElementById('admin-completed-orders').textContent = completedCount;
    document.getElementById('admin-total-revenue').textContent = totalRevenue.toLocaleString() + ' ៛';

    if (!adminList) return;

    if (orders.length === 0) {
        adminList.innerHTML = '<p style="text-align:center; color:#607d8b; padding:30px;">មិនទាន់មានការបញ្ជាទិញពីអតិថិជននៅឡើយទេ។</p>';
        return;
    }

    adminList.innerHTML = orders.map((order, index) => {
        const productLine = order.itemsSummaryText
            ? `${order.itemsSummaryText} — <strong>សរុប ${order.quantity} ផ្លែ</strong>`
            : `${order.coconutType || ''} × <strong>${order.quantity} ផ្លែ</strong>`;

        const locText = order.location || [order.houseAddress, order.khan].filter(Boolean).join(', ');
        const storeText = order.storeName || STORE_NAME;
        const mapUrl = buildGoogleMapsUrl(locText);
        const embedUrl = buildGoogleMapsEmbedUrl(locText);

        return `
            <div class="history-item">
                <div class="history-top">
                    <div>
                        <strong style="color:#1b5e20; font-size:1.05rem;">#${order.id}</strong>
                        <span style="color:#607d8b; font-size:0.85rem; margin-left:8px;">${order.date}</span>
                    </div>
                    <strong>តម្លៃ៖ <span style="color:#2e7d32;">${order.totalPrice}</span> (${order.paymentMethod})</strong>
                </div>
                <div class="history-details">
                    <p>🏪 <strong>កន្លែងទិញ៖</strong> ${storeText}</p>
                    <p>📞 <strong>លេខទូរស័ព្ទ៖</strong> <a href="tel:${order.phone}" style="color:#1565c0; font-weight:bold;">${order.phone}</a></p>
                    <p>📍 <strong>ទីតាំងអតិថិជន៖</strong> <span style="background:#fff9c4; padding:2px 6px; border-radius:4px;">${locText}</span> ${mapUrl ? `<a href="${mapUrl}" target="_blank" rel="noopener noreferrer" class="btn-map-link">🗺️ បើក Google Maps</a>` : ''}</p>
                    <p>🥥 <strong>ការកុម្ម៉ង់៖</strong> ${productLine} | ${order.peelStyle}</p>
                    ${embedUrl ? `
                        <div class="map-preview-box">
                            <div class="map-preview-header">
                                <span>🗺️ ផែនទីទីតាំងដឹកជញ្ជូន</span>
                                ${mapUrl ? `<a href="${mapUrl}" target="_blank" rel="noopener noreferrer" class="btn-map-link">បើកផែនទី</a>` : ''}
                            </div>
                            <iframe class="map-preview-iframe" style="height:180px;" src="${embedUrl}" loading="lazy" referrerpolicy="no-referrer-when-downgrade"></iframe>
                        </div>
                    ` : ''}
                </div>
                <div class="admin-controls">
                    <div>
                        <label style="font-size:0.88rem; margin-right:6px;">ស្ថានភាពដឹកជញ្ជូន៖</label>
                        <select class="status-select" onchange="updateOrderStatus(${index}, this.value)">
                            <option value="កំពុងរៀបចំ" ${order.status === 'កំពុងរៀបចំ' ? 'selected' : ''}>⏳ កំពុងរៀបចំ</option>
                            <option value="កំពុងដឹកជញ្ជូន" ${order.status === 'កំពុងដឹកជញ្ជូន' ? 'selected' : ''}>🛵 កំពុងដឹកជញ្ជូន</option>
                            <option value="បានទទួលរួចរាល់" ${order.status === 'បានទទួលរួចរាល់' ? 'selected' : ''}>✅ បានទទួលរួចរាល់</option>
                            <option value="បានបោះបង់" ${order.status === 'បានបោះបង់' ? 'selected' : ''}>❌ បានបោះបង់</option>
                        </select>
                    </div>
                    <div class="admin-action-btns">
                        <button type="button" class="btn-send-tg-row" onclick="resendOrderToTelegram(${index})">📲 ផ្ញើទៅ Telegram</button>
                        <button class="btn-delete-single" onclick="deleteSingleOrder(${index})">🗑️ លុប</button>
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

function updateOrderStatus(index, newStatus) {
    orders[index].status = newStatus;
    localStorage.setItem('coconutOrders', JSON.stringify(orders));
    renderAdminDashboard();
    renderHistory();
}

function deleteSingleOrder(index) {
    if (confirm('តើអ្នកពិតជាចង់លុបការកុម្ម៉ង់លេខ ' + orders[index].id + ' មែនទេ?')) {
        orders.splice(index, 1);
        localStorage.setItem('coconutOrders', JSON.stringify(orders));
        renderAdminDashboard();
        renderHistory();
    }
}

function clearAllOrdersAdmin() {
    if (orders.length === 0) return;
    if (confirm('តើអ្នកពិតជាចង់លុបទិន្នន័យការបញ្ជាទិញទាំងអស់មែនទេ?')) {
        orders = [];
        localStorage.removeItem('coconutOrders');
        renderAdminDashboard();
        renderHistory();
    }
}
function openAdminPanelSecretly() {
    if (typeof switchTab === "function") {
        switchTab("admin");
    } else if (typeof showAdminTab === "function") {
        showAdminTab();
    }

    const adminSection =
        document.getElementById("admin-section") ||
        document.getElementById("admin-panel") ||
        document.querySelector(".admin-section, .admin-panel");
    const loginModal =
        document.getElementById("admin-login-modal") ||
        document.getElementById("login-modal") ||
        document.querySelector(".admin-login, .login-modal");

    if (adminSection) {
        adminSection.classList.remove("hidden");
        adminSection.style.display = "block";
    }
    if (loginModal) {
        loginModal.classList.remove("hidden");
        loginModal.style.display = "flex";
    }
}

function checkHashForAdmin() {
    if (window.location.hash.toLowerCase() === "#admin") {
        openAdminPanelSecretly();
    }
}

document.addEventListener("DOMContentLoaded", () => {
    checkHashForAdmin();
});

window.addEventListener("hashchange", checkHashForAdmin);

document.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === "l") {
        e.preventDefault();
        openAdminPanelSecretly();
    }
});