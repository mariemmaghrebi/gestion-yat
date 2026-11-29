const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json()); 

mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/polina_db')
  .then(() => console.log('✅ Connecté à MongoDB'))
  .catch(err => console.error('❌ Erreur:', err));
// --- SCHEMA DE L'HISTORIQUE ---
const historiqueSchema = new mongoose.Schema({
  date: { type: String, required: true },
  montant: { type: Number, required: true },
  type: { type: String, required: true }, // 'creation', 'present', 'absent', 'inactif', 'prime', 'honoraire'
  description: { type: String, default: '' }
});

// --- SCHEMA DE LA TRANSACTION ---
const transactionSchema = new mongoose.Schema({
  numeroTransaction: { type: String, required: true, unique: true }, 
  type: { type: String, required: true, enum: ['Virement', 'Espéce'] },
  date: { type: String, required: true },
  montant: { type: Number, required: true },
  justificatif: { type: String, default: '' },
  dateCreation: { type: Date, default: Date.now }
});
const Transaction = mongoose.model('Transaction', transactionSchema);

// --- FONCTION DATE ---
function getDateDuJourFormattee() {
  const date = new Date();
  const jour = String(date.getDate()).padStart(2, '0');
  const mois = String(date.getMonth() + 1).padStart(2, '0');
  const annee = date.getFullYear();
  return `${annee}-${mois}-${jour}`;
}

// --- SCHEMA DE LA CHARGE ---
const chargeSchema = new mongoose.Schema({
  date: { type: String, required: true },
  type: { type: String, required: true },
  montant: { type: Number, required: true }
});

// --- SCHEMA DU JOUR DE TRAVAIL ---
const jourTravailSchema = new mongoose.Schema({
  date: { type: String, required: true },
  centre: { type: String, required: true },
  montant: { type: Number, required: true }
});

// --- SCHEMA DU VEHICULE ---
const vehiculeSchema = new mongoose.Schema({
  numeroSerie: { type: String, required: true },
  marque: { type: String, default: 'Véhicule' }, 
  depense: { type: Number, default: 0 },
  dateAjout: { type: String, required: true },
  statut: { type: String, default: 'Actif' },
  charges: [chargeSchema],
  joursTravail: [jourTravailSchema]
});
const Vehicule = mongoose.model('Vehicule', vehiculeSchema);

// --- COMPTEUR DE FACTURES ---
const compteurSchema = new mongoose.Schema({
  _id: { type: String, required: true },
  sequence: { type: Number, default: 0 }
});
const Compteur = mongoose.model('Compteur', compteurSchema);

// --- CONFIGURATION MULTER ---
const storage = multer.diskStorage({
  destination: function (req, file, cb) { cb(null, 'uploads/'); },
  filename: function (req, file, cb) { cb(null, Date.now() + path.extname(file.originalname)); }
});
const upload = multer({ storage: storage });
app.use('/uploads', express.static('uploads'));

// --- SCHEMA DE LA FACTURE ---
const factureSchema = new mongoose.Schema({
  numeroFacture: { type: String, required: true, unique: true },
  date: { type: String, required: true },
  centre: { type: String, required: true },
  montant: { type: Number, required: true },
  justificatif: { type: String, default: '' },
  dateCreation: { type: Date, default: Date.now }
});
const Facture = mongoose.model('Facture', factureSchema);

// --- SCHEMA DE L'OUVRIER ---
const ouvrierSchema = new mongoose.Schema({
  nom: { type: String, required: true },
  cin: { type: String, required: true },
  tel: { type: String, required: true },
  prixJournalier: { type: Number, required: true },
  joursTravailles: { type: Number, default: 0 },
  joursNonTravailles: { type: Number, default: 0 },
  soldeDonne: { type: Number, default: 0 },
  soldeTotal: { type: Number, default: 0 },
  statut: { type: String, default: 'actif' },
  dateDernierPointage: { type: String, default: '' },
  statutJour: { type: String, default: '' },
  historique: [historiqueSchema] 
});
const Ouvrier = mongoose.model('Ouvrier', ouvrierSchema);

// --- SCHEMA UTILISATEUR ---
const utilisateurSchema = new mongoose.Schema({
  username: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  role: { type: String, required: true, enum: ['admin', 'super_admin'] }
});
const Utilisateur = mongoose.model('Utilisateur', utilisateurSchema);

