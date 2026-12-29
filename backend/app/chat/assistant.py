"""Un tour de conversation : Ollama choisit les outils, le code les valide et les exécute via MCP."""
import json
import logging
import uuid
from datetime import datetime, timedelta, timezone

from fastapi.concurrency import run_in_threadpool

import app.core.db as db
import app.chat.llm as llm
import app.chat.mcp_client as mcp_client
import app.chat.regles as regles
import app.services.services as services
from ml.ml import diagnostiquer

MAX_OUTILS = 4
MAX_HISTORIQUE = 6
VALIDITE = timedelta(minutes=10)
journal = logging.getLogger("artispro.assistant")


class Arret(Exception):
    """Interrompt le tour avec un message pour l'utilisateur."""


class Conversation:
    """État d'une connexion : rien n'est partagé entre deux personnes ni entre deux onglets."""

    def __init__(self, user: db.User, jeton: str):
        self.user, self.jeton = user, jeton
        self.historique: list[dict] = []
        self.attente: dict | None = None  # panne décrite, en attente de la ville

    def noter(self, role, contenu):
        self.historique = (self.historique + [{"role": role, "content": contenu}])[-MAX_HISTORIQUE:]


def enregistrer_action(user_id, outil, arguments) -> dict:
    expire = datetime.now(timezone.utc) + VALIDITE
    action = db.Action(id=uuid.uuid4(), user_id=user_id, outil=outil, arguments=arguments, expire_le=expire)
    with db.session() as s, s.begin():
        s.add(action)
    return {"type": "proposition", "id": str(action.id), "arguments": arguments, "expire_le": expire.isoformat()}


