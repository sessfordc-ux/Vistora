import axios from 'axios';

const BC_AUTH_URL = 'https://login.bigcommerce.com/oauth2/token';
const BC_API_BASE = 'https://api.bigcommerce.com/stores';

export async function exchangeToken({ code, scope, context }) {
  const res = await axios.post(BC_AUTH_URL, {
    client_id: process.env.BC_CLIENT_ID,
    client_secret: process.env.BC_CLIENT_SECRET,
    code,
    scope,
    context,
    grant_type: 'authorization_code',
    redirect_uri: `${process.env.BC_APP_URL}/auth/callback`,
  });
  return res.data; // { access_token, scope, user, context }
}

export function bcApi(storeHash, accessToken) {
  const client = axios.create({
    baseURL: `${BC_API_BASE}/${storeHash}/v2`,
    headers: {
      'X-Auth-Token': accessToken,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
  });

  const v3 = axios.create({
    baseURL: `${BC_API_BASE}/${storeHash}/v3`,
    headers: {
      'X-Auth-Token': accessToken,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
  });

  return {
    getProducts: (params) => v3.get('/catalog/products', { params }),
    getProduct: (id) => v3.get(`/catalog/products/${id}`),
    getOrders: (params) => client.get('/orders', { params }),
    getOrder: (id) => client.get(`/orders/${id}`),
    getOrderProducts: (orderId) => client.get(`/orders/${orderId}/products`),
    // Script Manager — inject storefront widget
    createScript: (data) => v3.post('/content/scripts', data),
    getScripts: () => v3.get('/content/scripts'),
    deleteScript: (uuid) => v3.delete(`/content/scripts/${uuid}`),
  };
}

export function extractStoreHash(context) {
  // context looks like "stores/abc123"
  return context.replace('stores/', '');
}