// --- SCHEMA DU CENTRE ---
const centreSchema = new mongoose.Schema({
  nom: { type: String, required: true },
  dateCreation: { type: Date, default: Date.now }
});
const Centre = mongoose.model('Centre', centreSchema);

// ==========================================
// ROUTES OUVRIERS
// ==========================================

app.post('/api/ouvriers', async (req, res) => {
  try {
    const dateDuJour = getDateDuJourFormattee();
    const nouvelOuvrier = new Ouvrier({
      ...req.body,
      historique: [{ date: dateDuJour, montant: 0, type: 'creation', description: 'Création du profil' }]
    });
    await nouvelOuvrier.save();
    res.status(201).json(nouvelOuvrier);
  } catch (error) {
    res.status(400).json({ message: "Erreur lors de l'ajout", error });
  }
});

app.put('/api/ouvriers/:id', async (req, res) => {
  try {
    const action = req.body.action; 
    const dateDuJour = getDateDuJourFormattee();
    const datePointage = req.body.datePointage || dateDuJour; 

    const ouvrier = await Ouvrier.findById(req.params.id);
    if (!ouvrier) return res.status(404).json({ message: "Ouvrier non trouvé" });

    let nouvelHistorique = null;

    if (action === 'present') {
      // VÉRIFICATION DOUBLON UNIQUEMENT POUR LA PRÉSENCE
      const dejaPointe = ouvrier.historique.find(
        h => h.date === datePointage && (h.type === 'present' || h.type === 'absent')
      );
      if (dejaPointe) {
        return res.status(400).json({ 
          message: `Erreur : L'ouvrier est déjà marqué comme "${dejaPointe.type}" pour la date du ${datePointage}.` 
        });
      }

      const centreNom = req.body.centre || 'Centre inconnu';
      nouvelHistorique = { 
        date: datePointage, 
        montant: req.body.prixJournalier, 
        type: 'present', 
        description: `Présence au centre : ${centreNom}` 
      };
      ouvrier.joursTravailles += 1;
      ouvrier.soldeTotal += req.body.prixJournalier;
      
      if (datePointage === dateDuJour) {
        ouvrier.dateDernierPointage = dateDuJour; 
        ouvrier.statutJour = 'present';
      }
    } 
    else if (action === 'absent') {
      // VÉRIFICATION DOUBLON UNIQUEMENT POUR L'ABSENCE
      const dejaPointe = ouvrier.historique.find(
        h => h.date === datePointage && (h.type === 'present' || h.type === 'absent')
      );
      if (dejaPointe) {
        return res.status(400).json({ 
          message: `Erreur : L'ouvrier est déjà marqué comme "${dejaPointe.type}" pour la date du ${datePointage}.` 
        });
      }

      nouvelHistorique = { 
        date: datePointage, 
        montant: 0, 
        type: 'absent', 
        description: 'Journée d\'absence' 
      };
      ouvrier.joursNonTravailles += 1;
      
      if (datePointage === dateDuJour) {
        ouvrier.dateDernierPointage = dateDuJour;
        ouvrier.statutJour = 'absent';
      }
    } 
    else if (action === 'prime') {
      nouvelHistorique = { 
        date: dateDuJour, 
        montant: req.body.montantPrime, 
        type: 'prime', 
        description: req.body.descriptionPrime || 'Prime' 
      };
      ouvrier.soldeTotal += req.body.montantPrime;
    } 
    else if (action === 'honoraire') {
      const datePaiement = req.body.dateHonoraire || dateDuJour;
      const montantPaiement = Number(req.body.montantHonoraire) || ouvrier.prixJournalier;

      if (montantPaiement <= 0) {
        return res.status(400).json({ message: "Le montant doit être supérieur à 0." });
      }

      nouvelHistorique = { 
        date: datePaiement, 
        montant: montantPaiement, 
        type: 'honoraire', 
        description: 'Honoraire payé' 
      };
      ouvrier.soldeDonne += montantPaiement;
    }
    else if (action === 'inactif' || action === 'actif') {
      // NOUVEAU : Enregistrement du changement de statut dans l'historique
      const nouveauStatut = action; // 'inactif' ou 'actif'
      
      nouvelHistorique = { 
        date: dateDuJour, 
        montant: 0, 
        type: nouveauStatut, 
        description: `Passage en ${nouveauStatut}` 
      };
      
      ouvrier.statut = nouveauStatut;
    }
    else {
      // Modifications classiques (nom, cin, tel, prixJournalier)
      if (req.body.nom) ouvrier.nom = req.body.nom;
      if (req.body.cin) ouvrier.cin = req.body.cin;
      if (req.body.tel) ouvrier.tel = req.body.tel;
      if (req.body.prixJournalier) ouvrier.prixJournalier = req.body.prixJournalier;
      // Le statut n'est plus modifié ici, il est géré ci-dessus
    }

    if (nouvelHistorique) {
      ouvrier.historique.push(nouvelHistorique);
    }

    await ouvrier.save();
    res.json(ouvrier);

  } catch (error) {
    console.error(error);
    res.status(400).json({ message: "Erreur de mise à jour", error });
  }
});
app.get('/api/ouvriers/:id', async (req, res) => {
  try {
    const ouvrier = await Ouvrier.findById(req.params.id);
    res.json(ouvrier);
  } catch (error) {
    res.status(500).json({ message: "Erreur", error });
  }
});

