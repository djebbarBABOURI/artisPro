"""Requêtes métier. Chaque changement de statut tient dans une seule transaction."""
from datetime import datetime, timedelta

from fastapi import HTTPException

from sqlalchemy import delete, func, select, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import aliased

import app.core.config as config
import app.core.db as db
import app.routes.galerie as galerie
DELAI_PRISE = timedelta(days=30)
def creer_demande(client_id, texte, ville, metier, urgence) -> int:
    with db.session() as s, s.begin():
        d = db.Demande(client_id=client_id, texte=texte, ville=ville, metier=metier, urgence=urgence)
        s.add(d)
        s.flush()
        return d.id


def lister_demandes(u: db.User) -> list[dict]:
    D, client, artisan = db.Demande, aliased(db.User), aliased(db.User)
    requete = (select(D.id, D.client_id, D.artisan_id, D.texte, D.ville, D.metier, D.urgence, D.statut,
                      db.RendezVous.date.label("rdv"), db.Avis.note,
                      db.Avis.commentaire.label("avis"), client.nom.label("client"), artisan.nom.label("artisan"))
               .join(client, client.id == D.client_id)
               .outerjoin(artisan, artisan.id == D.artisan_id)
               .outerjoin(db.RendezVous, db.RendezVous.demande_id == D.id)
               .outerjoin(db.Avis, db.Avis.demande_id == D.id)
               .order_by(D.id.desc()))
    if u.role == "client":
        requete = requete.where(D.client_id == u.id)
    elif u.role == "artisan":
        ouvertes = D.statut.in_(("nouvelle", "devis")) & (D.metier == u.metier) & u.actif
        # prises par un autre : toujours visibles si j'ai envoyé un devis, sinon pendant DELAI_PRISE
        repondu = select(db.Devis.demande_id).where(db.Devis.artisan_id == u.id)
        recente = (db.RendezVous.cree_le > func.now() - DELAI_PRISE) & (D.metier == u.metier) & u.actif
        prises = D.statut.in_(("acceptee", "terminee")) & (D.id.in_(repondu) | recente)
        annulees = (D.statut == "annulee") & D.id.in_(repondu)
        requete = requete.where((D.artisan_id == u.id) | ouvertes | prises | annulees)
    elif u.role != "admin":
        return []
    with db.session() as s:
        lignes = [dict(r) for r in s.execute(requete).mappings()]
        V = db.Devis
        offres = s.execute(select(V.id, V.demande_id, V.artisan_id, V.prix, V.detail, db.User.nom.label("artisan"))
                           .join(db.User, db.User.id == V.artisan_id)
                           .where(V.demande_id.in_([x["id"] for x in lignes]), db.User.actif | (V.artisan_id == u.id))
                           .order_by(V.prix)).mappings().all()
    for ligne in lignes:
        siennes = [{**o, "prix": float(o["prix"])} for o in offres if o["demande_id"] == ligne["id"]]
        qui = u.id if u.role == "artisan" else ligne["artisan_id"]
        choisie = next((o for o in siennes if o["artisan_id"] == qui), {})
        if u.role != "artisan" and qui is None and len(siennes) == 1:
            choisie = siennes[0]
        ligne["prix"], ligne["detail"] = choisie.get("prix"), choisie.get("detail")
        ligne["offres"] = siennes if u.role != "artisan" and ligne["statut"] == "devis" else []
        if ligne["rdv"] is not None:  # même format que le champ datetime-local du front
            ligne["rdv"] = ligne["rdv"].astimezone(config.FUSEAU).strftime("%Y-%m-%dT%H:%M")

        if u.role == "artisan":
            if ligne["statut"] in ("nouvelle", "devis"):
                ligne.update(motif="", annulee_par="")
            elif ligne["artisan_id"] != u.id:
                # rien sur le client, le gagnant, le rendez-vous, l'avis ni le motif
                ligne.update(client_id=None, client=None, artisan_id=None, artisan=None,
                             rdv=None, note=None, avis=None, motif="")
                if ligne["statut"] != "annulee":
                    ligne.update(statut="prise", annulee_par="")
    return lignes

