import ar from "../locales/ar.json";
import en from "../locales/en.json";

const LANGUES = {
    fr: { nom: "Français", locale: "fr-FR", dir: "ltr", textes: {} },
    ar: { nom: "العربية", locale: "ar-DZ", dir: "rtl", textes: ar, sur: "من" },
    en: { nom: "English", locale: "en-GB", dir: "ltr", textes: en, sur: "out of" },
};
const choix = localStorage.getItem("langue");
const langue = Object.hasOwn(LANGUES, choix) ? choix : "fr";
const { textes, sur, dir, locale: region } = LANGUES[langue];
const dico = new Map(Object.entries(textes));
export const locale = () => region;

function tr(texte) {
    const cle = texte.trim().replace(/\s+/g, " ");
    if (dico.has(cle)) return texte.replace(texte.trim(), () => dico.get(cle));
    return texte.replace(/★ ([\d.]+) sur 5/, `★ $1 ${sur} 5`);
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
    const liste = document.createElement("select");
    liste.className = "btn2 choix-langue";
    liste.setAttribute("aria-label", "Langue");
    liste.dataset.brut = ""; // les noms de langues ne sont jamais traduits
    for (const [code, { nom }] of Object.entries(LANGUES)) liste.add(new Option(nom, code, false, code === langue));
    liste.onchange = () => { localStorage.setItem("langue", liste.value); location.reload(); };
    document.body.append(liste);
    document.documentElement.lang = langue;
    document.documentElement.dir = dir;
    if (langue === "fr") return;
    const confirmer = window.confirm.bind(window);
    window.confirm = (m) => confirmer(tr(m));
    new MutationObserver((liste) => liste.forEach((m) => (m.type === "childList" ? m.addedNodes.forEach(traduire) : traduire(m.target))))
        .observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRIBUTS });
    traduire(document.body);
}