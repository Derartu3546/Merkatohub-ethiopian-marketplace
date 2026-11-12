const NAME_RE = /^[\p{L}\p{M}][\p{L}\p{M} '.-]*$/u;

export const isValidName = (value) => NAME_RE.test(value.trim());
export const sanitizeName = (value) => value.replace(/[^\p{L}\p{M} '.-]/gu, "");