def artisans_non_retenus(num) -> list[str]:
    """E-mails des artisans actifs qui ont envoyé un devis sans être choisis."""
    D, V, U = db.Demande, db.Devis, db.User
    with db.session() as s:
        return list(s.scalars(select(U.email).join(V, V.artisan_id == U.id).join(D, D.id == V.demande_id)
                              .where(D.id == num, U.id != D.artisan_id, U.actif)))

def _changer(s, num, *conditions, **valeurs) -> bool:
    """UPDATE conditionnel : PostgreSQL verrouille la ligne, un seul concurrent gagne."""
    D = db.Demande
    return s.scalar(update(D).where(D.id == num, *conditions).values(**valeurs).returning(D.id)) is not None


def envoyer_devis(num, artisan: db.User, prix, detail) -> bool:
    D = db.Demande
    if not artisan.actif:
        return False
    try:
        with db.session() as s, s.begin():
            if not _changer(s, num, D.statut.in_(("nouvelle", "devis")), D.metier == artisan.metier, statut="devis"):
                return False
            s.add(db.Devis(demande_id=num, artisan_id=artisan.id, prix=prix, detail=detail))
    except IntegrityError:  # cet artisan a déjà répondu
        return False
    return True

def modifier_devis(num, artisan: db.User, prix=None, detail="") -> bool:
    """Modifie son devis, ou le retire si prix vaut None, tant que rien n'est accepté."""
    D, V = db.Demande, db.Devis
    if not artisan.actif:
        return False
    with db.session() as s, s.begin():
        # verrouille la demande : le client ne peut pas accepter en même temps
        if not _changer(s, num, D.statut == "devis", statut="devis"):
            return False
        if s.scalar(delete(V).where(V.demande_id == num, V.artisan_id == artisan.id).returning(V.id)) is None:
            return False
        if prix is not None:
            # nouveau numéro : l'ancienne version ne peut plus être acceptée
            s.add(V(demande_id=num, artisan_id=artisan.id, prix=prix, detail=detail))
        elif not s.scalar(select(V.id).where(V.demande_id == num).limit(1)):
            _changer(s, num, statut="nouvelle")
    return True

def accepter(num, client_id, date: datetime, devis_id=None) -> bool:
    D, V = db.Demande, db.Devis
    local = date.astimezone(config.FUSEAU)
    if local <= datetime.now(config.FUSEAU):
        raise HTTPException(422, "Choisissez une date à venir")
    with db.session() as s, s.begin():
        s.execute(select(D.id).where(D.id == num).with_for_update())  # aucun devis ne change pendant le choix
        choix = select(V).where(V.demande_id == num)
        offres = s.scalars(choix.where(V.id == devis_id) if devis_id else choix).all()
        if len(offres) != 1:
            return False
        # verrou sur l'artisan : deux clients ne peuvent pas réserver le même créneau
        artisan = s.scalar(select(db.User).where(db.User.id == offres[0].artisan_id).with_for_update())
        if not artisan.actif:
            return False
        heure = local.strftime("%H:%M")
        if artisan.dispos and not any(c["jour"] == local.weekday() and c["debut"] <= heure < c["fin"] for c in artisan.dispos):
            raise HTTPException(409, "L'artisan n'est pas disponible à cette heure")
        if s.scalar(select(db.RendezVous.id).join(D, D.id == db.RendezVous.demande_id)
                    .where(D.artisan_id == artisan.id, D.statut == "acceptee",
                           db.RendezVous.date > date - timedelta(hours=2), db.RendezVous.date < date + timedelta(hours=2))):
            raise HTTPException(409, "L'artisan a déjà un rendez-vous à ce moment")
        if not _changer(s, num, D.statut == "devis", D.client_id == client_id, statut="acceptee", artisan_id=artisan.id, motif="", annulee_par=""):
             return False
        s.add(db.RendezVous(demande_id=num, date=date))
    return True

