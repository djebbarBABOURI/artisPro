"""Photos des réalisations et statistiques de l'administrateur."""
import uuid

from fastapi import APIRouter, Depends, HTTPException, Request, Response
from sqlalchemy import delete, func, select

import app.core.auth as auth
import app.core.db as db

MAX_OCTETS = 2 * 1024 * 1024
router = APIRouter()
F = db.Photo
A = db.Avatar

def type_image(d: bytes):
    """Le type vient du contenu du fichier, jamais de ce qu'annonce le navigateur."""
    if d.startswith(b"\xff\xd8\xff"):
        return "image/jpeg"
    if d.startswith(b"\x89PNG\r\n\x1a\n"):
        return "image/png"
    if d[:4] == b"RIFF" and d[8:12] == b"WEBP":
        return "image/webp"


def photos_de(ids) -> dict:
    res = {}
    with db.session() as s:
        for p in s.scalars(select(F).where(F.artisan_id.in_(ids)).order_by(F.cree_le)):
            res.setdefault(p.artisan_id, []).append({"id": str(p.id), "titre": p.titre})
    return res

def avatars_de(ids) -> dict:
    with db.session() as s:
        return {u: str(i) for u, i in s.execute(select(A.user_id, A.id).where(A.user_id.in_(ids)))}


async def lire_image(request: Request):
    donnees = b""
    async for morceau in request.stream():
        donnees += morceau
        if len(donnees) > MAX_OCTETS:
            raise HTTPException(413, "Photo trop lourde (2 Mo maximum)")
    genre = type_image(donnees)
    if not genre:
        raise HTTPException(415, "Choisissez une image JPEG, PNG ou WebP")
    return donnees, genre


@router.post("/moi/photo")
async def changer_avatar(request: Request, u=Depends(auth.courant)):
    donnees, genre = await lire_image(request)
    with db.session() as s, s.begin():
        s.execute(delete(A).where(A.user_id == u.id))
        a = A(user_id=u.id, type=genre, donnees=donnees)
        s.add(a)
        s.flush()
        return {"avatar": str(a.id)}


@router.get("/avatars/{num}")
def avatar(num: uuid.UUID):
    with db.session() as s:
        ligne = s.execute(select(A.donnees, A.type).where(A.id == num)).first()
    if not ligne:
        raise HTTPException(404, "Photo introuvable")
    return Response(ligne[0], media_type=ligne[1], headers={"X-Content-Type-Options": "nosniff"})


@router.get("/moi/photos")
def miennes(u=Depends(auth.courant)):
    return photos_de([u.id]).get(u.id, [])


@router.post("/photos")
async def ajouter(request: Request, titre: str = "", u=Depends(auth.courant)):
    if u.role != "artisan":
        raise HTTPException(403, "Réservé aux artisans")
    donnees = b""
    async for morceau in request.stream():
        donnees += morceau
        if len(donnees) > MAX_OCTETS:
            raise HTTPException(413, "Photo trop lourde (2 Mo maximum)")
    genre = type_image(donnees)
    if not genre:
        raise HTTPException(415, "Choisissez une image JPEG, PNG ou WebP")
    with db.session() as s, s.begin():
        if s.scalar(select(func.count()).select_from(F).where(F.artisan_id == u.id)) >= 8:
            raise HTTPException(409, "8 photos maximum : supprimez-en une")
        s.add(F(artisan_id=u.id, titre=titre[:80], type=genre, donnees=donnees))
    return {"ok": True}


@router.get("/photos/{num}")
def voir(num: uuid.UUID):
    with db.session() as s:
        ligne = s.execute(select(F.donnees, F.type).where(F.id == num)).first()
    if not ligne:
        raise HTTPException(404, "Photo introuvable")
    return Response(ligne[0], media_type=ligne[1], headers={"X-Content-Type-Options": "nosniff"})


@router.delete("/photos/{num}")
def retirer(num: uuid.UUID, u=Depends(auth.courant)):
    condition = [F.id == num] + ([] if u.role == "admin" else [F.artisan_id == u.id])
    with db.session() as s, s.begin():
        s.execute(delete(F).where(*condition))
    return {"ok": True}


@router.get("/admin/stats")
def stats(u=Depends(auth.courant)):
    if u.role != "admin":
        raise HTTPException(403, "Réservé à l'administrateur")
    D = db.Demande
    mois = func.to_char(D.cree_le, "YYYY-MM")
    with db.session() as s:
        def compter(colonne, ordre=None, *conditions):
            q = select(colonne, func.count()).where(*conditions).group_by(colonne).order_by(ordre if ordre is not None else func.count().desc())
            return [{"nom": n, "total": t} for n, t in s.execute(q)]
        return {"Demandes par métier": compter(D.metier), "Demandes par ville": compter(D.ville)[:8],
                "Demandes par mois": compter(mois, mois.desc())[:12][::-1],
                "Comptes par rôle": compter(db.User.role)}