const BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000";

interface RequestOptions extends RequestInit {
  params?: Record<string, string>;
}

export async function apiFetch(endpoint: string, options: RequestOptions = {}) {
  const { params, ...fetchOptions } = options;
  
  let url = `${BASE_URL}${endpoint}`;
  if (params) {
    const searchParams = new URLSearchParams(params);
    url += `?${searchParams.toString()}`;
  }

  const token = typeof window !== "undefined" ? localStorage.getItem("accessToken") : null;

  const headers: any = {
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  if (!(fetchOptions.body instanceof FormData)) {
    headers["Content-Type"] = "application/json";
  }

  let response = await fetch(url, {
    ...fetchOptions,
    headers,
    credentials: "include",
  });

  if (response.status === 401 && !endpoint.includes("/auth/login") && !endpoint.includes("/auth/refresh")) {
    if (typeof window !== "undefined") {
      try {
        const refreshRes = await fetch(`${BASE_URL}/auth/refresh`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include"
        });
        
        if (refreshRes.ok) {
          const refreshData = await refreshRes.json();
          const newToken = refreshData.data.accessToken;
          localStorage.setItem("accessToken", newToken);
          
          // Retry original request with new token
          headers.Authorization = `Bearer ${newToken}`;
          response = await fetch(url, {
            ...fetchOptions,
            headers,
            credentials: "include",
          });
        } else {
          localStorage.removeItem("accessToken");
          window.location.href = "/auth";
          throw new Error("Session expired. Please log in again.");
        }
      } catch (err) {
        localStorage.removeItem("accessToken");
        window.location.href = "/auth";
        throw new Error("Session expired. Please log in again.");
      }
    }
  }

  const data = await response.json();
  if (!response.ok) {
    const errorDetails = data.data && Array.isArray(data.data) && data.data.length > 0 ? `: ${data.data[0].msg}` : "";
    throw new Error(`[${endpoint}] ${data.message || "API request failed"}${errorDetails}`);
  }

  return data;
}

export const api = {
  get: (endpoint: string, options?: RequestOptions) => 
    apiFetch(endpoint, { ...options, method: "GET" }),
  post: (endpoint: string, body: any, options?: RequestOptions) => 
    apiFetch(endpoint, { ...options, method: "POST", body: body instanceof FormData ? body : JSON.stringify(body) }),
  patch: (endpoint: string, body: any, options?: RequestOptions) => 
    apiFetch(endpoint, { ...options, method: "PATCH", body: body instanceof FormData ? body : JSON.stringify(body) }),
  delete: (endpoint: string, options?: RequestOptions) => 
    apiFetch(endpoint, { ...options, method: "DELETE" }),
  upload: (endpoint: string, formData: FormData, options?: RequestOptions) =>
    apiFetch(endpoint, { ...options, method: "POST", body: formData }),
};