app.get('/api/ouvriers', async (req, res) => {
  try {
    const dateDuJour = getDateDuJourFormattee();    
    let ouvriers = await Ouvrier.find().sort({ _id: -1 });

    for (let ouvrier of ouvriers) {
      if (ouvrier.dateDernierPointage !== dateDuJour && ouvrier.statutJour !== '') {
        ouvrier.statutJour = '';
        await ouvrier.save();
      }
    }
    res.json(ouvriers);
  } catch (error) {
    res.status(500).json({ message: "Erreur", error });
  }
});

// ==========================================
// ROUTES FACTURES
// ==========================================

app.post('/api/factures', upload.single('justificatif'), async (req, res) => {
  try {
    const dateFacture = req.body.date;
    const idCompteur = `facture_${dateFacture}`;

    let compteur = await Compteur.findById(idCompteur);
    if (!compteur) {
      compteur = new Compteur({ _id: idCompteur, sequence: 0 });
    }

    compteur.sequence += 1;
    await compteur.save();

    const numeroFacture = `FYA-${dateFacture}-${String(compteur.sequence).padStart(3, '0')}`;

    let cheminJustificatif = '';
    if (req.file) {
      cheminJustificatif = `/uploads/${req.file.filename}`;
    }

    const nouvelleFacture = new Facture({
      numeroFacture,
      date: req.body.date,
      centre: req.body.centre,
      montant: Number(req.body.montant),
      justificatif: cheminJustificatif
    });

    await nouvelleFacture.save();
    res.status(201).json(nouvelleFacture);
  } catch (error) {
    console.error(error);
    res.status(400).json({ message: "Erreur lors de la création de la facture", error });
  }
});

app.get('/api/factures', async (req, res) => {
  try {
    const factures = await Facture.find().sort({ _id: -1 }); 
    res.json(factures);
  } catch (error) {
    res.status(500).json({ message: "Erreur", error });
  }
});

app.delete('/api/factures/:id', async (req, res) => {
  try {
    await Facture.findByIdAndDelete(req.params.id);
    res.json({ message: "Facture supprimée" });
  } catch (error) {
    res.status(500).json({ message: "Erreur", error });
  }
});

app.put('/api/factures/:id', upload.single('justificatif'), async (req, res) => {
  try {
    const facture = await Facture.findById(req.params.id);
    if (!facture) return res.status(404).json({ message: "Facture non trouvée" });

    facture.date = req.body.date || facture.date;
    facture.centre = req.body.centre || facture.centre;
    facture.montant = req.body.montant ? Number(req.body.montant) : facture.montant;

    if (req.file) {
      facture.justificatif = `/uploads/${req.file.filename}`;
    }

    await facture.save();
    res.json(facture);
  } catch (error) {
    console.error(error);
    res.status(400).json({ message: "Erreur de modification", error });
  }
});

// ==========================================
// ROUTES TRANSACTIONS
// ==========================================

