const API_BASE_URL = 'https://rowan-backend-y0qc.onrender.com/api';

class RowanAPIError extends Error {
  constructor(message, status, details = null) {
    super(message);
    this.name = 'RowanAPIError';
    this.status = status;
    this.details = details;
  }
}

class RowanAPI {
  constructor(baseURL = API_BASE_URL) {
    this.baseURL = baseURL.replace(/\/+$/, '');
    this.tokenKey = 'rowan_access_token';
  }

  getToken() {
    return sessionStorage.getItem(this.tokenKey);
  }

  setToken(token) {
    if (token) sessionStorage.setItem(this.tokenKey, token);
    else sessionStorage.removeItem(this.tokenKey);
  }

  async request(path, options = {}) {
    const headers = new Headers(options.headers || {});
    const token = this.getToken();
    if (token) headers.set('Authorization', `Bearer ${token}`);
    if (options.body !== undefined && !(options.body instanceof FormData)) {
      headers.set('Content-Type', 'application/json');
    }

    let response;
    try {
      response = await fetch(`${this.baseURL}${path}`, {
        ...options,
        headers,
        credentials: 'include'
      });
    } catch {
      throw new RowanAPIError('Não foi possível conectar ao servidor. Tente novamente.', 0);
    }

    const type = response.headers.get('content-type') || '';
    const result = response.status === 204
      ? null
      : type.includes('application/json')
        ? await response.json().catch(() => null)
        : await response.text().catch(() => null);

    if (!response.ok) {
      const message = result && typeof result === 'object'
        ? result.message || result.error || 'Não foi possível concluir a solicitação.'
        : typeof result === 'string' && result
          ? result
          : 'Não foi possível concluir a solicitação.';
      throw new RowanAPIError(message, response.status, result);
    }
    return result;
  }

  query(path, params = {}) {
    const search = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') search.set(key, value);
    });
    return this.request(`${path}${search.size ? `?${search}` : ''}`);
  }

  post(path, data = {}) {
    return this.request(path, { method: 'POST', body: JSON.stringify(data) });
  }

  put(path, data = {}) {
    return this.request(path, { method: 'PUT', body: JSON.stringify(data) });
  }

  patch(path, data = {}) {
    return this.request(path, { method: 'PATCH', body: JSON.stringify(data) });
  }

  remove(path) {
    return this.request(path, { method: 'DELETE' });
  }

  extractToken(result) {
    const token = result?.session?.access_token || result?.access_token || result?.data?.session?.access_token;
    if (token) this.setToken(token);
    return result;
  }

  auth = {
    register: async data => this.extractToken(await this.post('/auth/register', data)),
    login: async (email, senha) => this.extractToken(await this.post('/auth/login', { email, senha })),
    me: () => this.request('/auth/me'),
    logout: async () => {
      try {
        return await this.post('/auth/logout');
      } finally {
        this.setToken(null);
      }
    }
  };

  books = {
    list: params => this.query('/livros', params),
    get: id => this.request(`/livros/${encodeURIComponent(id)}`),
    create: data => this.post('/livros', data),
    update: (id, data) => this.put(`/livros/${encodeURIComponent(id)}`, data),
    remove: id => this.remove(`/livros/${encodeURIComponent(id)}`)
  };

  clubs = {
    list: () => this.request('/clubes'),
    create: data => this.post('/clubes', data),
    update: (id, data) => this.put(`/clubes/${encodeURIComponent(id)}`, data),
    remove: id => this.remove(`/clubes/${encodeURIComponent(id)}`),
    join: id => this.post(`/clubes/${encodeURIComponent(id)}/membros`),
    leave: id => this.remove(`/clubes/${encodeURIComponent(id)}/membros/me`)
  };

  secondhand = {
    list: () => this.request('/sebo'),
    create: data => this.post('/sebo', data),
    update: (id, data) => this.put(`/sebo/${encodeURIComponent(id)}`, data),
    remove: id => this.remove(`/sebo/${encodeURIComponent(id)}`),
    borrow: id => this.post(`/sebo/${encodeURIComponent(id)}/emprestimos`),
    return: id => this.post(`/sebo/${encodeURIComponent(id)}/devolucao`)
  };

  shelves = {
    list: () => this.request('/estantes'),
    create: data => this.post('/estantes', data),
    update: (id, data) => this.put(`/estantes/${encodeURIComponent(id)}`, data),
    remove: id => this.remove(`/estantes/${encodeURIComponent(id)}`),
    addBook: (shelfId, bookId) => this.post(`/estantes/${encodeURIComponent(shelfId)}/livros`, { livro_id: bookId }),
    removeBook: (shelfId, bookId) => this.remove(`/estantes/${encodeURIComponent(shelfId)}/livros/${encodeURIComponent(bookId)}`)
  };

  reviews = {
    list: params => this.query('/avaliacoes', params),
    create: data => this.post('/avaliacoes', data),
    update: (id, data) => this.put(`/avaliacoes/${encodeURIComponent(id)}`, data),
    remove: id => this.remove(`/avaliacoes/${encodeURIComponent(id)}`)
  };

  cart = {
    get: () => this.request('/carrinho'),
    add: data => this.post('/carrinho/itens', data),
    update: (id, quantidade) => this.patch(`/carrinho/itens/${encodeURIComponent(id)}`, { quantidade }),
    remove: id => this.remove(`/carrinho/itens/${encodeURIComponent(id)}`),
    clear: () => this.remove('/carrinho/itens')
  };

  orders = {
    list: () => this.request('/pedidos'),
    get: id => this.request(`/pedidos/${encodeURIComponent(id)}`),
    create: data => this.post('/pedidos', data),
    updateStatus: (id, status) => this.patch(`/pedidos/${encodeURIComponent(id)}/status`, { status })
  };

  admin = {
    dashboard: () => this.request('/admin/dashboard'),
    users: () => this.request('/admin/usuarios'),
    updateUserRole: (id, role) => this.patch(`/admin/usuarios/${encodeURIComponent(id)}/role`, { role }),
    deleteUser: id => this.remove(`/admin/usuarios/${encodeURIComponent(id)}`)
  };
}

window.api = new RowanAPI();
window.RowanAPIError = RowanAPIError;
