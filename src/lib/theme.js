import { createElement } from "react";
import { createRoot } from "react-dom/client";
import { Moon, Sun } from "lucide-react";

// Mode clair ou sombre : choix mémorisé, sinon réglage de l'appareil.
export function demarrerTheme() {
    const racine = document.documentElement;
    const bouton = document.createElement("button");
    bouton.className = "bouton-theme btn2 grid place-items-center";
    const icone = createRoot(bouton);
    const appliquer = (theme) => {
        racine.dataset.theme = theme;
        icone.render(createElement(theme === "dark" ? Sun : Moon, { size: 20, "aria-hidden": true }));
        bouton.setAttribute("aria-label", theme === "dark" ? "Mode clair" : "Mode sombre");
    };
    appliquer(localStorage.getItem("theme") ?? (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"));
    bouton.onclick = () => { appliquer(racine.dataset.theme === "dark" ? "light" : "dark"); localStorage.setItem("theme", racine.dataset.theme); };
    document.body.append(bouton);
}