import { describeDetails } from "../utils/errorMessages.js";
import { hasKey, translate } from "../i18n/index.js";

export class ApiError extends Error {
  constructor(status, code, details) {
    const detail = code === "VALIDATION_ERROR" ? describeDetails(details) : "";
    const key = `err.${code}`;
    super(
      detail
        ? `${translate("err.VALIDATION_ERROR")} ${detail}`
        : hasKey(key) ? translate(key) : translate("err.UNKNOWN")
    );
    this.status = status;
    this.code = code;
  }
}

async function request(path, { method = "GET", body } = {}) {
  const isForm = typeof FormData !== "undefined" && body instanceof FormData;
  let res;
  try {
    res = await fetch(`/api${path}`, {
      method,
      credentials: "include",
      headers: body && !isForm ? { "Content-Type": "application/json" } : undefined,
      body: body ? (isForm ? body : JSON.stringify(body)) : undefined
    });
  } catch {
    throw new ApiError(0, "NETWORK", null);
  }

  let data = null;
  try { data = await res.json(); } catch { /* empty body */ }

  if (!res.ok) throw new ApiError(res.status, data?.error, data?.details);
  return data;
}

export const http = {
  get: (path) => request(path),
  post: (path, body) => request(path, { method: "POST", body }),
  patch: (path, body) => request(path, { method: "PATCH", body }),
  del: (path) => request(path, { method: "DELETE" }),
  upload: (path, formData) => request(path, { method: "POST", body: formData })
};