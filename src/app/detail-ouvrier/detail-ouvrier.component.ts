import { Component, OnInit } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
@Component({
  selector: 'app-detail-ouvrier',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule],
  templateUrl: './detail-ouvrier.component.html',
  styleUrl: './detail-ouvrier.component.css'
})
export class DetailOuvrierComponent implements OnInit {
  ouvrier: any = null;
  apiUrl = 'https://backend-gestion-yat.onrender.com/api/ouvriers';
  
  // Modales
  afficherModalePrime: boolean = false;
  montantPrime: number | null = null;
  descriptionPrime: string = '';

  afficherModaleHonoraire: boolean = false;
  montantHonoraire: number | null = null;
  dateHonoraire: string = '';

  afficherModaleModif: boolean = false;
  ouvrierEnModification: any = null;

  // --- NOUVEAUX FILTRES ---
  filtreType: string = 'Tous';
  filtreDate: string = '';
    // Modale Export PDF
  afficherModaleExport: boolean = false;
  dateDebutExport: string = '';
  dateFinExport: string = '';

  constructor(private http: HttpClient, private route: ActivatedRoute) { }

  ngOnInit() {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.chargerDetails(id);
    }
  }

  chargerDetails(id: string) {
    this.http.get(`${this.apiUrl}/${id}`).subscribe(data => {
      this.ouvrier = data;
    });
  }

  // --- LOGIQUE DE FILTRAGE ET TRI ---
  get historiqueFiltre() {
    if (!this.ouvrier || !this.ouvrier.historique) return [];
    
    // 1. On filtre
    let resultat = this.ouvrier.historique.filter((item: any) => {
      const matchType = this.filtreType === 'Tous' || item.type === this.filtreType;
      const matchDate = !this.filtreDate || item.date === this.filtreDate;
      return matchType && matchDate;
    });

    // 2. On trie explicitement par date décroissante (la plus récente en premier)
    return resultat.sort((a: any, b: any) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }

  // --- GESTION DE LA PRIME ---
  ouvrirModalePrime() { this.afficherModalePrime = true; }
  fermerModalePrime() { this.afficherModalePrime = false; this.montantPrime = null; this.descriptionPrime = ''; }

  ajouterPrime() {
    if (!this.montantPrime || this.montantPrime <= 0) {
      alert("Veuillez saisir un montant valide.");
      return;
    }
    const data = {
      action: 'prime',
      montantPrime: this.montantPrime,
      descriptionPrime: this.descriptionPrime
    };
    this.http.put(`${this.apiUrl}/${this.ouvrier._id}`, data).subscribe({
      next: () => {
        this.fermerModalePrime();
        this.chargerDetails(this.ouvrier._id); 
      },
      error: (err) => alert("Erreur : " + err.message)
    });
  }

  // --- GESTION DE L'HONORAIRE ---
  ouvrirModaleHonoraire() {
    const today = new Date().toISOString().split('T')[0];
    this.dateHonoraire = today;
    this.montantHonoraire = 0;
    this.afficherModaleHonoraire = true;
  }

  fermerModaleHonoraire() {
    this.afficherModaleHonoraire = false;
    this.montantHonoraire = null;
    this.dateHonoraire = '';
  }

   ajouterHonoraire() {
    if (!this.montantHonoraire || this.montantHonoraire <= 0) {
      alert("Veuillez saisir un montant valide (supérieur à 0).");
      return;
    }

    const data = {
      action: 'honoraire',
      montantHonoraire: this.montantHonoraire,
      dateHonoraire: this.dateHonoraire
    };

    console.log("Envoi au backend :", data);

    this.http.put(`${this.apiUrl}/${this.ouvrier._id}`, data).subscribe({
      next: () => {
        this.fermerModaleHonoraire();
        this.chargerDetails(this.ouvrier._id);
      },
      error: (err) => {
        console.error("Erreur backend :", err); // <-- Pour voir le détail de l'erreur
        alert(err.error.message || "Erreur : " + err.message);
      }
    });
  }

  // --- GESTION DE LA MODIFICATION ---
  ouvrirModaleModif() {
    this.ouvrierEnModification = { ...this.ouvrier }; 
    this.afficherModaleModif = true;
  }

  fermerModaleModif() {
    this.afficherModaleModif = false;
    this.ouvrierEnModification = null;
  }

  sauvegarderModification() {
    if (!this.ouvrierEnModification) return;
    const data = {
      nom: this.ouvrierEnModification.nom,
      cin: this.ouvrierEnModification.cin,
      tel: this.ouvrierEnModification.tel,
      prixJournalier: this.ouvrierEnModification.prixJournalier,
      statut: this.ouvrierEnModification.statut
    };
    this.http.put(`${this.apiUrl}/${this.ouvrierEnModification._id}`, data).subscribe({
      next: () => {
        this.fermerModaleModif();
        this.chargerDetails(this.ouvrier._id); 
      },
      error: (err) => alert("Erreur : " + err.message)
    });
  }

  changerStatutOuvrier() {
    if (!this.ouvrierEnModification) return;
    const nouveauStatut = this.ouvrierEnModification.statut === 'actif' ? 'inactif' : 'actif';
    const data = { action: nouveauStatut, statut: nouveauStatut };
    this.http.put(`${this.apiUrl}/${this.ouvrierEnModification._id}`, data).subscribe({
      next: () => {
        alert(`L'ouvrier est maintenant ${nouveauStatut}`);
        this.fermerModaleModif();
        this.chargerDetails(this.ouvrier._id); 
      },
      error: (err) => alert("Erreur : " + err.message)
    });
  }
    // --- GESTION DE L'EXPORT PDF ---
  ouvrirModaleExport() {
    this.dateDebutExport = '';
    this.dateFinExport = '';
    this.afficherModaleExport = true;
  }

  fermerModaleExport() {
    this.afficherModaleExport = false;
  }

   async exporterPDF() {
    // 1. Filtrer l'historique selon les dates choisies
    let historiqueAExporter = this.ouvrier.historique.filter((item: any) => {
      const matchDateDebut = !this.dateDebutExport || new Date(item.date) >= new Date(this.dateDebutExport);
      const matchDateFin = !this.dateFinExport || new Date(item.date) <= new Date(this.dateFinExport);
      return matchDateDebut && matchDateFin;
    });

    // On trie par date croissante pour le PDF
    historiqueAExporter.sort((a: any, b: any) => new Date(a.date).getTime() - new Date(b.date).getTime());

    // 2. Récupérer le logo
    let logoBase64 = '';
    try {
      logoBase64 = await this.getBase64ImageFromUrl('logo.png');
    } catch (error) {
      console.error("Impossible de charger le logo", error);
    }

    // 3. Créer le document PDF
    const doc = new jsPDF();

    // 4. Ajouter le logo en haut à gauche
    if (logoBase64) {
      doc.addImage(logoBase64, 'PNG', 14, 10, 30, 20);
    }

    // 5. Ajouter le titre (décalé à droite pour laisser la place au logo)
    doc.setFontSize(20);
    doc.text("Fiche de l'ouvrier", 50, 20);
    
    doc.setFontSize(12);
    let yPos = 35; // On descend un peu le contenu

    // Infos de l'ouvrier
    doc.text(`Nom et Prénom : ${this.ouvrier.nom}`, 14, yPos);
    doc.text(`Statut : ${this.ouvrier.statut.toUpperCase()}`, 14, yPos + 7);
    doc.text(`CIN : ${this.ouvrier.cin}`, 14, yPos + 14);
    doc.text(`Téléphone : ${this.ouvrier.tel}`, 14, yPos + 21);
    doc.text(`Prix journalier : ${this.ouvrier.prixJournalier} Dt`, 14, yPos + 28);
    
    // Chiffres à droite
    doc.text(`Jours travaillés : ${this.ouvrier.joursTravailles}`, 120, yPos);
    doc.text(`Jours non travaillés : ${this.ouvrier.joursNonTravailles}`, 120, yPos + 7);
    doc.text(`Solde donné : ${this.ouvrier.soldeDonne} Dt`, 120, yPos + 14);
    doc.text(`Solde Restant : ${this.ouvrier.soldeTotal - this.ouvrier.soldeDonne} Dt`, 120, yPos + 21);
    doc.text(`Solde Total : ${this.ouvrier.soldeTotal} Dt`, 120, yPos + 28);

    // 6. Ajouter le tableau
    const tableData = historiqueAExporter.map((item: any) => [
      item.date,
      item.type,
      item.description,
      `${item.montant} Dt`
    ]);

    autoTable(doc, {
      startY: yPos + 40,
      head: [['Date', 'Type', 'Détails', 'Montant']],
      body: tableData,
      theme: 'grid',
      headStyles: { fillColor: [59, 130, 246] }, // Bleu
      styles: { fontSize: 10 }
    });

    // 7. Générer le nom du fichier : Nom_Date_Heure.pdf
    const dateDuJour = new Date().toLocaleDateString('fr-FR').replace(/\//g, '-');
    const heure = new Date().toLocaleTimeString('fr-FR').replace(/:/g, '-');
    const nomFichier = `${this.ouvrier.nom.replace(/\s+/g, '_')}_${dateDuJour}_${heure}.pdf`;

    // 8. Télécharger le fichier
    doc.save(nomFichier);
    
    // Fermer la modale
    this.fermerModaleExport();
  }
    // Convertit une image locale en Base64 (retourne une Promise)
  getBase64ImageFromUrl(imageUrl: string): Promise<string> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.setAttribute('crossOrigin', 'anonymous');
      img.onload = () => {
        const canvas = document.createElement("canvas");
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.drawImage(img, 0, 0);
          const dataURL = canvas.toDataURL("image/png");
          resolve(dataURL);
        } else {
          reject("Erreur de contexte Canvas");
        }
      };
      img.onerror = (error) => reject(error);
      // Chemin vers votre logo (dans le dossier public)
      img.src = imageUrl; 
    });
  }
}