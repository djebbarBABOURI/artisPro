import { useApi } from "../artisans/artisans";

export const useMetiers = () => useApi("/metiers").liste;