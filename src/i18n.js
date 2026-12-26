import AR from "./locales/ar.json";

const dico = new Map(Object.entries(AR));
const arabe = localStorage.getItem("langue") === "ar";
export const locale = () => (arabe ? "ar-DZ" : "fr-FR");

function tr(texte) {
    const cle = texte.trim().replace(/\s+/g, " ");
    if (dico.has(cle)) return texte.replace(texte.trim(), () => dico.get(cle));
    return texte.replace(/★ ([\d.]+) sur 5/, "★ $1 من 5");
}

const ATTRIBUTS = ["placeholder", "aria-label", "title", "alt"];
function traduire(n) {
    if (n.nodeType === 3) {
        const p = n.parentElement;
        if (!p || p.closest("[data-brut],script,style,textarea")) return;
        const t = tr(n.nodeValue);
        if (t === n.nodeValue) return;
        // sans attribut value, une option enverrait le texte traduit au serveur
        if (p.tagName === "OPTION" && !p.hasAttribute("value")) p.setAttribute("value", n.nodeValue);
        n.nodeValue = t;
    } else if (n.nodeType === 1) {
        for (const a of ATTRIBUTS) {
            const v = n.getAttribute(a);
            if (v && tr(v) !== v) n.setAttribute(a, tr(v));
        }
        n.childNodes.forEach(traduire);
    }
}

export function demarrerLangue() {
    const bouton = document.createElement("button");
    bouton.textContent = arabe ? "Français" : "العربية";
    bouton.className = "btn2";
    bouton.style.cssText = "position:fixed;bottom:1rem;inset-inline-end:1rem;z-index:50;background:#fff;color:#14213d";
    bouton.onclick = () => { localStorage.setItem("langue", arabe ? "fr" : "ar"); location.reload(); };
    document.body.append(bouton);
    if (!arabe) return;
    document.documentElement.lang = "ar";
    document.documentElement.dir = "rtl";
    const confirmer = window.confirm.bind(window);
    window.confirm = (m) => confirmer(tr(m));
    new MutationObserver((liste) => liste.forEach((m) => (m.type === "childList" ? m.addedNodes.forEach(traduire) : traduire(m.target))))
        .observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRIBUTS });
    traduire(document.body);
}