app.post('/api/transactions', upload.single('justificatif'), async (req, res) => {
  try {
    const dateDuJour = getDateDuJourFormattee();
    const idCompteur = `transaction_${dateDuJour}`;

    let compteur = await Compteur.findById(idCompteur);
    if (!compteur) {
      compteur = new Compteur({ _id: idCompteur, sequence: 0 });
    }

    compteur.sequence += 1;
    await compteur.save();

    const numeroTransaction = `TYA-${dateDuJour}-${String(compteur.sequence).padStart(3, '0')}`;

    let cheminJustificatif = '';
    if (req.file) {
      cheminJustificatif = `/uploads/${req.file.filename}`;
    }

    const nouvelleTransaction = new Transaction({
      numeroTransaction,
      type: req.body.type,
      date: req.body.date,
      montant: Number(req.body.montant),
      justificatif: cheminJustificatif
    });

    await nouvelleTransaction.save();
    res.status(201).json(nouvelleTransaction);
  } catch (error) {
    console.error(error);
    res.status(400).json({ message: "Erreur lors de l'ajout", error });
  }
});

app.get('/api/transactions', async (req, res) => {
  try {
    const transactions = await Transaction.find().sort({ dateCreation: 1 });
    res.json(transactions);
  } catch (error) {
    res.status(500).json({ message: "Erreur", error });
  }
});

app.delete('/api/transactions/:id', async (req, res) => {
  try {
    await Transaction.findByIdAndDelete(req.params.id);
    res.json({ message: "Transaction supprimée" });
  } catch (error) {
    res.status(500).json({ message: "Erreur", error });
  }
});

app.put('/api/transactions/:id', upload.single('justificatif'), async (req, res) => {
  try {
    const transaction = await Transaction.findById(req.params.id);
    if (!transaction) return res.status(404).json({ message: "Transaction non trouvée" });

    transaction.type = req.body.type || transaction.type;
    transaction.date = req.body.date || transaction.date;
    transaction.montant = req.body.montant ? Number(req.body.montant) : transaction.montant;

    if (req.file) {
      transaction.justificatif = `/uploads/${req.file.filename}`;
    }

    await transaction.save();
    res.json(transaction);
  } catch (error) {
    res.status(400).json({ message: "Erreur de modification", error });
  }
});

// ==========================================
// ROUTES VEHICULES
// ==========================================

app.post('/api/vehicules', async (req, res) => {
  try {
    const dateDuJour = getDateDuJourFormattee();
    const nouveauVehicule = new Vehicule({
      numeroSerie: req.body.numeroSerie,
      marque: req.body.marque,
      dateAjout: dateDuJour,
      depense: 0,
      statut: 'Actif',
      charges: []
    });
    await nouveauVehicule.save();
    res.status(201).json(nouveauVehicule);
  } catch (error) {
    res.status(400).json({ message: "Erreur", error });
  }
});

app.get('/api/vehicules', async (req, res) => {
  try {
    const vehicules = await Vehicule.find().sort({ dateAjout: -1 });
    res.json(vehicules);
  } catch (error) {
    res.status(500).json({ message: "Erreur", error });
  }
});

app.put('/api/vehicules/:id', async (req, res) => {
  try {
    const vehicule = await Vehicule.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json(vehicule);
  } catch (error) {
    res.status(400).json({ message: "Erreur", error });
  }
});

// Charges
app.put('/api/vehicules/:id/charges', async (req, res) => {
  try {
    const vehicule = await Vehicule.findById(req.params.id);
    if (!vehicule) return res.status(404).json({ message: "Véhicule non trouvé" });

    const nouvelleCharge = {
      date: req.body.date,
      type: req.body.type,
    
      montant: Number(req.body.montant)
    };

    vehicule.charges.push(nouvelleCharge);
    vehicule.depense = vehicule.charges.reduce((acc, c) => acc + c.montant, 0);
    await vehicule.save();
    res.json(vehicule);
  } catch (error) {
    res.status(400).json({ message: "Erreur", error });
  }
});

app.put('/api/vehicules/:id/charges/:chargeId', async (req, res) => {
  try {
    const vehicule = await Vehicule.findById(req.params.id);
    const charge = vehicule.charges.id(req.params.chargeId);
    
    if (charge) {
      charge.date = req.body.date;
      charge.type = req.body.type;
    
      charge.montant = Number(req.body.montant);
      vehicule.depense = vehicule.charges.reduce((acc, c) => acc + c.montant, 0);
      await vehicule.save();
    }
    res.json(vehicule);
  } catch (error) {
    res.status(400).json({ message: "Erreur", error });
  }
});

