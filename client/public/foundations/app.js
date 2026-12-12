// Phase 1 Foundation Script – ES6+ JavaScript Fundamentals in VendorSphere
// Demonstrates: const/let, arrays, objects, loops, DOM manipulation, events,
// form validation, map/filter/find/forEach, spread/rest, integer-paise math,
// non-sensitive localStorage UI preferences, and async/await fetch().

const PREFS_STORAGE_KEY = "vendorsphere_phase1_ui_prefs";
const COMMISSION_RATE_BPS = 500; // 5% = 500 basis points

// Sample foundation catalog (all prices in integer paise: ₹1 = 100 paise)
const SAMPLE_PRODUCTS = [
  {
    id: "prod-1",
    name: "ProBook 14 Laptop",
    category: "Computers",
    vendor: "Vendor A – Apex Tech",
    pricePaise: 5000000, // ₹50,000
    stock: 8,
    image: "/images/products/probook-14-laptop.jpg",
  },
  {
    id: "prod-2",
    name: "Precision Wireless Mouse",
    category: "Accessories",
    vendor: "Vendor A – Apex Tech",
    pricePaise: 100000, // ₹1,000
    stock: 25,
    image: "/images/products/wireless-mouse.jpg",
  },
  {
    id: "prod-3",
    name: "Tactile Mechanical Keyboard",
    category: "Accessories",
    vendor: "Vendor B – Sonic Gear",
    pricePaise: 200000, // ₹2,000
    stock: 15,
    image: "/images/products/mechanical-keyboard.jpg",
  },
  {
    id: "prod-4",
    name: "Studio ANC Headphones",
    category: "Audio",
    vendor: "Vendor B – Sonic Gear",
    pricePaise: 300000, // ₹3,000
    stock: 12,
    image: "/images/products/anc-headphones.jpg",
  },
];

// Mutable application UI state (never stores auth tokens here)
let cartItems = [];
let uiPrefs = loadUiPreferences();

// DOM Element References
const productGridEl = document.querySelector("#product-grid");
const catalogCountEl = document.querySelector("#catalog-count");
const searchInputEl = document.querySelector("#search-input");
const categorySelectEl = document.querySelector("#category-select");
const vendorSelectEl = document.querySelector("#vendor-select");
const clearFiltersBtn = document.querySelector("#clear-filters-btn");
const viewGridBtn = document.querySelector("#view-grid-btn");
const viewListBtn = document.querySelector("#view-list-btn");
const cartListEl = document.querySelector("#cart-items-list");
const summaryCountEl = document.querySelector("#summary-count");
const summarySubtotalEl = document.querySelector("#summary-subtotal");
const summaryCommissionEl = document.querySelector("#summary-commission");
const summaryEarningsEl = document.querySelector("#summary-earnings");
const splitPreviewEl = document.querySelector("#vendor-split-preview");
const clearCartBtn = document.querySelector("#clear-cart-btn");
const inquiryFormEl = document.querySelector("#vendor-inquiry-form");
const inquiryFeedbackEl = document.querySelector("#inquiry-feedback");
const checkHealthBtn = document.querySelector("#check-health-btn");
const healthOutputEl = document.querySelector("#health-output");

function formatINR(paise) {
  const rupees = paise / 100;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(rupees);
}

// Demonstrates JSON.parse / localStorage for non-sensitive UI preferences ONLY
function loadUiPreferences() {
  const defaults = { viewMode: "grid", lastSearch: "" };
  try {
    const raw = localStorage.getItem(PREFS_STORAGE_KEY);
    if (!raw) return defaults;
    return { ...defaults, ...JSON.parse(raw) };
  } catch {
    return defaults;
  }
}

function saveUiPreferences(nextPartialPrefs) {
  uiPrefs = { ...uiPrefs, ...nextPartialPrefs };
  localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(uiPrefs));
}

function calculateCommissionPaise(subtotalPaise, bps = COMMISSION_RATE_BPS) {
  return Math.round((subtotalPaise * bps) / 10000);
}

