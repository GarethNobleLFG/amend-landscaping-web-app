export function resolveBrowserApiBase(rawBase: string): string {
  try {
    const parsed = new URL(rawBase);
    if (parsed.hostname === "cerm-api") {
      parsed.hostname = "localhost";
      return parsed.toString().replace(/\/$/, "");
    }
    return rawBase.replace(/\/$/, "");
  } catch {
    return rawBase;
  }
}