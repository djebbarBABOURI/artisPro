import { useApi } from "./artisans";

export const useMetiers = () => useApi("/metiers").liste;