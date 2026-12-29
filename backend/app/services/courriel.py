"""E-mails : envoi en arrière-plan, mot de passe oublié et notifications."""
import logging
import secrets
import smtplib
import ssl
import threading
import time
from datetime import datetime, timedelta, timezone
from email.message import EmailMessage

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import delete, func, select, update

import app.core.auth as auth
import app.core.config as config
import app.core.db as db
import app.services.services as services

journal = logging.getLogger("artispro.courriel")
R = db.Reinitialisation
demandes_recentes: dict[str, list[float]] = {}
apres_reinitialisation = lambda email: None


def envoyer(destinataire, sujet, texte):
    if not config.SMTP_HOST:
        journal.warning("SMTP non configuré : e-mail non envoyé")
        return

    def partir():
        try:
            m = EmailMessage()
            m["From"], m["To"], m["Subject"] = config.SMTP_FROM, destinataire, sujet
            m.set_content(texte)
            with smtplib.SMTP(config.SMTP_HOST, config.SMTP_PORT, timeout=20) as s:
                s.starttls(context=ssl.create_default_context())
                if config.SMTP_USER:
                    s.login(config.SMTP_USER, config.SMTP_PASSWORD)
                s.send_message(m)
        except Exception:
            journal.exception("Échec de l'envoi d'un e-mail")

    threading.Thread(target=partir, daemon=True).start()

def prevenir_annulation(num):
    """Le motif reste dans l'application : aucun texte libre dans les e-mails."""
    with db.session() as s:
        d = s.get(db.Demande, num)
        client = d and s.get(db.User, d.client_id)
    if not d:
        return
    if d.annulee_par == "artisan":
        informer(client.email, num, "L'artisan a annulé le rendez-vous", "ألغى الحرفي الموعد")
    else:
        for email in services.artisans_ayant_repondu(num):
            informer(email, num, "Le client a annulé la demande", "ألغى الزبون الطلب")

def informer(email, num, fr, ar):
    envoyer(email, f"ArtisPro : {fr}", f"{fr} (demande n° {num}).\n{ar}\n\n{config.APP_URL}/app")

def prevenir(num, action):
    """Aucun texte libre dans les e-mails : seulement le numéro de la demande et le lien."""
    messages = {  # action : (destinataire, français, arabe)
        "devis": ("client_id", "Vous avez reçu un devis", "وصلك عرض سعر"),
        "accepter": ("artisan_id", "Un client a accepté votre devis et fixé un rendez-vous", "قبل زبون عرضك وحدد موعدا"),
        "terminer": ("client_id", "Travail terminé : donnez votre avis", "انتهى العمل: قيّم الحرفي"),
        "avis": ("artisan_id", "Un client a publié un avis sur votre travail", "نشر زبون تقييما لعملك"),
        "modifier": ("client_id", "Un devis a été modifié", "تم تعديل عرض سعر"),
        "retirer": ("client_id", "Un devis a été retiré", "تم سحب عرض سعر"),
    }
    if action == "annuler":
        prevenir_annulation(num)
        return
    if action not in messages:
        return
    champ, fr, ar = messages[action]
    with db.session() as s:
        d = s.get(db.Demande, num)
        u = d and s.get(db.User, getattr(d, champ))
    if u:
        informer(u.email, num, fr, ar)
    if action == "accepter":
        for email in services.artisans_non_retenus(num):
            informer(email, num, "Cette demande a été prise par un autre artisan", "حصل حرفي آخر على هذا الطلب")


class Oubli(BaseModel):
    email: str = Field(max_length=100)


class Nouveau(BaseModel):
    jeton: str = Field(max_length=100)
    mdp: str = Field(min_length=8, max_length=100)


router = APIRouter()


@router.post("/mdp-oublie")
def oublie(o: Oubli):
    email = o.email.strip().lower()
    reponse = {"ok": True}  # identique que le compte existe ou non
    recents = [t for t in demandes_recentes.get(email, []) if time.monotonic() - t < 900]
    if len(recents) >= 3:
        return reponse
    demandes_recentes[email] = recents + [time.monotonic()]
    jeton = secrets.token_urlsafe(32)
    with db.session() as s, s.begin():
        u = s.scalar(select(db.User).where(db.User.email == email))
        if not u:
            return reponse
        s.add(R(jeton_hash=auth.empreinte(jeton), user_id=u.id,
                expire_le=datetime.now(timezone.utc) + timedelta(minutes=30)))
    lien = f"{config.APP_URL}/mot-de-passe#jeton={jeton}"
    envoyer(email, "ArtisPro : nouveau mot de passe", f"Lien valable 30 minutes. الرابط صالح 30 دقيقة.\n\n{lien}")
    return reponse


@router.post("/mdp-reinitialiser")
def reinitialiser(n: Nouveau):
    with db.session() as s, s.begin():
        num = s.scalar(delete(R).where(R.jeton_hash == auth.empreinte(n.jeton), R.expire_le > func.now()).returning(R.user_id))
        if num is None:
            raise HTTPException(400, "Lien invalide ou expiré")
        u = s.get(db.User, num)
        s.execute(update(db.User).where(db.User.id == num).values(mdp=db.hacher(n.mdp, u.sel)))
        s.execute(delete(R).where(R.user_id == num))
        s.execute(delete(db.SessionConnexion).where(db.SessionConnexion.user_id == num))
    apres_reinitialisation(u.email)
    return {"ok": True}