app.delete('/api/vehicules/:id/charges/:chargeId', async (req, res) => {
  try {
    const vehicule = await Vehicule.findById(req.params.id);
    vehicule.charges.pull(req.params.chargeId);
    vehicule.depense = vehicule.charges.reduce((acc, c) => acc + c.montant, 0);
    await vehicule.save();
    res.json(vehicule);
  } catch (error) {
    res.status(400).json({ message: "Erreur", error });
  }
});

// Jours de travail
app.put('/api/vehicules/:id/jours', async (req, res) => {
  try {
    const vehicule = await Vehicule.findById(req.params.id);
    if (!vehicule) return res.status(404).json({ message: "Véhicule non trouvé" });

    const nouveauJour = {
      date: req.body.date,
      centre: req.body.centre,
      montant: Number(req.body.montant)
    };

    vehicule.joursTravail.push(nouveauJour);
    await vehicule.save();
    res.json(vehicule);
  } catch (error) {
    res.status(400).json({ message: "Erreur", error });
  }
});

app.put('/api/vehicules/:id/jours/:jourId', async (req, res) => {
  try {
    const vehicule = await Vehicule.findById(req.params.id);
    const jour = vehicule.joursTravail.id(req.params.jourId);
    if (jour) {
      jour.date = req.body.date;
      jour.centre = req.body.centre;
      jour.montant = Number(req.body.montant);
      await vehicule.save();
    }
    res.json(vehicule);
  } catch (error) {
    res.status(400).json({ message: "Erreur", error });
  }
});

app.delete('/api/vehicules/:id/jours/:jourId', async (req, res) => {
  try {
    const vehicule = await Vehicule.findById(req.params.id);
    vehicule.joursTravail.pull(req.params.jourId);
    await vehicule.save();
    res.json(vehicule);
  } catch (error) {
    res.status(400).json({ message: "Erreur", error });
  }
});

// ==========================================
// AUTRES ROUTES
// ==========================================

app.get('/api/banque', async (req, res) => {
  try {
    const factures = await Facture.find();
    const transactions = await Transaction.find();
    const ouvriers = await Ouvrier.find();
    const vehicules = await Vehicule.find();

    let mouvements = [];

    factures.forEach(f => {
      mouvements.push({ date: f.date, type: 'Facture', description: `Facture ${f.numeroFacture} - ${f.centre}`, montant: f.montant, id: f._id });
    });

    transactions.forEach(t => {
      mouvements.push({ date: t.date, type: 'Transaction', description: `Paiement par ${t.type}`, montant: t.montant, id: t._id });
    });

    ouvriers.forEach(o => {
      o.historique.forEach(h => {
        if (h.type === 'honoraire' || h.type === 'prime') {
          mouvements.push({ date: h.date, type: 'Paiement Ouvrier', description: `${o.nom} - ${h.description}`, montant: h.montant, id: h._id });
        }
      });
    });

    vehicules.forEach(v => {
      v.charges.forEach(c => {
        mouvements.push({ date: c.date, type: 'Charge Véhicule', description: `${v.marque} (${v.numeroSerie}) `, montant: c.montant, id: c._id });
      });
    });

    mouvements.sort((a, b) => a.date.localeCompare(b.date));
    res.json(mouvements);
  } catch (error) {
    res.status(500).json({ message: "Erreur", error });
  }
});

