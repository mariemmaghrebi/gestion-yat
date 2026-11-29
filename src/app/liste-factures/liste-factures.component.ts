import { Component, OnInit } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
@Component({
  selector: 'app-liste-factures',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './liste-factures.component.html',
  styleUrl: './liste-factures.component.css'
})
export class ListeFacturesComponent implements OnInit {
  apiUrl = 'https://backend-gestion-yat.onrender.com/api/factures';
  apiCentresUrl = 'https://backend-gestion-yat.onrender.com/api/centres';
  factures: any[] = [];
  centres: any[] = []; 

  // --- FILTRES ---
  filtreNumero: string = '';
  filtreCentre: string = '';
  filtreDateDebut: string = '';
  filtreDateFin: string = '';

  // --- Modale de Modification ---
  afficherModaleModif: boolean = false;
  factureEnModification: any = null;
  nouveauJustificatif: File | null = null;

  // --- Modale d'Ajout ---
  afficherModaleAjout: boolean = false;
  nouvelleFacture: any = { date: '', centre: '', montant: null };
  fichierSelectionne: File | null = null;
    // Modale Export PDF
  afficherModaleExport: boolean = false;
  dateDebutExport: string = '';
  dateFinExport: string = '';

  constructor(private http: HttpClient) {}

  ngOnInit() {
    this.chargerFactures();
    this.chargerCentres();
  }

  chargerFactures() {
    this.http.get<any[]>(this.apiUrl).subscribe(data => {
      this.factures = data;
    });
  }

  chargerCentres() {
    this.http.get<any[]>(this.apiCentresUrl).subscribe(data => {
      this.centres = data;
    });
  }

  // --- LOGIQUE DE FILTRAGE ET TRI ---
  get facturesFiltrees() {
    let filtrees = this.factures.filter(f => {
      // 1. Filtre par numéro de facture (recherche partielle)
      const matchNumero = !this.filtreNumero || f.numeroFacture.toLowerCase().includes(this.filtreNumero.toLowerCase());
      
      // 2. Filtre par centre (exact)
      const matchCentre = !this.filtreCentre || f.centre === this.filtreCentre;
      
      // 3. Filtre par date de début
      const matchDateDebut = !this.filtreDateDebut || new Date(f.date) >= new Date(this.filtreDateDebut);
      
      // 4. Filtre par date de fin
      const matchDateFin = !this.filtreDateFin || new Date(f.date) <= new Date(this.filtreDateFin);

      return matchNumero && matchCentre && matchDateDebut && matchDateFin;
    });

    // Tri par date décroissante (la plus récente en haut)
    return filtrees.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }

  get totalFactures() {
    return this.factures.reduce((acc, f) => acc + f.montant, 0);
  }

  supprimerFacture(id: string) {
    if (confirm('Voulez-vous vraiment supprimer cette facture ?')) {
      this.http.delete(`${this.apiUrl}/${id}`).subscribe(() => {
        this.chargerFactures();
      });
    }
  }

  // --- LOGIQUE D'AJOUT ---
  ouvrirModaleAjout() {
    const today = new Date().toISOString().split('T')[0];
    this.nouvelleFacture = { date: today, centre: '', montant: null };
    this.fichierSelectionne = null;
    this.afficherModaleAjout = true;
  }

  fermerModaleAjout() {
    this.afficherModaleAjout = false;
  }

  onFileSelectedAjout(event: any) {
    const file: File = event.target.files[0];
    if (file) this.fichierSelectionne = file;
  }

  ajouterFacture() {
    if (!this.nouvelleFacture.date || !this.nouvelleFacture.centre || !this.nouvelleFacture.montant) {
      alert('Veuillez remplir tous les champs obligatoires.');
      return;
    }

    const formData = new FormData();
    formData.append('date', this.nouvelleFacture.date);
    formData.append('centre', this.nouvelleFacture.centre);
    formData.append('montant', String(this.nouvelleFacture.montant));
    
    if (this.fichierSelectionne) {
      formData.append('justificatif', this.fichierSelectionne);
    }

    this.http.post(this.apiUrl, formData).subscribe({
      next: () => {
        alert('Facture ajoutée avec succès !');
        this.fermerModaleAjout();
        this.chargerFactures();
      },
      error: (err) => alert("Erreur : " + err.message)
    });
  }

  // --- LOGIQUE DE MODIFICATION ---
  ouvrirModaleModif(facture: any) {
    this.factureEnModification = { ...facture };
    this.nouveauJustificatif = null;
    this.afficherModaleModif = true;
  }

  fermerModaleModif() {
    this.afficherModaleModif = false;
    this.factureEnModification = null;
    this.nouveauJustificatif = null;
  }

  onFileSelected(event: any) {
    const file: File = event.target.files[0];
    if (file) this.nouveauJustificatif = file;
  }

  sauvegarderModification() {
    if (!this.factureEnModification) return;

    const formData = new FormData();
    formData.append('date', this.factureEnModification.date);
    formData.append('centre', this.factureEnModification.centre);
    formData.append('montant', String(this.factureEnModification.montant));
    
    if (this.nouveauJustificatif) {
      formData.append('justificatif', this.nouveauJustificatif);
    }

    this.http.put(`${this.apiUrl}/${this.factureEnModification._id}`, formData).subscribe({
      next: () => {
        alert('Facture modifiée avec succès !');
        this.fermerModaleModif();
        this.chargerFactures();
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
      img.src = imageUrl; // 'logo.png' si dans le dossier public
    });
  }
    async exporterPDF() {
    // 1. Filtrer les factures selon la période choisie
    let facturesAExporter = this.factures.filter(f => {
      const matchDateDebut = !this.dateDebutExport || new Date(f.date) >= new Date(this.dateDebutExport);
      const matchDateFin = !this.dateFinExport || new Date(f.date) <= new Date(this.dateFinExport);
      return matchDateDebut && matchDateFin;
    });

    // Tri par date croissante pour le PDF
    facturesAExporter.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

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

    // 5. Titre (décalé à droite)
    doc.setFontSize(20);
    doc.text("Liste des Factures", 50, 20);

    doc.setFontSize(11);
    doc.text(`Période : ${this.dateDebutExport || 'Début'} au ${this.dateFinExport || 'Aujourd\'hui'}`, 50, 28);
    doc.text(`Nombre total : ${facturesAExporter.length}`, 50, 34);

    // 6. Tableau
    const tableData = facturesAExporter.map(f => [
      f.numeroFacture,
      f.centre,
      f.date,
      `${f.montant} Dt`
    ]);

    autoTable(doc, {
      startY: 45,
      head: [['N° Facture', 'Centre', 'Date', 'Montant']],
      body: tableData,
      theme: 'grid',
      headStyles: { fillColor: [37, 99, 235] }, // Bleu
      styles: { fontSize: 10 }
    });

    // 7. Total général en bas du tableau
    let total = facturesAExporter.reduce((acc, f) => acc + f.montant, 0);
    let finalY = (doc as any).lastAutoTable.finalY + 10;
    
    doc.setFontSize(14);
    doc.text(`Total Général : ${total} Dt`, 14, finalY);

    // 8. Nom du fichier
    const dateDuJour = new Date().toLocaleDateString('fr-FR').replace(/\//g, '-');
    const nomFichier = `Factures_${dateDuJour}.pdf`;

    // 9. Télécharger
    doc.save(nomFichier);
    
    this.fermerModaleExport();
  }
}