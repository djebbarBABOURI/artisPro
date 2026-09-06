// Mode clair ou sombre : choix mémorisé, sinon réglage de l'appareil.
export function demarrerTheme() {
    const racine = document.documentElement;
    const bouton = document.createElement("button");
    bouton.className = "bouton-theme btn2";
    const appliquer = (theme) => {
        racine.dataset.theme = theme;
        bouton.textContent = theme === "dark" ? "☀️" : "🌙";
        bouton.setAttribute("aria-label", theme === "dark" ? "Mode clair" : "Mode sombre");
    };
    appliquer(localStorage.getItem("theme") ?? (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"));
    bouton.onclick = () => { appliquer(racine.dataset.theme === "dark" ? "light" : "dark"); localStorage.setItem("theme", racine.dataset.theme); };
    document.body.append(bouton);
}