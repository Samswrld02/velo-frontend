/** Pagina's die je zonder inloggen moet kunnen openen. */
const PUBLIC_PATHS = ["/login", "/forgot-password", "/reset-password"];

/** Is dit een pagina waarvoor je niet ingelogd hoeft te zijn? `pathname` is zonder query (?token=...). */
export function isPublicPath(pathname: string): boolean {
  return PUBLIC_PATHS.includes(pathname);
}