def annuler(num, u: db.User, motif="") -> bool:
    """Le client annule sa demande ; l'artisan annule seulement le rendez-vous."""
    D, V, R = db.Demande, db.Devis, db.RendezVous
    motif = motif.strip()
    with db.session() as s, s.begin():
        if u.role == "client":
            if not _changer(s, num, D.client_id == u.id, D.statut.in_(("nouvelle", "devis", "acceptee")),
                            statut="annulee", motif=motif, annulee_par="client"):
                return False
        else:
            if not _changer(s, num, D.artisan_id == u.id, D.statut == "acceptee",
                            statut="nouvelle", artisan_id=None, motif=motif, annulee_par="artisan"):
                return False
            # son devis est retiré ; le client peut choisir parmi les autres
            s.execute(delete(V).where(V.demande_id == num, V.artisan_id == u.id))
            if s.scalar(select(V.id).where(V.demande_id == num).limit(1)):
                _changer(s, num, statut="devis")
        s.execute(delete(R).where(R.demande_id == num))
    return True


def artisans_ayant_repondu(num) -> list[str]:
    V, U = db.Devis, db.User
    with db.session() as s:
        return list(s.scalars(select(U.email).join(V, V.artisan_id == U.id).where(V.demande_id == num, U.actif)))

def terminer(num, artisan_id) -> bool:
    D = db.Demande
    with db.session() as s, s.begin():
        return _changer(s, num, D.statut == "acceptee", D.artisan_id == artisan_id, statut="terminee")


def noter(num, client_id, note, commentaire) -> bool:
    D = db.Demande
    try:
        with db.session() as s, s.begin():
            if not s.scalar(select(D.id).where(D.id == num, D.statut == "terminee", D.client_id == client_id)):
                return False
            s.add(db.Avis(demande_id=num, note=note, commentaire=commentaire))
    except IntegrityError:  # un avis existe déjà
        return False
    return True


def supprimer_demande(num):
    with db.session() as s, s.begin():
        s.execute(delete(db.Demande).where(db.Demande.id == num))


def lister_artisans(metier="", ville="") -> list[dict]:
    U, D = db.User, db.Demande
    note = func.round(func.avg(db.Avis.note), 1)
    requete = (select(U.id, U.nom, U.metier, U.ville, U.description, U.telephone, U.dispos, note.label("note"))
               .outerjoin(D, D.artisan_id == U.id)
               .outerjoin(db.Avis, db.Avis.demande_id == D.id)
               .where(U.role == "artisan", U.actif)
               .group_by(U.id)
               .order_by((func.lower(U.ville) == ville.lower()).desc(), note.desc().nulls_last(), U.nom))
    if metier:
        requete = requete.where(U.metier == metier)
    with db.session() as s:
        liste = [{**r, "note": None if r["note"] is None else float(r["note"])}
                 for r in s.execute(requete).mappings()]

    photos = galerie.photos_de([a["id"] for a in liste])
    avatars = galerie.avatars_de([a["id"] for a in liste])
    return [{**a, "photos": photos.get(a["id"], []), "avatar": avatars.get(a["id"])} for a in liste]
    

def villes_artisans() -> list[str]:
    with db.session() as s:
        return list(s.scalars(select(db.User.ville).where(db.User.role == "artisan", db.User.ville != "").distinct()))


def derniers_avis() -> list[dict]:
    D, client, artisan = db.Demande, aliased(db.User), aliased(db.User)
    requete = (select(db.Avis.demande_id.label("id"), db.Avis.note, db.Avis.commentaire,
                      func.split_part(client.nom, " ", 1).label("client"), artisan.nom.label("artisan"))
               .join(D, D.id == db.Avis.demande_id)
               .join(client, client.id == D.client_id)
               .join(artisan, artisan.id == D.artisan_id)
               .where(db.Avis.commentaire != "")
               .order_by(D.id.desc()).limit(6))
    with db.session() as s:
        return [dict(r) for r in s.execute(requete).mappings()]

