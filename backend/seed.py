"""Comptes de démonstration (relançable sans doublons) : python seed.py"""
from sqlalchemy import select

import app.core.db as db

# artisans (nom, identifiant e-mail, "artisan", métier, ville)
COMPTES = [
    ('Administrateur', 'admin', 'admin'),
    ('Ines Bouzid', 'ines.bouzid', 'client'),
    ('Mehdi Amrani', 'mehdi.amrani', 'client'),
    ('Sara Bensalem', 'sara.bensalem', 'client'),
    ('Khalil Merabet', 'khalil.merabet', 'client'),
    ('Lina Kherroubi', 'lina.kherroubi', 'client'),

    ('Amine Boudiaf', 'amine.boudiaf', 'artisan', 'Plomberie', 'Alger'),
    ('Sofiane Kaci', 'sofiane.kaci', 'artisan', 'Plomberie', 'Oran'),
    ('Nabil Ferhat', 'nabil.ferhat', 'artisan', 'Plomberie', 'Tlemcen'),
    ('Karim Meziane', 'karim.meziane', 'artisan', 'Plomberie', 'Annaba'),
    ('Bilal Saidi', 'bilal.saidi', 'artisan', 'Plomberie', 'Bouira'),
    ('Walid Ait Ali', 'walid.aitali', 'artisan', 'Plomberie', 'Blida'),
    ('Reda Bensalem', 'reda.bensalem', 'artisan', 'Plomberie', 'Jijel'),
    ('Anis Mokrani', 'anis.mokrani', 'artisan', 'Plomberie', 'Batna'),

    # Electricité
    ('Omar Bekkouche', 'omar.bekkouche', 'artisan', 'Electricité', 'Bejaia'),
    ('Adel Hamidi', 'adel.hamidi', 'artisan', 'Electricité', 'Alger'),
    ('Mehdi Zerrouki', 'mehdi.zerrouki', 'artisan', 'Electricité', 'Sétif'),
    ('Ilyes Bouzid', 'ilyes.bouzid', 'artisan', 'Electricité', 'Oran'),
    ('Amar Gherbi', 'amar.gherbi', 'artisan', 'Electricité', 'Skikda'),
    ('Fares Azzouz', 'fares.azzouz', 'artisan', 'Electricité', 'Tizi Ouzou'),
    ('Sami Benali', 'sami.benali', 'artisan', 'Electricité', 'Médéa'),
    ('Kamel Djouadi', 'kamel.djouadi', 'artisan', 'Electricité', 'Biskra'),

    # Chauffage
    ('Tarek Boukhalfa', 'tarek.boukhalfa', 'artisan', 'Chauffage', 'Constantine'),
    ('Lotfi Chergui', 'lotfi.chergui', 'artisan', 'Chauffage', 'Alger'),
    ('Djamel Aouadi', 'djamel.aouadi', 'artisan', 'Chauffage', 'Batna'),
    ('Mounir Gacem', 'mounir.gacem', 'artisan', 'Chauffage', 'Blida'),
    ('Aymen Boulahya', 'aymen.boulahya', 'artisan', 'Chauffage', 'Tlemcen'),
    ('Youcef Benamar', 'youcef.benamar', 'artisan', 'Chauffage', 'Annaba'),
    ('Riad Khelifi', 'riad.khelifi', 'artisan', 'Chauffage', 'Bordj Bou Arreridj'),
    ('Hichem Taleb', 'hichem.taleb', 'artisan', 'Chauffage', 'Boumerdes'),

    # Peinture
    ('Abderrahmane Saad', 'abderrahmane.saad', 'artisan', 'Peinture', 'Oran'),
    ('Salah Eddine Benaissa', 'salah.benaissa', 'artisan', 'Peinture', 'Alger'),
    ('Chakib Merabet', 'chakib.merabet', 'artisan', 'Peinture', 'Bejaia'),
    ('Noureddine Khelal', 'noureddine.khelal', 'artisan', 'Peinture', 'Jijel'),
    ('Mazen Boudjemaa', 'mazen.boudjemaa', 'artisan', 'Peinture', 'Sétif'),
    ('Rafik Bouziane', 'rafik.bouziane', 'artisan', 'Peinture', 'Tizi Ouzou'),
    ('Zinedine Haddadi', 'zinedine.haddadi', 'artisan', 'Peinture', 'Mostaganem'),
    ('Amir Belkadi', 'amir.belkadi', 'artisan', 'Peinture', 'Chlef'),

    # Menuiserie
    ('Brahim Oukil', 'brahim.oukil', 'artisan', 'Menuiserie', 'Alger'),
    ('Khaled Boudjemil', 'khaled.boudjemil', 'artisan', 'Menuiserie', 'Oran'),
    ('Nassim Aissani', 'nassim.aissani', 'artisan', 'Menuiserie', 'Bejaia'),
    ('Abdelkader Messaoudi', 'abdelkader.messaoudi', 'artisan', 'Menuiserie', 'Tlemcen'),
    ('Sofiane Benaouda', 'sofiane.benaouda', 'artisan', 'Menuiserie', 'Annaba'),
    ('Ramy Bouzidi', 'ramy.bouzidi', 'artisan', 'Menuiserie', 'Bouira'),
    ('Mustapha Boudraa', 'mustapha.boudraa', 'artisan', 'Menuiserie', 'Mila'),
    ('Arezki Ait Hamou', 'arezki.aithamou', 'artisan', 'Menuiserie', 'Tizi Ouzou'),

    # Maçonnerie
    ('Abdelhak Belhadj', 'abdelhak.belhadj', 'artisan', 'Maçonnerie', 'Alger'),
    ('Khalil Benyahia', 'khalil.benyahia', 'artisan', 'Maçonnerie', 'Constantine'),
    ('Mohamed Amine Lounis', 'amine.lounis', 'artisan', 'Maçonnerie', 'Oran'),
    ('Rachid Boudia', 'rachid.boudia', 'artisan', 'Maçonnerie', 'Sétif'),
    ('Fouad Kherbache', 'fouad.kherbache', 'artisan', 'Maçonnerie', 'Batna'),
    ('Said Belkacem', 'said.belkacem', 'artisan', 'Maçonnerie', 'Blida'),
    ('Yanis Bensaci', 'yanis.bensaci', 'artisan', 'Maçonnerie', 'Djelfa'),
    ('Abdelaziz Hamzaoui', 'abdelaziz.hamzaoui', 'artisan', 'Maçonnerie', 'Biskra'),

    # Jardinage
    ('Mehdi Azzoug', 'mehdi.azzoug', 'artisan', 'Jardinage', 'Bejaia'),
    ('Nacer Boukhelifa', 'nacer.boukhelifa', 'artisan', 'Jardinage', 'Alger'),
    ('Amine Ghezali', 'amine.ghezali', 'artisan', 'Jardinage', 'Oran'),
    ('Farouk Boudina', 'farouk.boudina', 'artisan', 'Jardinage', 'Annaba'),
    ('Yacine Belkadi', 'yacine.belkadi', 'artisan', 'Jardinage', 'Tizi Ouzou'),
    ('Samy Kherroubi', 'samy.kherroubi', 'artisan', 'Jardinage', 'Blida'),
    ('Abdelkrim Bensari', 'abdelkrim.bensari', 'artisan', 'Jardinage', 'Médéa'),
    ('Rayan Ouhadj', 'rayan.ouhadj', 'artisan', 'Jardinage', 'Boumerdes'),
]



def semer() -> int:
    ajoutes = 0
    with db.session() as s, s.begin():
        for nom, identifiant, *reste in COMPTES:
            email = f"{identifiant}@artispro.dz"
            ancien = s.scalar(select(db.User).where(db.User.email == f"{identifiant}@" + bytes.fromhex("66697869742e647a").decode()))
            ancien = ancien or s.scalar(select(db.User).where(db.User.email == f"{identifiant}@" + bytes.fromhex("6d61616c656d2e647a").decode()))
            if ancien:  # ancien compte de démonstration : renommé, son historique est conservé
                ancien.nom, ancien.email = nom, email
            elif not s.scalar(select(db.User.id).where(db.User.email == email)):
                s.add(db.nouvel_utilisateur(nom, email, "demo1234", *reste))
                ajoutes += 1
    return ajoutes


if __name__ == "__main__":
    print(f"{semer()} compte(s) ajouté(s). Mot de passe : demo1234")