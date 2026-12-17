const BASE_URL = import.meta.env.VITE_API_BASE_URL;

/* =========================
   TOKEN HELPERS
========================= */
function getAccessToken() {
  return localStorage.getItem('accessToken');
}

function putAccessToken(accessToken) {
  localStorage.setItem('accessToken', accessToken);
}

function getRefreshToken() {
  return localStorage.getItem('refreshToken');
}

function putRefreshToken(refreshToken) {
  localStorage.setItem('refreshToken', refreshToken);
}

function clearTokens() {
  localStorage.removeItem('accessToken');
  localStorage.removeItem('refreshToken');
}

/* =========================
   REFRESH ACCESS TOKEN
========================= */
async function refreshAccessToken() {
  const refreshToken = getRefreshToken();

  if (!refreshToken) {
    throw new Error('No refresh token');
  }

  const response = await fetch(`${BASE_URL}/authentications`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ refreshToken }),
  });

  const responseJson = await response.json();

  if (responseJson.status !== 'success') {
    throw new Error('Refresh token invalid');
  }

  putAccessToken(responseJson.data.accessToken);
  return responseJson.data.accessToken;
}

/* =========================
   FETCH WITH TOKEN (AUTO REFRESH)
========================= */
async function fetchWithToken(url, options = {}) {
  let response = await fetch(url, {
    ...options,
    headers: {
      ...options.headers,
      Authorization: `Bearer ${getAccessToken()}`,
    },
  });

  // Access token expired
  if (response.status === 401) {
    try {
      await deleteRefreshToken(getRefreshToken()); // Hapus refreshToken dulu sebelum buat accessToken baru
      const newAccessToken = await refreshAccessToken();

      response = await fetch(url, {
        ...options,
        headers: {
          ...options.headers,
          Authorization: `Bearer ${newAccessToken}`,
        },
      });
    } catch (error) {
      clearTokens();
      window.location.href = '/login';
      throw error;
    }
  }

  return response;
}

async function deleteRefreshToken(token) {
  const response = await fetch(`${BASE_URL}/auth`, {
    method: 'DELETE',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ refreshToken: token }),
  });

  const responseJson = await response.json();

  if (responseJson.status !== 'success') {
    alert(responseJson.message);
    return { error: true };
  }

  return { error: false };
}

/* =========================
   USER
========================= */
async function registerDemoAccount() {
  const response = await fetch(`${BASE_URL}/registerDemoAccount`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
  });

  const responseJson = await response.json();

  if (responseJson.status !== 'success') {
    alert(responseJson.message);
    return { error: true };
  }

  return { error: false, data: responseJson.data };
}

async function getUserLogged() {
  const response = await fetchWithToken(`${BASE_URL}/user/me`);
  const responseJson = await response.json();

  if (responseJson.status !== 'success') {
    return { error: true, data: null };
  }

  return { error: false, data: responseJson.data };
}

async function getDemoAccount() {
  const response = await fetchWithToken(`${BASE_URL}/demoAccount`);
  const responseJson = await response.json();

  if (responseJson.status !== 'success') {
    return { error: true, data: null };
  }

  return { error: false, data: responseJson.data };
}

/* =========================
   AUTH
========================= */
async function login(email, password) {
  const response = await fetch(`${BASE_URL}/auth`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ email, password }),
  });

  const responseJson = await response.json();

  if (responseJson.status !== 'success') {
    alert(responseJson.message);
    return { error: true, data: null };
  }

  // 🔥 SIMPAN TOKEN
  putAccessToken(responseJson.data.accessToken);
  putRefreshToken(responseJson.data.refreshToken);

  return { error: false, data: responseJson.data };
}

async function addProductAndVariant(newProduct, newVariant) {
  const response = await fetchWithToken(`${BASE_URL}/addCatalogAndVariant`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ product: newProduct, variant: newVariant }),
  });

  const responseJson = await response.json();

  // data saat gagal bisa berisi existingCatalogId / existingVariantId (data ganda, 409)
  if (responseJson.status !== 'success') {
    return { error: true, message: responseJson.message, data: responseJson.data ?? null };
  }

  return { error: false, message: responseJson.message, data: responseJson.data };
}

