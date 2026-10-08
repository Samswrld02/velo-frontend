export type ShellState = "loading" | "app" | "no-organization";

/**
 * Bepaalt wat het ingelogde layout toont.
 * Pagina's mogen pas renderen als de organisatie bekend is (anders mist X-Organization-Id),
 * maar zonder organisatie blijven we niet eeuwig laden: dan tonen we een melding.
 * Een admin zonder organisatie mag wel in /admin, om er een aan te maken.
 */
export function resolveShellState(state: {
  authLoading: boolean;
  hasUser: boolean;
  organizationsLoading: boolean;
  hasOrganization: boolean;
  isAdmin: boolean;
  pathname: string;
}): ShellState {
  if (state.authLoading || !state.hasUser || state.organizationsLoading) return "loading";
  if (state.hasOrganization) return "app";
  if (state.isAdmin && state.pathname.startsWith("/admin")) return "app";
  return "no-organization";
}