app.get('/api/historique-ouvriers', async (req, res) => {
  try {
    const ouvriers = await Ouvrier.find();
    let historiqueGlobal = [];

    ouvriers.forEach(o => {
      o.historique.forEach(h => {
        if (h.type === 'present' || h.type === 'absent') {
          let centre = '-';
          if (h.type === 'present' && h.description.includes(':')) {
            centre = h.description.split(':')[1].trim();
          }
          historiqueGlobal.push({ 
            id: h._id, 
            date: h.date, 
            statut: h.type, 
            nomOuvrier: o.nom, 
            cin: o.cin, 
            centre: centre,
            montant: h.montant // <-- AJOUT DU MONTANT
          });
        }
      });
    });

    historiqueGlobal.sort((a, b) => b.date.localeCompare(a.date));
    res.json(historiqueGlobal);
  } catch (error) {
    res.status(500).json({ message: "Erreur", error });
  }
});
app.get('/api/historique-centres', async (req, res) => {
  try {
    const ouvriers = await Ouvrier.find();
    const vehicules = await Vehicule.find();
    const factures = await Facture.find(); // <-- On récupère les factures
    let historiqueCentres = [];

    // 1. Présences des ouvriers
    ouvriers.forEach(o => {
      o.historique.forEach(h => {
        if (h.type === 'present' && h.description.includes(':')) {
          const centre = h.description.split(':')[1].trim();
          historiqueCentres.push({
            date: h.date,
            centre: centre,
            type: 'Ouvrier',
            nom: o.nom,
            montant: h.montant
          });
        }
      });
    });

    // 2. Jours de travail des véhicules
    vehicules.forEach(v => {
      v.joursTravail.forEach(j => {
        historiqueCentres.push({
          date: j.date,
          centre: j.centre,
          type: 'Véhicule',
          nom: `${v.marque} (${v.numeroSerie})`,
          montant: j.montant
        });
      });
    });

    // 3. Factures
    factures.forEach(f => {
      historiqueCentres.push({
        date: f.date,
        centre: f.centre,
        type: 'Facture',
        nom: f.numeroFacture, // ou f.description si vous préférez
        montant: f.montant
      });
    });

    // Tri par date décroissante
    historiqueCentres.sort((a, b) => b.date.localeCompare(a.date));
    res.json(historiqueCentres);
  } catch (error) {
    res.status(500).json({ message: "Erreur", error });
  }
});
app.get('/api/setup-accounts', async (req, res) => {
  try {
    const adminExiste = await Utilisateur.findOne({ username: 'youssef' });
    if (adminExiste) return res.status(400).json({ message: "Les comptes existent déjà." });
    const hashAdmin = await bcrypt.hash('youssef123', 10);
    const hashSuperAdmin = await bcrypt.hash('majdi123', 10);
    await Utilisateur.create([
      { username: 'youssef', password: hashAdmin, role: 'admin' },
      { username: 'majdi', password: hashSuperAdmin, role: 'super_admin' }
    ]);
    res.json({ message: "Comptes créés avec succès !" });
  } catch (error) {
    res.status(500).json({ message: "Erreur", error });
  }
});

app.post('/api/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    const user = await Utilisateur.findOne({ username });
    if (!user) return res.status(400).json({ message: "Identifiants incorrects." });
    const motDePasseValide = await bcrypt.compare(password, user.password);
    if (!motDePasseValide) return res.status(400).json({ message: "Identifiants incorrects." });
    const token = jwt.sign({ id: user._id, role: user.role }, 'VOTRE_CLE_SECRETE_SUPER_SECURISEE', { expiresIn: '1d' });
    res.json({ token, role: user.role, username: user.username });
  } catch (error) {
    res.status(500).json({ message: "Erreur", error });
  }
});

// Centres
app.post('/api/centres', async (req, res) => {
  try {
    const nouveauCentre = new Centre({ nom: req.body.nom });
    await nouveauCentre.save();
    res.status(201).json(nouveauCentre);
  } catch (error) {
    res.status(400).json({ message: "Erreur", error });
  }
});

app.get('/api/centres', async (req, res) => {
  try {
    const centres = await Centre.find().sort({ dateCreation: -1 });
    res.json(centres);
  } catch (error) {
    res.status(500).json({ message: "Erreur", error });
  }
});

app.put('/api/centres/:id', async (req, res) => {
  try {
    const centre = await Centre.findByIdAndUpdate(req.params.id, { nom: req.body.nom }, { new: true });
    res.json(centre);
  } catch (error) {
    res.status(400).json({ message: "Erreur", error });
  }
});

app.delete('/api/centres/:id', async (req, res) => {
  try {
    await Centre.findByIdAndDelete(req.params.id);
    res.json({ message: "Centre supprimé" });
  } catch (error) {
    res.status(500).json({ message: "Erreur", error });
  }
});

app.listen(PORT, () => console.log(`🚀 Backend sur le port ${PORT}`));