// Mobile : icône seule (le texte reste lu par les lecteurs d'écran). Dès 640 px : texte seul.
export default function TexteIcone({ icone: Icone, children }) {
    return <>
        <Icone size={20} className="inline shrink-0 sm:hidden" aria-hidden="true" />
        <span className="max-sm:sr-only">{children}</span>
    </>;
}