// Demonstrates Array.filter() + Array.map() + DOM element creation
function renderCatalog() {
  const query = searchInputEl.value.trim().toLowerCase();
  const selectedCategory = categorySelectEl.value;
  const selectedVendor = vendorSelectEl.value;

  const filteredProducts = SAMPLE_PRODUCTS.filter((product) => {
    const matchesSearch =
      product.name.toLowerCase().includes(query) ||
      product.vendor.toLowerCase().includes(query);
    const matchesCategory = selectedCategory === "all" || product.category === selectedCategory;
    const matchesVendor = selectedVendor === "all" || product.vendor === selectedVendor;
    return matchesSearch && matchesCategory && matchesVendor;
  });

  catalogCountEl.textContent = `Showing ${filteredProducts.length} of ${SAMPLE_PRODUCTS.length} sample products`;
  productGridEl.replaceChildren();

  if (filteredProducts.length === 0) {
    const emptyMsg = document.createElement("p");
    emptyMsg.className = "muted-text";
    emptyMsg.textContent = "No matching products found. Try clearing your filters.";
    productGridEl.appendChild(emptyMsg);
    return;
  }

  const cards = filteredProducts.map((product) => {
    const card = document.createElement("article");
    card.className = "product-card";

    const imgBox = document.createElement("div");
    imgBox.className = "product-image-box";
    const img = document.createElement("img");
    img.src = product.image;
    img.alt = product.name;
    img.loading = "lazy";
    img.addEventListener("error", () => {
      img.src = "/images/products/product-fallback.svg";
    });
    imgBox.appendChild(img);

    const meta = document.createElement("div");
    meta.className = "product-meta";
    const categorySpan = document.createElement("span");
    categorySpan.textContent = product.category;
    const vendorSpan = document.createElement("span");
    vendorSpan.textContent = product.vendor;
    meta.append(categorySpan, vendorSpan);

    const title = document.createElement("h3");
    title.className = "product-title";
    title.textContent = product.name;

    const price = document.createElement("div");
    price.className = "product-price";
    price.textContent = formatINR(product.pricePaise);

    const stock = document.createElement("div");
    stock.className = "stock-ok";
    stock.textContent = `In Stock (${product.stock} units)`;

    const addBtn = document.createElement("button");
    addBtn.type = "button";
    addBtn.className = "btn btn-primary";
    addBtn.textContent = "Add to Order Preview";
    addBtn.addEventListener("click", () => handleAddToPreview(product.id));

    card.append(imgBox, meta, title, price, stock, addBtn);
    return card;
  });

  productGridEl.append(...cards);
}

// Demonstrates Array.find() + Array.push() + spread operator
function handleAddToPreview(productId) {
  const product = SAMPLE_PRODUCTS.find((item) => item.id === productId);
  if (!product) return;

  const existing = cartItems.find((item) => item.id === productId);
  if (existing) {
    cartItems = cartItems.map((item) =>
      item.id === productId ? { ...item, quantity: item.quantity + 1 } : item
    );
  } else {
    cartItems.push({ ...product, quantity: 1 });
  }

  renderCartEstimator();
}

function handleRemoveFromPreview(productId) {
  cartItems = cartItems.filter((item) => item.id !== productId);
  renderCartEstimator();
}