async function getAllCatalogAndVariant() {
  const response = await fetchWithToken(`${BASE_URL}/allCatalogAndVariant`, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
    },
  });

  const responseJson = await response.json();

  if (responseJson.status !== 'success') {
    return { error: true, data: null };
  }

  return { error: false, data: responseJson.data };
}

async function addVariantByIdCatalog(idCatalog, newVariant) {
  const response = await fetchWithToken(`${BASE_URL}/addVariantByIdCatalog`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ product: { id: idCatalog }, variant: newVariant }),
  });

  const responseJson = await response.json();

  // data saat gagal bisa berisi existingCatalogId / existingVariantId (data ganda, 409)
  if (responseJson.status !== 'success') {
    return { error: true, message: responseJson.message, data: responseJson.data ?? null };
  }

  return { error: false, message: responseJson.message, data: responseJson.data };
}

async function editVariantByIdCatalog(idCatalog, idVariant, updatedVariant) {
  const response = await fetchWithToken(`${BASE_URL}/editVariantByIdCatalog`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ idCatalog, idVariant, updatedVariant }),
  });

  const responseJson = await response.json();

  // data saat gagal bisa berisi existingCatalogId / existingVariantId (data ganda, 409)
  if (responseJson.status !== 'success') {
    return { error: true, message: responseJson.message, data: responseJson.data ?? null };
  }

  return { error: false, message: responseJson.message, data: responseJson.data };
}

async function deleteVariantBydId(idVariant) {
  const response = await fetchWithToken(`${BASE_URL}/deleteVariantById`, {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ idVariant }),
  });

  const responseJson = await response.json();

  if (responseJson.status !== 'success') {
    alert(responseJson.message);
    return { error: true };
  }

  return { error: false };
}

async function deleteProductById(idCatalog) {
  const response = await fetchWithToken(`${BASE_URL}/deleteCatalogById`, {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ idCatalog }),
  });

  const responseJson = await response.json();

  if (responseJson.status !== 'success') {
    alert(responseJson.message);
    return { error: true };
  }

  return { error: false };
}

async function getListSampleProduct() {
  const response = await fetch(`${BASE_URL}/getListSampleProduct`, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
    },
  });

  const responseJson = await response.json();

  if (responseJson.status !== 'success') {
    return { error: true, data: null };
  }

  return { error: false, data: responseJson.data };
}

// Satu-satunya jalan untuk mengubah stok: backend menghitung stok baru secara atomik.
// recordData: { variantId, recordType, quantity, sourceOrDestination, reason }
async function addInventoryRecord(recordData) {
  const response = await fetchWithToken(`${BASE_URL}/addInventoryRecord`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ record: recordData }),
  }
  );

  const responseJson = await response.json();

  if (responseJson.status !== 'success') {
    return { error: true, message: responseJson.message, data: null };
  }

  return { error: false, message: responseJson.message, data: responseJson.data };
}

async function getAllActivityInventoryRecord() {
  const response = await fetchWithToken(`${BASE_URL}/getAllActivityInventoryRecord`, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
    },
  });

  const responseJson = await response.json();

  if (responseJson.status !== 'success') {
    return { error: true, data: null };
  }

  return { error: false, data: responseJson.data };
}

async function getAllActivityInventoryRecordForOwner() {
  const response = await fetchWithToken(`${BASE_URL}/getAllActivityInventoryRecordForOwner`, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
    },
  });

  const responseJson = await response.json();

  if (responseJson.status !== 'success') {
    return { error: true, data: null };
  }

  return { error: false, data: responseJson.data };
}

export {
  registerDemoAccount,
  getUserLogged,
  getDemoAccount,
  login,
  clearTokens,
  addProductAndVariant,
  addVariantByIdCatalog,
  editVariantByIdCatalog,
  deleteVariantBydId,
  getAllCatalogAndVariant,
  deleteProductById,
  deleteRefreshToken,
  getRefreshToken,
  getAccessToken,
  getListSampleProduct,
  addInventoryRecord,
  getAllActivityInventoryRecord,
  getAllActivityInventoryRecordForOwner
};