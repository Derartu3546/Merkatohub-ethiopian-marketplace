export function describeDetails(details) {
  const fields = details?.fieldErrors ?? details;
  if (!fields || typeof fields !== "object") return "";
  return Object.entries(fields)
    .filter(([, v]) => Array.isArray(v) && v.length)
    .map(([k, v]) => `${k}: ${v.join(", ")}`)
    .join("; ");
}