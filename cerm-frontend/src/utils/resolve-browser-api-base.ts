export function resolveBrowserApiBase(rawBase: string): string {
  if (!rawBase.includes("cerm-api")) {
    return rawBase;
  }

  try {
    const parsed = new URL(rawBase);
    parsed.hostname = "localhost";
    return parsed.toString().replace(/\/$/, "");
  } catch {
    return rawBase.replace(/cerm-api/g, "localhost");
  }
}