// Demonstrates Array.forEach() + loops + multi-vendor grouping
function renderCartEstimator() {
  cartListEl.replaceChildren();

  if (cartItems.length === 0) {
    const emptyLi = document.createElement("li");
    emptyLi.className = "muted-text";
    emptyLi.textContent = "Preview cart is empty. Add products from Vendor A or Vendor B.";
    cartListEl.appendChild(emptyLi);
  }

  let totalCount = 0;
  let totalSubtotalPaise = 0;
  const vendorGroups = new Map();

  cartItems.forEach((item) => {
    const linePaise = item.pricePaise * item.quantity;
    totalCount += item.quantity;
    totalSubtotalPaise += linePaise;

    const currentVendorPaise = vendorGroups.get(item.vendor) || 0;
    vendorGroups.set(item.vendor, currentVendorPaise + linePaise);

    const li = document.createElement("li");
    li.className = "cart-item";

    const label = document.createElement("span");
    label.textContent = `${item.name} × ${item.quantity} (${formatINR(linePaise)})`;

    const removeBtn = document.createElement("button");
    removeBtn.type = "button";
    removeBtn.className = "btn btn-outline";
    removeBtn.textContent = "Remove";
    removeBtn.addEventListener("click", () => handleRemoveFromPreview(item.id));

    li.append(label, removeBtn);
    cartListEl.appendChild(li);
  });

  const commissionPaise = calculateCommissionPaise(totalSubtotalPaise);
  const earningsPaise = totalSubtotalPaise - commissionPaise;

  summaryCountEl.textContent = String(totalCount);
  summarySubtotalEl.textContent = formatINR(totalSubtotalPaise);
  summaryCommissionEl.textContent = formatINR(commissionPaise);
  summaryEarningsEl.textContent = formatINR(earningsPaise);

  splitPreviewEl.replaceChildren();
  for (const [vendorName, vendorSubtotalPaise] of vendorGroups.entries()) {
    const vCommission = calculateCommissionPaise(vendorSubtotalPaise);
    const vEarnings = vendorSubtotalPaise - vCommission;
    const chip = document.createElement("div");
    chip.className = "split-chip";
    chip.textContent = `${vendorName}: Subtotal ${formatINR(vendorSubtotalPaise)} • Fee ${formatINR(
      vCommission
    )} • Est. Earnings ${formatINR(vEarnings)}`;
    splitPreviewEl.appendChild(chip);
  }
}

function applyViewMode(mode) {
  const isList = mode === "list";
  productGridEl.classList.toggle("list-mode", isList);
  viewGridBtn.classList.toggle("active-view", !isList);
  viewListBtn.classList.toggle("active-view", isList);
  saveUiPreferences({ viewMode: mode });
}

// Demonstrates Form Validation + event.preventDefault()
inquiryFormEl.addEventListener("submit", (event) => {
  event.preventDefault();
  const name = document.querySelector("#applicant-name").value.trim();
  const email = document.querySelector("#applicant-email").value.trim();
  const businessName = document.querySelector("#business-name").value.trim();
  const category = document.querySelector("#business-category").value;

  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (name.length < 2 || !emailPattern.test(email) || businessName.length < 2 || !category) {
    inquiryFeedbackEl.className = "form-feedback feedback-error";
    inquiryFeedbackEl.textContent =
      "Please enter a valid full name, email address, store name, and category.";
    return;
  }

  inquiryFeedbackEl.className = "form-feedback feedback-success";
  inquiryFeedbackEl.textContent = `Validated application preview for "${businessName}" (${category}). Ready for backend submission in Phase 7.`;
  inquiryFormEl.reset();
});

// Demonstrates async/await + try/catch + Fetch API
async function checkBackendHealth() {
  const healthUrl = window.location.origin.includes(":5000")
    ? `${window.location.origin}/api/v1/health`
    : "http://localhost:5000/api/v1/health";
  healthOutputEl.textContent = `Requesting ${healthUrl} ...`;
  try {
    const response = await fetch(healthUrl);
    if (!response.ok) {
      throw new Error(`Server responded with status ${response.status}`);
    }
    const data = await response.json();
    healthOutputEl.textContent = JSON.stringify(data, null, 2);
  } catch (error) {
    healthOutputEl.textContent = `Unable to reach backend (${error.message}). Start the Express server with "npm run server".`;
  }
}

// Event bindings
searchInputEl.addEventListener("input", () => {
  saveUiPreferences({ lastSearch: searchInputEl.value });
  renderCatalog();
});
categorySelectEl.addEventListener("change", renderCatalog);
vendorSelectEl.addEventListener("change", renderCatalog);

clearFiltersBtn.addEventListener("click", () => {
  searchInputEl.value = "";
  categorySelectEl.value = "all";
  vendorSelectEl.value = "all";
  saveUiPreferences({ lastSearch: "" });
  renderCatalog();
});

viewGridBtn.addEventListener("click", () => applyViewMode("grid"));
viewListBtn.addEventListener("click", () => applyViewMode("list"));
clearCartBtn.addEventListener("click", () => {
  cartItems = [];
  renderCartEstimator();
});
checkHealthBtn.addEventListener("click", checkBackendHealth);

// Hydrate non-sensitive UI preferences & initial render
searchInputEl.value = uiPrefs.lastSearch || "";
applyViewMode(uiPrefs.viewMode || "grid");
renderCatalog();
renderCartEstimator();
