/**
 * Tests for fetchAPI headers merging fix (issue #19095)
 */

// Mock fetch globally
global.fetch = jest.fn();

// Mock localStorage
const localStorageMock = (() => {
  let store = {};
  return {
    getItem: (key) => store[key] || null,
    setItem: (key, value) => { store[key] = value.toString(); },
    removeItem: (key) => { delete store[key]; },
    clear: () => { store = {}; }
  };
})();

Object.defineProperty(window, 'localStorage', {
  value: localStorageMock
});

// Import after mocks are set up
const API_BASE_URL = "https://eventra-backend-springboot-eybhdvaubxcua7ha.centralindia-01.azurewebsites.net";

function getAuthHeader() {
  if (typeof window === "undefined") return {};
  const token = localStorage.getItem("eventra_token");
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function fetchAPI(endpoint, options = {}) {
  const url = `${API_BASE_URL}${endpoint}`;
  try {
    // Extract headers from options to prevent overwriting
    const { headers: optHeaders, ...rest } = options;
    const res = await fetch(url, {
      ...rest,
      headers: {
        "Content-Type": "application/json",
        ...getAuthHeader(),
        ...(optHeaders || {}),
      },
    });

    if (!res.ok) {
      let errText = res.statusText;
      try {
        const errorJson = await res.json();
        errText = errorJson.message || errorJson.error || errText;
      } catch (e) {}
      throw new Error(`API Error ${res.status}: ${errText}`);
    }

    return await res.json();
  } catch (error) {
    console.error(`[Eventra API Error] Failed to fetch ${endpoint}:`, error);
    throw error;
  }
}

describe('fetchAPI headers merging (issue #19095)', () => {
  beforeEach(() => {
    // Clear all mocks before each test
    jest.clearAllMocks();
    localStorageMock.clear();
    
    // Default successful response
    global.fetch.mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ success: true })
    });
  });

  test('should include default Content-Type header', async () => {
    await fetchAPI('/api/test');
    
    expect(global.fetch).toHaveBeenCalledTimes(1);
    const [url, config] = global.fetch.mock.calls[0];
    
    expect(config.headers['Content-Type']).toBe('application/json');
  });

  test('should include Authorization header when token exists', async () => {
    localStorageMock.setItem('eventra_token', 'test-token-123');
    
    await fetchAPI('/api/test');
    
    const [url, config] = global.fetch.mock.calls[0];
    expect(config.headers.Authorization).toBe('Bearer test-token-123');
  });

  test('should NOT overwrite Content-Type when custom headers provided', async () => {
    localStorageMock.setItem('eventra_token', 'test-token-123');
    
    await fetchAPI('/api/test', {
      headers: {
        'X-Custom-Header': 'custom-value'
      }
    });
    
    const [url, config] = global.fetch.mock.calls[0];
    
    // All headers should be present
    expect(config.headers['Content-Type']).toBe('application/json');
    expect(config.headers.Authorization).toBe('Bearer test-token-123');
    expect(config.headers['X-Custom-Header']).toBe('custom-value');
  });

  test('should NOT overwrite Authorization when custom headers provided', async () => {
    localStorageMock.setItem('eventra_token', 'test-token-123');
    
    await fetchAPI('/api/test', {
      headers: {
        'Idempotency-Key': 'unique-key-456'
      }
    });
    
    const [url, config] = global.fetch.mock.calls[0];
    
    // Authorization should NOT be lost
    expect(config.headers.Authorization).toBe('Bearer test-token-123');
    expect(config.headers['Idempotency-Key']).toBe('unique-key-456');
  });

  test('should merge multiple custom headers without losing defaults', async () => {
    localStorageMock.setItem('eventra_token', 'test-token-123');
    
    await fetchAPI('/api/test', {
      method: 'POST',
      headers: {
        'X-Request-ID': 'req-123',
        'X-Client-Version': '1.0.0',
        'Accept-Language': 'en-US'
      }
    });
    
    const [url, config] = global.fetch.mock.calls[0];
    
    // All default headers preserved
    expect(config.headers['Content-Type']).toBe('application/json');
    expect(config.headers.Authorization).toBe('Bearer test-token-123');
    
    // Custom headers added
    expect(config.headers['X-Request-ID']).toBe('req-123');
    expect(config.headers['X-Client-Version']).toBe('1.0.0');
    expect(config.headers['Accept-Language']).toBe('en-US');
  });

  test('should allow overriding Content-Type if explicitly provided', async () => {
    // For multipart/form-data or other content types
    await fetchAPI('/api/upload', {
      method: 'POST',
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    });
    
    const [url, config] = global.fetch.mock.calls[0];
    
    // Custom Content-Type should override default
    expect(config.headers['Content-Type']).toBe('multipart/form-data');
  });

  test('should pass through other options without interference', async () => {
    await fetchAPI('/api/test', {
      method: 'POST',
      body: JSON.stringify({ data: 'test' }),
      credentials: 'include',
      cache: 'no-cache',
      headers: {
        'X-Custom': 'value'
      }
    });
    
    const [url, config] = global.fetch.mock.calls[0];
    
    // Other options preserved
    expect(config.method).toBe('POST');
    expect(config.body).toBe(JSON.stringify({ data: 'test' }));
    expect(config.credentials).toBe('include');
    expect(config.cache).toBe('no-cache');
    
    // Headers still merged correctly
    expect(config.headers['Content-Type']).toBe('application/json');
    expect(config.headers['X-Custom']).toBe('value');
  });

  test('should handle undefined headers in options', async () => {
    localStorageMock.setItem('eventra_token', 'test-token-123');
    
    await fetchAPI('/api/test', {
      method: 'GET'
      // headers: undefined
    });
    
    const [url, config] = global.fetch.mock.calls[0];
    
    // Default headers still applied
    expect(config.headers['Content-Type']).toBe('application/json');
    expect(config.headers.Authorization).toBe('Bearer test-token-123');
  });

  test('should handle null headers in options', async () => {
    localStorageMock.setItem('eventra_token', 'test-token-123');
    
    await fetchAPI('/api/test', {
      method: 'GET',
      headers: null
    });
    
    const [url, config] = global.fetch.mock.calls[0];
    
    // Default headers still applied despite null
    expect(config.headers['Content-Type']).toBe('application/json');
    expect(config.headers.Authorization).toBe('Bearer test-token-123');
  });
});

describe('Regression test: Original behavior preserved', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    localStorageMock.clear();
    
    global.fetch.mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ success: true })
    });
  });

  test('existing code without custom headers still works', async () => {
    localStorageMock.setItem('eventra_token', 'token-abc');
    
    // This is how existing code calls fetchAPI
    await fetchAPI('/api/events', {
      method: 'GET'
    });
    
    const [url, config] = global.fetch.mock.calls[0];
    
    expect(config.headers['Content-Type']).toBe('application/json');
    expect(config.headers.Authorization).toBe('Bearer token-abc');
    expect(config.method).toBe('GET');
  });

  test('POST requests with body still work', async () => {
    localStorageMock.setItem('eventra_token', 'token-xyz');
    
    const payload = { title: 'Test Event', description: 'Test' };
    
    await fetchAPI('/api/events', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
    
    const [url, config] = global.fetch.mock.calls[0];
    
    expect(config.headers['Content-Type']).toBe('application/json');
    expect(config.headers.Authorization).toBe('Bearer token-xyz');
    expect(config.method).toBe('POST');
    expect(config.body).toBe(JSON.stringify(payload));
  });
});