class Tour:
    def __init__(self, conv: Conversation, texte: str, emettre):
        self.conv, self.texte, self.emettre = conv, texte, emettre
        self.diag = diagnostiquer(texte)
        self.nb = self.erreurs = 0
        self.panne = regles.decrit_une_panne(texte, self.diag)
        self.veut = regles.veut_un_artisan(texte)
        self.probleme = texte           # description retenue pour la demande
        self.metier = self.diag["metier"]
        self.ville = ""
        self.fait: dict = {}            # outil -> résultat
        self.proposition = self.ville_requise = self.texte_affiche = False
        self.outils: dict = {}
        self.mcp = None

    def messages_utilisateur(self):
        return [m["content"] for m in self.conv.historique if m["role"] == "user"]

    async def ville_citee(self) -> str:
        """Ville connue (artisans ou profil) écrite par l'utilisateur dans ce message."""
        villes = await run_in_threadpool(services.villes_artisans)
        return next((v for v in [*villes, self.conv.user.ville] if v and regles.cite(v, [self.texte])), "")

    def ville_credible(self, ville: str) -> bool:
        return bool(ville) and (regles.cite(ville, self.messages_utilisateur())
                                or ville.casefold() == self.conv.user.ville.casefold())

    async def executer(self, nom: str, args: dict) -> str:
        """Exécute un appel valide et renvoie ce que le modèle a le droit d'en voir."""
        if nom == "creer_demande":
            if not self.ville_credible(args["ville"]):
                self.ville_requise = True
                self.attente(args["metier"])
                return "Ville inconnue : demande-la à l'utilisateur."
            if self.proposition:
                return "Une demande est déjà proposée."
        elif nom == "chercher_artisans" and args.get("ville") and not self.ville_credible(args["ville"]):
            args = {**args, "ville": ""}  # ville inventée par le modèle

        if self.nb >= MAX_OUTILS:
            return ""
        self.nb += 1
        await self.emettre({"type": "outil", "nom": nom})

        if nom == "creer_demande":  # jamais exécuté ici : seul le bouton Confirmer l'exécute
            evenement = await run_in_threadpool(enregistrer_action, self.conv.user.id, nom, args)
            self.proposition = True
            self.fait[nom] = args
            await self.emettre(evenement)
            return "Demande proposée. L'utilisateur doit la confirmer."

        resultat = await self.mcp.appeler(nom, args)
        self.fait[nom] = resultat
        # Les textes libres (noms, devis, avis...) vont à l'écran, jamais au modèle.
        if nom == "diagnostiquer_probleme":
            self.metier = resultat["metier"] or self.metier
            await self.emettre({"type": "diagnostic", **resultat})
            return json.dumps({"metier": resultat["metier"], "urgence": resultat["urgence"]}, ensure_ascii=False)
        if nom == "chercher_artisans":
            self.metier, self.ville = args["metier"], args.get("ville") or self.ville
            await self.emettre({"type": "artisans", "liste": resultat})
            return f"{len(resultat)} artisan(s) affiché(s) à l'écran. Ne les énumère pas."
        await self.emettre({"type": "demandes", "liste": resultat})
        return f"{len(resultat)} demande(s) affichée(s) à l'écran."

    def attente(self, metier):
        self.conv.attente = {"texte": self.probleme, "metier": metier or self.metier}

    async def diagnostic_auto(self):
        if self.panne and "diagnostiquer_probleme" not in self.fait and self.nb < MAX_OUTILS:
            await self.executer("diagnostiquer_probleme", {"description": self.probleme})

    async def dialoguer(self):
        messages = [{"role": "system", "content": regles.PROMPT}, *self.conv.historique]
        outils = regles.outils_ollama(self.outils)

        async def diffuser(delta):
            self.texte_affiche = True
            await self.emettre({"type": "texte", "delta": delta})

        reponse = ""
        while self.nb < MAX_OUTILS:
            # Après un outil, la réponse finale est composée par le code : on ne diffuse plus le modèle.
            contenu, appels = await llm.discuter(messages, outils, None if self.fait else diffuser)
            if not appels and contenu.lstrip().startswith(("{", "<")):
                appels = [{"function": {"name": "(appel mal formé)"}}]
            if not appels:
                reponse = contenu.strip()
                break
            messages.append({"role": "assistant", "content": contenu, "tool_calls": appels})
            for appel in appels:
                if self.nb >= MAX_OUTILS:
                    break
                nom, args, erreur = regles.valider(appel, self.outils)
                if erreur:
                    self.nb += 1
                    self.erreurs += 1
                    journal.info("appel d'outil refusé : %s", erreur)
                    if self.erreurs > 1:  # un seul nouvel essai
                        raise Arret("Je n'ai pas réussi à traiter votre demande. Reformulez-la, "
                                    "ou utilisez le formulaire ci-dessus.")
                    resultat = f"Erreur : {erreur}. Corrige et recommence."
                else:
                    if nom in ("chercher_artisans", "creer_demande"):
                        await self.diagnostic_auto()
                    resultat = await self.executer(nom, args)
                messages.append({"role": "tool", "tool_name": nom, "content": resultat})
            if self.proposition or self.ville_requise or "mes_demandes" in self.fait:
                break
        return reponse

    async def completer(self):
        """Filet de sécurité : ce qu'un petit modèle oublie, le code le fait."""
        await self.diagnostic_auto()
        if not (self.panne and self.veut and self.metier) or self.proposition or self.nb >= MAX_OUTILS:
            return
        ville = self.ville or await self.ville_citee()
        if "chercher_artisans" not in self.fait:
            await self.executer("chercher_artisans", {"metier": self.metier, "ville": ville})
        if ville and self.nb < MAX_OUTILS and len(self.probleme) >= 8:
            await self.executer("creer_demande", {"texte": self.probleme[:1000], "ville": ville,
                                                  "metier": self.metier})

    def conclure(self, reponse: str) -> str:
        """Phrase finale écrite par le code à partir de ce qui s'est réellement passé."""
        if self.proposition:
            return ("Voici la demande que je propose. Rien n'est envoyé tant que vous n'avez pas "
                    "cliqué sur « Confirmer ».")
        if self.ville_requise:
            return "Dans quelle ville êtes-vous ?"
        artisans = self.fait.get("chercher_artisans")
        if artisans is not None:
            debut = f"Voici les artisans en {self.metier}." if artisans else f"Aucun artisan en {self.metier} pour le moment."
            if self.panne and not self.ville:
                self.attente(self.metier)
                return debut + " Dans quelle ville êtes-vous, pour préparer une demande ?"
            return debut
        if "mes_demandes" in self.fait:
            return "Voici vos demandes." if self.fait["mes_demandes"] else "Vous n'avez aucune demande."
        diag = self.fait.get("diagnostiquer_probleme")
        if diag:
            if not diag["metier"]:
                return "Je n'identifie pas le métier concerné. Pouvez-vous préciser le problème ?"
            self.attente(diag["metier"])
            return (f"C'est probablement un problème de {diag['metier']} ({diag['urgence']}). "
                    "Dans quelle ville êtes-vous, pour que je cherche un artisan ?")
        return reponse or "Je n'ai pas compris. Pouvez-vous reformuler ?"

    async def reprendre(self) -> bool:
        """La personne répond à « Dans quelle ville ? » : on continue sans repasser par le modèle."""
        attente, self.conv.attente = self.conv.attente, None
        if not attente or not attente["metier"] or self.panne or regles.est_un_suivi(self.texte):
            return False
        ville = await self.ville_citee() or regles.ville_repondue(self.texte)
        if not ville:
            return False
        self.panne = self.veut = True
        self.probleme, self.metier, self.ville = attente["texte"], attente["metier"], ville
        self.fait["diagnostiquer_probleme"] = None  # déjà affiché au tour précédent
        return True


async def repondre(conv: Conversation, texte: str, emettre):
    tour = Tour(conv, texte, emettre)
    conv.noter("user", texte)
    if tour.diag["alerte"]:  # alerte gaz / électricité : ml.py, sans attendre ni croire le modèle
        await emettre({"type": "alerte", "texte": tour.diag["alerte"]})
    final = ""
    try:
        async with mcp_client.ouvrir(conv.jeton) as mcp:
            # Les erreurs sont traitées à l'intérieur : en sortant, anyio les emballerait.
            try:
                tour.mcp, tour.outils = mcp, await mcp.lister()
                reponse = "" if await tour.reprendre() else await tour.dialoguer()
                await tour.completer()
                final = tour.conclure(reponse)
                if not (tour.texte_affiche and final == reponse):
                    await emettre({"type": "texte", "delta": ("\n" if tour.texte_affiche else "") + final})
            except (llm.ErreurLLM, Arret) as e:
                final = str(e)
                await emettre({"type": "erreur", "texte": final})
            except mcp_client.ErreurOutil as e:
                journal.warning("outil en échec : %s", e)
                final = "Un outil ArtisPro a échoué. Réessayez dans un instant."
                await emettre({"type": "erreur", "texte": final})
    except Exception:
        journal.exception("échec de l'assistant")
        final = "L'assistant a rencontré une erreur. Réessayez."
        await emettre({"type": "erreur", "texte": final})
    conv.noter("assistant", final)