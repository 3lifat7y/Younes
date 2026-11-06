/**
 * Younes POS - End-to-End Live Real-World Business Simulation Script
 * Executes full cashier and store admin workflows against the live running API at http://localhost:5072/api/v1
 */

const BASE_URL = 'http://localhost:5072/api/v1';

async function request(path, options = {}) {
  const url = path.startsWith('http') ? path : `${BASE_URL}${path}`;
  const headers = {
    'Content-Type': 'application/json',
    ...(options.token ? { Authorization: `Bearer ${options.token}` } : {}),
    ...(options.headers || {})
  };

  const res = await fetch(url, {
    method: options.method || 'GET',
    headers,
    body: options.body ? JSON.stringify(options.body) : undefined
  });

  const text = await res.text();
  let json;
  try {
    json = JSON.parse(text);
  } catch {
    json = text;
  }

  return { status: res.status, ok: res.ok, data: json };
}

const results = [];

function assert(condition, message) {
  if (!condition) {
    console.error(`❌ FAIL: ${message}`);
    results.push({ test: message, pass: false });
    throw new Error(`Assertion failed: ${message}`);
  } else {
    console.log(`✅ PASS: ${message}`);
    results.push({ test: message, pass: true });
  }
}

async function run() {
  const batchId = Date.now().toString().slice(-6);
  console.log('===============================================================');
  console.log(`🚀 STARTING YOUNES POS REAL-WORLD BUSINESS SIMULATION (Batch ${batchId})`);
  console.log('===============================================================\n');

  // STEP 1: AUTHENTICATION
  console.log('--- STEP 1: Authentication with System PIN ---');
  const loginRes = await request('/auth/login', {
    method: 'POST',
    body: { pin: '123456' }
  });
  assert(loginRes.status === 200, `Login with PIN 123456 returns 200 OK`);
  assert(!!loginRes.data.token, `JWT Bearer token issued for Admin`);
  const token = loginRes.data.token;

  // STEP 2: SUPPLIERS & CATEGORIES LOOKUP OR CREATION
  console.log('\n--- STEP 2: Ensuring Suppliers & Categories ---');
  const existingSups = await request('/suppliers', { token });
  let supplier1Id, supplier2Id;

  const foundSup1 = existingSups.data?.find?.((s) => s.name.includes('النور'));
  if (foundSup1) {
    supplier1Id = foundSup1.id;
    console.log(`Found existing Supplier 1 (ID: ${supplier1Id})`);
  } else {
    const s1 = await request('/suppliers', {
      token,
      method: 'POST',
      body: { name: `مؤسسة النور للعطور ومستحضرات التجميل ${batchId}`, contactPerson: 'أحمد النور', phoneNumber: '01001112233' }
    });
    assert(s1.status === 201 || s1.status === 200, 'Created Supplier 1');
    supplier1Id = s1.data.id;
  }

  const foundSup2 = existingSups.data?.find?.((s) => s.name.includes('الفرنسية'));
  if (foundSup2) {
    supplier2Id = foundSup2.id;
    console.log(`Found existing Supplier 2 (ID: ${supplier2Id})`);
  } else {
    const s2 = await request('/suppliers', {
      token,
      method: 'POST',
      body: { name: `شركة الزيوت الفرنسية الفاخرة ${batchId}`, contactPerson: 'جان بيير', phoneNumber: '01004445566' }
    });
    assert(s2.status === 201 || s2.status === 200, 'Created Supplier 2');
    supplier2Id = s2.data.id;
  }

  const existingCats = await request('/categories', { token });
  const categoryNames = ['عطور رجالية', 'عطور نسائية', 'معطرات الجسم', 'مزيلات العرق', 'العناية بالشعر', 'العناية بالبشرة'];
  const categories = {};
  for (const catName of categoryNames) {
    const found = existingCats.data?.find?.((c) => c.name === catName);
    if (found) {
      categories[catName] = found.id;
    } else {
      const c = await request('/categories', {
        token,
        method: 'POST',
        body: { name: catName }
      });
      assert(c.status === 201 || c.status === 200, `Created Category: ${catName}`);
      categories[catName] = c.data.id;
    }
  }

  // STEP 3: CUSTOMERS
  console.log('\n--- STEP 3: Ensuring Fictional Customer ---');
  const existingCus = await request('/customers', { token });
  let customer1Id;
  const foundCus = existingCus.data?.find?.((c) => c.name.includes('طارق المهدي'));
  if (foundCus) {
    customer1Id = foundCus.id;
  } else {
    const cus = await request('/customers', {
      token,
      method: 'POST',
      body: { name: `طارق المهدي ${batchId}`, phoneNumber: '01098765432', notes: 'عميل مميز' }
    });
    assert(cus.status === 201 || cus.status === 200, 'Created Customer: طارق المهدي');
    customer1Id = cus.data.id;
  }

  // STEP 4: PRODUCTS CREATION & AUDIT
  console.log('\n--- STEP 4: Creating 6 Fictional Products (Session Batch) ---');
  const productConfigs = [
    { baseName: 'عطر رجالي - رويال بلو 100مل', category: 'عطور رجالية', supplier: supplier2Id, sell: 850.0, buy: 500.0 },
    { baseName: 'عطر نسائي - لافندر روز 75مل', category: 'عطور نسائية', supplier: supplier2Id, sell: 750.0, buy: 420.0 },
    { baseName: 'سبلاش معطر للجسم - مسك حريري 250مل', category: 'معطرات الجسم', supplier: supplier1Id, sell: 280.0, buy: 150.0 },
    { baseName: 'مزيل عرق - عود فريش 150مل', category: 'مزيلات العرق', supplier: supplier1Id, sell: 180.0, buy: 95.0 },
    { baseName: 'سيروم تغذية الشعر بالأرجان 100مل', category: 'العناية بالشعر', supplier: supplier1Id, sell: 320.0, buy: 190.0 },
    { baseName: 'لوشن مرطب للبشرة بالورد 200مل', category: 'العناية بالبشرة', supplier: supplier1Id, sell: 240.0, buy: 130.0 }
  ];

  const products = [];
  for (const p of productConfigs) {
    const prodName = `${p.baseName} (${batchId})`;
    const pRes = await request('/products', {
      token,
      method: 'POST',
      body: {
        name: prodName,
        categoryId: categories[p.category],
        supplierId: p.supplier,
        sellingPrice: p.sell,
        defaultPurchasePrice: p.buy
      }
    });
    assert(pRes.status === 201 || pRes.status === 200, `Created Product: ${prodName}`);
    products.push(pRes.data);
  }

  // TEST PRODUCT EDITING
  console.log('\n--- Sub-Test: Product Edit & Retrieval ---');
  const editRes = await request(`/products/${products[0].id}`, {
    token,
    method: 'PUT',
    body: {
      name: `${products[0].name} - إصدار فاخر`,
      categoryId: products[0].categoryId,
      supplierId: products[0].supplierId,
      sellingPrice: 880.0, // updated selling price
      defaultPurchasePrice: 500.0
    }
  });
  assert(editRes.status === 200, `Successfully edited Product 0`);
  assert(editRes.data.sellingPrice === 880.0, `Updated selling price verified: 880.00 EGP`);
  // Revert selling price to 850.0 for consistent calculation tests
  await request(`/products/${products[0].id}`, {
    token,
    method: 'PUT',
    body: {
      name: products[0].name,
      categoryId: products[0].categoryId,
      supplierId: products[0].supplierId,
      sellingPrice: 850.0,
      defaultPurchasePrice: 500.0
    }
  });

  // TEST PRODUCT SEARCH BY NAME
  const searchByNameRes = await request(`/products?search=${encodeURIComponent(products[0].name)}`, { token });
  assert(searchByNameRes.status === 200, `Search by name succeeds`);
  assert(searchByNameRes.data.some((p) => p.id === products[0].id), `Found created product in search results`);

  // TEST PRODUCT DETAILS RETRIEVAL
  const detailsRes = await request(`/products/${products[0].id}`, { token });
  assert(detailsRes.status === 200, `Retrieved details for Product 0`);
  assert(detailsRes.data.name === products[0].name, `Product name matches`);

  // TEST PRODUCT DELETION WHEN ALLOWED (Create and delete temporary 7th product)
  console.log('\n--- Sub-Test: Product Deletion (Allowed for unpurchased product) ---');
  const tempProdRes = await request('/products', {
    token,
    method: 'POST',
    body: {
      name: `منتج مؤقت قابل للحذف (${batchId})`,
      categoryId: categories['عطور رجالية'],
      supplierId: supplier1Id,
      sellingPrice: 100.0,
      defaultPurchasePrice: 50.0
    }
  });
  assert(tempProdRes.status === 201, `Created temporary product for deletion test`);
  const tempProdId = tempProdRes.data.id;

  const delRes = await request(`/products/${tempProdId}`, { token, method: 'DELETE' });
  assert(delRes.status === 204 || delRes.status === 200, `Deleted temporary product ${tempProdId} successfully`);
  const checkDeleted = await request(`/products/${tempProdId}`, { token });
  assert(checkDeleted.status === 404, `Product is completely gone (returns 404)`);

  // STEP 5: INVENTORY ZERO INTEGRITY CHECK AFTER PRODUCT CREATION
  console.log('\n--- STEP 5: Inventory Zero Integrity Check (Decision 11) ---');
  for (const prod of products) {
    const invRes = await request(`/inventory/by-product/${prod.id}`, { token });
    assert(invRes.status === 404, `Inventory for ${prod.name} returns 404 (No stock or inventory records before purchase receiving)`);
  }

  // STEP 6: BARCODE GENERATION & LABELS
  console.log('\n--- STEP 6: Barcode Generation & Label Verification ---');
  const generatedBarcodes = [];
  for (const prod of products) {
    const barRes = await request(`/products/${prod.id}/barcode`, {
      token,
      method: 'POST'
    });
    assert(barRes.status === 200, `Generated Barcode for ${prod.name}: ${barRes.data.barcodeNumber}`);
    assert(barRes.data.barcodeNumber && barRes.data.barcodeNumber.length >= 6, `Barcode number is valid: ${barRes.data.barcodeNumber}`);
    assert(!!barRes.data.barcodeImageBase64, `Code 128 Barcode Image Base64 generated`);
    generatedBarcodes.push(barRes.data.barcodeNumber);

    // Verify Barcode Label Endpoint (Decision 01)
    const labelRes = await request(`/products/${prod.id}/barcode/label`, { token });
    assert(labelRes.status === 200, `Fetched printable label for ${prod.name}`);
    assert(labelRes.data.productName === prod.name, `Label has Product Name`);
    assert(labelRes.data.sellingPrice === prod.sellingPrice, `Label displays Selling Price strictly`);
    assert(labelRes.data.barcodeNumber === barRes.data.barcodeNumber, `Label has Barcode Number`);
    assert(labelRes.data.defaultPurchasePrice === undefined, `Purchase price is forbidden and absent from label (DEC-01)`);
  }

  // Verify uniqueness of generated barcodes
  const uniqueBarcodes = new Set(generatedBarcodes);
  assert(uniqueBarcodes.size === products.length, `All ${products.length} generated barcodes are 100% globally unique`);

  // Verify Barcode Lookup Endpoint
  const firstBar = generatedBarcodes[0];
  const lookupRes = await request(`/barcodes/lookup/${firstBar}`, { token });
  assert(lookupRes.status === 200, `Barcode lookup succeeds for ${firstBar}`);
  assert(lookupRes.data.productId === products[0].id, `Lookup correctly resolves to Product 0 (${products[0].name})`);

  // Verify unknown barcode returns 404
  const unknownLookupRes = await request(`/barcodes/lookup/UNKNOWN-BARCODE-999999`, { token });
  assert(unknownLookupRes.status === 404, `Unknown barcode returns 404 Not Found gracefully`);

  // STEP 7: PURCHASE INVOICES & INVENTORY RECEIVING
  console.log('\n--- STEP 7: Purchase Intake, Drafts & Inventory Receiving ---');
  // Create Draft Purchase 1 (Products 0, 1, 2)
  const draftPurchRes1 = await request('/purchases', {
    token,
    method: 'POST',
    body: {
      supplierId: supplier2Id,
      invoiceNumber: `PUR-${batchId}-001`,
      invoiceDate: new Date().toISOString(),
      items: [
        { productId: products[0].id, quantity: 50, actualPurchasePricePerUnit: 500.0 },
        { productId: products[1].id, quantity: 40, actualPurchasePricePerUnit: 420.0 },
        { productId: products[2].id, quantity: 60, actualPurchasePricePerUnit: 150.0 }
      ]
    }
  });
  assert(draftPurchRes1.status === 201, `Created Purchase Invoice 1 in Draft status`);
  assert(draftPurchRes1.data.status === 'Draft', `Purchase Invoice 1 status is Draft`);
  const purch1Id = draftPurchRes1.data.id;

  // Confirm stock is STILL unreceived while invoice is in Draft
  const stockDraftCheck = await request(`/inventory/by-product/${products[0].id}`, { token });
  assert(stockDraftCheck.status === 404, `Draft purchase invoice does NOT increase stock prematurely (still 404 unreceived)`);

  // Confirm receiving for Purchase 1
  const receivePurchRes1 = await request(`/purchases/${purch1Id}/confirm-receiving`, {
    token,
    method: 'POST'
  });
  assert(receivePurchRes1.status === 200, `Confirmed receiving for Purchase Invoice 1`);
  assert(receivePurchRes1.data.status === 'Received', `Purchase Invoice 1 status transitioned to Received`);

  // Verify stock increased correctly
  const stockAfterPurch1_P0 = await request(`/inventory/by-product/${products[0].id}`, { token });
  assert(stockAfterPurch1_P0.data.availableQuantity === 50, `Stock for Product 0 increased to 50`);
  const stockAfterPurch1_P1 = await request(`/inventory/by-product/${products[1].id}`, { token });
  assert(stockAfterPurch1_P1.data.availableQuantity === 40, `Stock for Product 1 increased to 40`);
  const stockAfterPurch1_P2 = await request(`/inventory/by-product/${products[2].id}`, { token });
  assert(stockAfterPurch1_P2.data.availableQuantity === 60, `Stock for Product 2 increased to 60`);

  // Create and Receive Purchase 2 (Products 3, 4, 5)
  const draftPurchRes2 = await request('/purchases', {
    token,
    method: 'POST',
    body: {
      supplierId: supplier1Id,
      invoiceNumber: `PUR-${batchId}-002`,
      invoiceDate: new Date().toISOString(),
      items: [
        { productId: products[3].id, quantity: 80, actualPurchasePricePerUnit: 95.0 },
        { productId: products[4].id, quantity: 50, actualPurchasePricePerUnit: 190.0 },
        { productId: products[5].id, quantity: 70, actualPurchasePricePerUnit: 130.0 }
      ]
    }
  });
  const purch2Id = draftPurchRes2.data.id;
  await request(`/purchases/${purch2Id}/confirm-receiving`, { token, method: 'POST' });

  const stockAfterPurch2_P3 = await request(`/inventory/by-product/${products[3].id}`, { token });
  assert(stockAfterPurch2_P3.data.availableQuantity === 80, `Stock for Product 3 is 80`);
  const stockAfterPurch2_P4 = await request(`/inventory/by-product/${products[4].id}`, { token });
  assert(stockAfterPurch2_P4.data.availableQuantity === 50, `Stock for Product 4 is 50`);
  const stockAfterPurch2_P5 = await request(`/inventory/by-product/${products[5].id}`, { token });
  assert(stockAfterPurch2_P5.data.availableQuantity === 70, `Stock for Product 5 is 70`);

  // TEST PURCHASE CANCELLATION & STOCK REVERSAL
  console.log('\n--- STEP 8: Testing Purchase Cancellation & Stock Reversal ---');
  const tempPurchRes = await request('/purchases', {
    token,
    method: 'POST',
    body: {
      supplierId: supplier2Id,
      invoiceNumber: `PUR-TEMP-${batchId}`,
      invoiceDate: new Date().toISOString(),
      items: [{ productId: products[0].id, quantity: 10, actualPurchasePricePerUnit: 500.0 }]
    }
  });
  const tempPurchId = tempPurchRes.data.id;
  await request(`/purchases/${tempPurchId}/confirm-receiving`, { token, method: 'POST' });
  const stockWithTemp = await request(`/inventory/by-product/${products[0].id}`, { token });
  assert(stockWithTemp.data.availableQuantity === 60, `Stock increased to 60 with temporary purchase`);

  // Cancel temporary purchase
  const cancelRes = await request(`/purchases/${tempPurchId}/cancel`, { token, method: 'POST' });
  assert(cancelRes.status === 200, `Cancelled received purchase invoice ${tempPurchId}`);
  assert(cancelRes.data.status === 'Cancelled', `Purchase status is Cancelled`);
  const stockAfterCancel = await request(`/inventory/by-product/${products[0].id}`, { token });
  assert(stockAfterCancel.data.availableQuantity === 50, `Stock atomically reversed back to 50 on cancellation!`);

  // STEP 9: POS SALES TRANSACTIONS & PAYMENTS
  console.log('\n--- STEP 9: POS Sales, Drafts, Duplicate Aggregation & Payments ---');

  // TRANSACTION 1: Full Cash Payment
  console.log('\n* Sub-Test: Sale 1 - Full Cash Payment *');
  const draftSale1 = await request('/pos/drafts', {
    token,
    method: 'POST',
    body: {
      customerId: null,
      items: [
        { productId: products[0].id, quantitySold: 2 },
        { productId: products[1].id, quantitySold: 1 }
      ]
    }
  });
  assert(draftSale1.status === 200, `Created POS Sales Draft 1`);
  const draft1Id = draftSale1.data.id;

  // Reopen and update draft (change Product 0 quantity to 3)
  const updateDraft1 = await request(`/pos/drafts/${draft1Id}`, {
    token,
    method: 'PUT',
    body: {
      customerId: null,
      items: [
        { productId: products[0].id, quantitySold: 3 },
        { productId: products[1].id, quantitySold: 1 }
      ]
    }
  });
  assert(updateDraft1.status === 200, `Updated POS Sales Draft 1`);
  // Expected Total: 3 * 850 + 1 * 750 = 2550 + 750 = 3300.00 EGP
  assert(updateDraft1.data.totalAmount === 3300.0, `Draft 1 calculated total: 3300.00 EGP`);

  // Verify stock is STILL 50 and 40 before completion
  assert((await request(`/inventory/by-product/${products[0].id}`, { token })).data.availableQuantity === 50, 'Stock P0 untouched by draft');
  assert((await request(`/inventory/by-product/${products[1].id}`, { token })).data.availableQuantity === 40, 'Stock P1 untouched by draft');

  // Complete Sale 1 with Full Cash Payment
  const completeSale1 = await request(`/pos/drafts/${draft1Id}/complete`, {
    token,
    method: 'POST',
    body: {
      payments: [{ amount: 3300.0, paymentMethod: 'Cash' }]
    }
  });
  assert(completeSale1.status === 200, `Completed Sale 1 with Cash payment of 3300.00 EGP`);
  assert(completeSale1.data.paymentStatus === 'Paid', `Sale 1 is Paid in full`);
  assert(completeSale1.data.paidAmount === 3300.0, `Sale 1 Paid amount is 3300.00`);
  assert(completeSale1.data.remainingAmount === 0.0, `Sale 1 Remaining amount is 0.00`);
  const sale1InvoiceId = completeSale1.data.id;

  // Verify stock deductions for Sale 1
  assert((await request(`/inventory/by-product/${products[0].id}`, { token })).data.availableQuantity === 47, `Stock P0 deducted: 50 - 3 = 47`);
  assert((await request(`/inventory/by-product/${products[1].id}`, { token })).data.availableQuantity === 39, `Stock P1 deducted: 40 - 1 = 39`);

  // Verify Receipt Generation for Sale 1 (Decision 07)
  const receipt1 = await request(`/pos/invoices/${sale1InvoiceId}/receipt`, { token });
  assert(receipt1.status === 200, `Generated simple receipt for Sale 1`);
  assert(receipt1.data.storeName === 'يونس للعطور ومستحضرات التجميل', `Receipt Store Name: يونس للعطور ومستحضرات التجميل`);
  assert(receipt1.data.totalAmount === 3300.0, `Receipt Total: 3300.00`);
  assert(receipt1.data.paidAmount === 3300.0, `Receipt Paid: 3300.00`);
  assert(receipt1.data.remainingAmount === 0.0, `Receipt Remaining: 0.00`);
  assert(receipt1.data.items.length === 2, `Receipt has 2 line items`);

  // TRANSACTION 2: Full Electronic Wallet Payment
  console.log('\n* Sub-Test: Sale 2 - Full Electronic Wallet Payment *');
  const draftSale2 = await request('/pos/drafts', {
    token,
    method: 'POST',
    body: {
      customerId: null,
      items: [{ productId: products[2].id, quantitySold: 2 }] // 2 * 280 = 560
    }
  });
  const completeSale2 = await request(`/pos/drafts/${draftSale2.data.id}/complete`, {
    token,
    method: 'POST',
    body: {
      payments: [{ amount: 560.0, paymentMethod: 'ElectronicWallet' }]
    }
  });
  assert(completeSale2.status === 200, `Completed Sale 2 with Electronic Wallet payment of 560.00 EGP`);
  assert(completeSale2.data.paymentStatus === 'Paid', `Sale 2 is Paid in full`);
  assert((await request(`/inventory/by-product/${products[2].id}`, { token })).data.availableQuantity === 58, `Stock P2 deducted: 60 - 2 = 58`);

  // TRANSACTION 3: Mixed Cash and Electronic Wallet Payment
  console.log('\n* Sub-Test: Sale 3 - Split / Mixed Payment *');
  // Product 3 (qty 2 @ 180 = 360) + Product 4 (qty 1 @ 320 = 320) = 680 EGP
  const draftSale3 = await request('/pos/drafts', {
    token,
    method: 'POST',
    body: {
      customerId: null,
      items: [
        { productId: products[3].id, quantitySold: 2 },
        { productId: products[4].id, quantitySold: 1 }
      ]
    }
  });
  const completeSale3 = await request(`/pos/drafts/${draftSale3.data.id}/complete`, {
    token,
    method: 'POST',
    body: {
      payments: [
        { amount: 400.0, paymentMethod: 'Cash' },
        { amount: 280.0, paymentMethod: 'ElectronicWallet' }
      ]
    }
  });
  assert(completeSale3.status === 200, `Completed Sale 3 with Mixed Payment: 400 Cash + 280 Wallet = 680 Total`);
  assert(completeSale3.data.paymentStatus === 'Paid', `Sale 3 is Paid`);
  assert((await request(`/inventory/by-product/${products[3].id}`, { token })).data.availableQuantity === 78, `Stock P3 deducted: 80 - 2 = 78`);
  assert((await request(`/inventory/by-product/${products[4].id}`, { token })).data.availableQuantity === 49, `Stock P4 deducted: 50 - 1 = 49`);

  // TRANSACTION 4: Partial Payment (Deferred Sale) + Subsequent Payment Collection
  console.log('\n* Sub-Test: Sale 4 - Partial Payment & Subsequent Collection *');
  // Customer: طارق المهدي, Product 5 (qty 5 @ 240 = 1200 EGP)
  const draftSale4 = await request('/pos/drafts', {
    token,
    method: 'POST',
    body: {
      customerId: customer1Id,
      items: [{ productId: products[5].id, quantitySold: 5 }]
    }
  });
  const completeSale4 = await request(`/pos/drafts/${draftSale4.data.id}/complete`, {
    token,
    method: 'POST',
    body: {
      payments: [{ amount: 500.0, paymentMethod: 'Cash' }] // Partial: 500 paid, 700 remaining
    }
  });
  assert(completeSale4.status === 200, `Completed Sale 4 with Partial Payment (500/1200)`);
  assert(completeSale4.data.paymentStatus === 'PartiallyPaid', `Sale 4 status is PartiallyPaid`);
  assert(completeSale4.data.paidAmount === 500.0, `Sale 4 Paid is 500.00`);
  assert(completeSale4.data.remainingAmount === 700.0, `Sale 4 Remaining is 700.00`);
  const sale4InvoiceId = completeSale4.data.id;
  assert((await request(`/inventory/by-product/${products[5].id}`, { token })).data.availableQuantity === 65, `Stock P5 deducted: 70 - 5 = 65`);

  // Subsequent Payment on Sale 4: Add 400.00 EGP via ElectronicWallet
  const addPay1 = await request(`/pos/invoices/${sale4InvoiceId}/payments`, {
    token,
    method: 'POST',
    body: { amount: 400.0, paymentMethod: 'ElectronicWallet' }
  });
  assert(addPay1.status === 200, `Subsequent payment of 400.00 added to Invoice 4`);
  assert(addPay1.data.paidAmount === 900.0, `Invoice 4 Paid is now 900.00`);
  assert(addPay1.data.remainingAmount === 300.0, `Invoice 4 Remaining is now 300.00`);

  // Test Overpayment Rejection on Sale 4 (Attempt to pay 400 when remaining is 300)
  const overpayRes = await request(`/pos/invoices/${sale4InvoiceId}/payments`, {
    token,
    method: 'POST',
    body: { amount: 400.0, paymentMethod: 'Cash' }
  });
  assert(overpayRes.status === 400, `Overpayment rejected gracefully with HTTP 400`);

  // Final Settlement on Sale 4: Pay remaining 300.00 EGP Cash
  const finalPay = await request(`/pos/invoices/${sale4InvoiceId}/payments`, {
    token,
    method: 'POST',
    body: { amount: 300.0, paymentMethod: 'Cash' }
  });
  assert(finalPay.status === 200, `Final payment of 300.00 settled Invoice 4 in full`);
  assert(finalPay.data.paidAmount === 1200.0, `Invoice 4 Paid is 1200.00`);
  assert(finalPay.data.remainingAmount === 0.0, `Invoice 4 Remaining is 0.00`);
  assert(finalPay.data.paymentStatus === 'Paid', `Invoice 4 status transitioned to Paid`);

  // STEP 10: RETURNS & STOCK RESTORATION
  console.log('\n--- STEP 10: Returns Lifecycle, Eligible Items & Stock Restoration ---');
  // Lookup Sale 1 for Return
  const lookupRet = await request(`/returns/lookup-invoice/${sale1InvoiceId}`, { token });
  assert(lookupRet.status === 200, `Looked up Sale 1 invoice for returns`);
  assert(lookupRet.data.items.length === 2, `Lookup found 2 items on original invoice`);
  const originalItem0 = lookupRet.data.items.find((i) => i.productId === products[0].id);
  assert(originalItem0.eligibleQuantity === 3, `Product 0 has 3 eligible units to return`);

  // Test Over-Return Prevention (Attempt to return 5 units when 3 sold)
  const overReturnRes = await request('/returns', {
    token,
    method: 'POST',
    body: {
      salesInvoiceId: sale1InvoiceId,
      refundPaymentMethod: 'Cash',
      reason: 'محاولة إرجاع كمية أكبر من المباعة',
      items: [{ salesInvoiceItemId: originalItem0.salesInvoiceItemId, quantityReturned: 5 }]
    }
  });
  assert(overReturnRes.status === 400, `Over-return prevented gracefully with HTTP 400`);

  // Process Valid Return: Return 1 unit of Product 0 (850.00 EGP refund)
  const validReturnRes = await request('/returns', {
    token,
    method: 'POST',
    body: {
      salesInvoiceId: sale1InvoiceId,
      refundPaymentMethod: 'Cash',
      reason: 'استبدال رغبة العميل بحجم أصغر',
      items: [{ salesInvoiceItemId: originalItem0.salesInvoiceItemId, quantityReturned: 1 }]
    }
  });
  if (!validReturnRes.ok) {
    console.error('validReturnRes Error:', validReturnRes.status, JSON.stringify(validReturnRes.data));
  }
  assert(validReturnRes.status === 200, `Processed valid return of 1 unit of Product 0`);
  assert(validReturnRes.data.totalRefundAmount === 850.0, `Total refund amount is 850.00 EGP`);
  assert(validReturnRes.data.cashRefundAmount === 850.0, `Cash refund issued: 850.00 EGP`);
  const returnId = validReturnRes.data.returnId;

  // Verify stock restoration: Product 0 stock restored from 47 to 48!
  const stockAfterReturn = await request(`/inventory/by-product/${products[0].id}`, { token });
  assert(stockAfterReturn.data.availableQuantity === 48, `Stock restored atomically: 47 + 1 = 48!`);

  // Verify Return Receipt
  const retReceiptRes = await request(`/returns/${returnId}/receipt`, { token });
  assert(retReceiptRes.status === 200, `Generated return thermal receipt`);
  assert(retReceiptRes.data.totalRefundAmount === 850.0, `Return receipt refund amount: 850.00`);

  // Verify eligible quantity is decremented on subsequent lookup
  const reLookupRet = await request(`/returns/lookup-invoice/${sale1InvoiceId}`, { token });
  const reOriginalItem0 = reLookupRet.data.items.find((i) => i.productId === products[0].id);
  assert(reOriginalItem0.eligibleQuantity === 2, `Eligible return quantity decremented to 2 (3 sold - 1 returned)`);

  // STEP 11: DASHBOARD & REPORTS INTEGRITY
  console.log('\n--- STEP 11: Dashboard, Reports & Financial Consistency ---');
  const dashRes = await request('/dashboard/daily-summary', { token });
  assert(dashRes.status === 200, `Fetched Dashboard Daily Summary`);
  console.log('Daily Summary:', dashRes.data);
  assert(dashRes.data.totalSalesAmount > 0, `Total sales amount is tracked positive on Dashboard`);
  assert(dashRes.data.totalPaidAmount > 0, `Total paid amount is tracked positive on Dashboard`);
  assert(dashRes.data.totalInvoicesCount >= 4, `Total invoices count today includes all 4 completed transactions`);

  // Verify Today's Invoices
  const todayInvoices = await request('/pos/invoices/today', { token });
  assert(todayInvoices.status === 200, `Fetched Today Invoices list`);
  assert(todayInvoices.data.length >= 4, `Today invoices count contains completed transactions`);

  console.log('\n===============================================================');
  console.log(`🎉 ALL TESTS COMPLETED: ${results.filter((r) => r.pass).length} PASSED / ${results.filter((r) => !r.pass).length} FAILED`);
  console.log('===============================================================\n');
}

run().catch((err) => {
  console.error('Fatal Simulation Error:', err);
  process.exit(1);
});
