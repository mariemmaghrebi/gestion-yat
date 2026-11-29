import { Component, OnInit } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

@Component({
  selector: 'app-parc-automobile',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './parc-automobile.component.html',
  styleUrl: './parc-automobile.component.css'
})
export class ParcAutomobileComponent implements OnInit {
  apiUrl = 'https://backend-gestion-yat.onrender.com/api/vehicules';
  vehicules: any[] = [];
  vehiculeSelectionne: any = null;
  centres: any[] = []; // Pour la liste déroulante

  // Gestion des onglets : 'charges' ou 'jours'
  ongletActif: string = 'charges';

  // Filtres
  filtreChargeType: string = 'Tous';
  filtreJourDate: string = '';
  filtreJourCentre: string = ''; 
  // Modales
  afficherModaleCharge: boolean = false;
  afficherModaleModifCharge: boolean = false;
  afficherModaleModifVehicule: boolean = false;
  afficherModaleAjoutVehicule: boolean = false;
  
  afficherModaleJour: boolean = false;
  afficherModaleModifJour: boolean = false;

  // Variables Charge
  nouvelleCharge = { date: '', type: 'Réparation', montant: null as number | null };
  chargeEnModification: any = null;

  // Variables Jour Travail
  nouveauJour = { date: '', centre: '', montant: null as number | null };
  jourEnModification: any = null;

  // Variables Véhicule
  nouveauVehicule = { numeroSerie: '', marque: '' };
  vehiculeEnModification: any = null;
    // Modale Export PDF
  afficherModaleExport: boolean = false;
  typeExport: string = ''; // 'charges' ou 'jours'
  
  dateDebutExport: string = '';
  dateFinExport: string = '';
  
  // Filtres spécifiques à l'export
  filtreExportTypeCharge: string = 'Tous'; // Pour l'export des charges
  filtreExportCentre: string = ''; // Pour l'export des jours
  filtreChargeDateDebut: string = ''; // <-- NOUVEAU
  filtreChargeDateFin: string = '';   // <-- NOUVEAU
  
  filtreJourDateDebut: string = '';   // <-- NOUVEAU
  filtreJourDateFin: string = ''; 
  constructor(private http: HttpClient) {}

  ngOnInit() {
    this.chargerVehicules();
    this.chargerCentres();
  }

  chargerVehicules() {
    this.http.get<any[]>(this.apiUrl).subscribe(data => {
      this.vehicules = data;
      if (this.vehicules.length > 0) {
        if (this.vehiculeSelectionne) {
          this.vehiculeSelectionne = this.vehicules.find(v => v._id === this.vehiculeSelectionne._id) || this.vehicules[0];
        } else {
          this.vehiculeSelectionne = this.vehicules[0];
        }
      } else {
        this.vehiculeSelectionne = null;
      }
    });
  }

  chargerCentres() {
    this.http.get<any[]>('https://backend-gestion-yat.onrender.com/api/centres').subscribe(data => {
      this.centres = data;
    });
  }

  selectionnerVehicule(vehicule: any) {
    this.vehiculeSelectionne = vehicule;
    this.ongletActif = 'charges'; // Réinitialise l'onglet par défaut
  }

  changerOnglet(onglet: string) {
    this.ongletActif = onglet;
  }

  // --- FILTRES ET TRI ---
  get chargesFiltrees() {
    if (!this.vehiculeSelectionne || !this.vehiculeSelectionne.charges) return [];
    
    let filtrees = this.vehiculeSelectionne.charges.filter((c: any) => {
      const matchType = this.filtreChargeType === 'Tous' || c.type === this.filtreChargeType;
      const matchDateDebut = !this.filtreChargeDateDebut || new Date(c.date) >= new Date(this.filtreChargeDateDebut);
      const matchDateFin = !this.filtreChargeDateFin || new Date(c.date) <= new Date(this.filtreChargeDateFin);
      
      return matchType && matchDateDebut && matchDateFin;
    });
    
    // Tri par date décroissante
    return filtrees.sort((a: any, b: any) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }

  get joursFiltres() {
    if (!this.vehiculeSelectionne || !this.vehiculeSelectionne.joursTravail) return [];
    
    let filtrees = this.vehiculeSelectionne.joursTravail.filter((j: any) => {
      const matchCentre = !this.filtreJourCentre || j.centre === this.filtreJourCentre;
      const matchDateDebut = !this.filtreJourDateDebut || new Date(j.date) >= new Date(this.filtreJourDateDebut);
      const matchDateFin = !this.filtreJourDateFin || new Date(j.date) <= new Date(this.filtreJourDateFin);
      
      return matchCentre && matchDateDebut && matchDateFin;
    });
    
    // Tri par date décroissante
    return filtrees.sort((a: any, b: any) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }

  // --- AJOUT VEHICULE ---
  ouvrirModaleAjoutVehicule() {
    this.nouveauVehicule = { numeroSerie: '', marque: '' };
    this.afficherModaleAjoutVehicule = true;
  }
  fermerModaleAjoutVehicule() { this.afficherModaleAjoutVehicule = false; }
  ajouterVehicule() {
    if (!this.nouveauVehicule.numeroSerie || !this.nouveauVehicule.marque) return;
    this.http.post(this.apiUrl, this.nouveauVehicule).subscribe(() => {
      this.chargerVehicules();
      this.fermerModaleAjoutVehicule();
    });
  }

  // --- MODIFIER VEHICULE ---
  ouvrirModaleModifVehicule(event: Event, vehicule: any) {
    event.stopPropagation();
    this.vehiculeEnModification = { ...vehicule };
    this.afficherModaleModifVehicule = true;
  }
  fermerModaleModifVehicule() { this.afficherModaleModifVehicule = false; }
  sauvegarderModifVehicule() {
    if (!this.vehiculeEnModification) return;
    this.http.put(`${this.apiUrl}/${this.vehiculeEnModification._id}`, this.vehiculeEnModification).subscribe(() => {
      this.chargerVehicules();
      this.fermerModaleModifVehicule();
    });
  }
  toggleStatutVehicule(event: Event, vehicule: any) {
    event.stopPropagation();
    const nouveauStatut = vehicule.statut === 'Actif' ? 'Inactif' : 'Actif';
    this.http.put(`${this.apiUrl}/${vehicule._id}`, { statut: nouveauStatut }).subscribe(() => this.chargerVehicules());
  }

  // --- GESTION CHARGES ---
  ouvrirModaleCharge() {
    const today = new Date().toISOString().split('T')[0];
    this.nouvelleCharge = { date: today, type: 'Réparation', montant: null };
    this.afficherModaleCharge = true;
  }
  fermerModaleCharge() { this.afficherModaleCharge = false; }
  ajouterCharge() {
    if (!this.vehiculeSelectionne || !this.nouvelleCharge.montant) return;
    this.http.put(`${this.apiUrl}/${this.vehiculeSelectionne._id}/charges`, this.nouvelleCharge).subscribe(() => {
      this.chargerVehicules();
      this.fermerModaleCharge();
    });
  }
  ouvrirModaleModifCharge(charge: any) { this.chargeEnModification = { ...charge }; this.afficherModaleModifCharge = true; }
  fermerModaleModifCharge() { this.afficherModaleModifCharge = false; }
  sauvegarderModifCharge() {
    if (!this.vehiculeSelectionne || !this.chargeEnModification) return;
    this.http.put(`${this.apiUrl}/${this.vehiculeSelectionne._id}/charges/${this.chargeEnModification._id}`, this.chargeEnModification).subscribe(() => {
      this.chargerVehicules();
      this.fermerModaleModifCharge();
    });
  }
  supprimerCharge(chargeId: string) {
    if (confirm('Supprimer cette charge ?')) {
      this.http.delete(`${this.apiUrl}/${this.vehiculeSelectionne._id}/charges/${chargeId}`).subscribe(() => this.chargerVehicules());
    }
  }

  // --- GESTION JOURS DE TRAVAIL ---
  ouvrirModaleJour() {
    const today = new Date().toISOString().split('T')[0];
    this.nouveauJour = { date: today, centre: '', montant: null };
    this.afficherModaleJour = true;
  }
  fermerModaleJour() { this.afficherModaleJour = false; }
  ajouterJour() {
    if (!this.vehiculeSelectionne || !this.nouveauJour.montant || !this.nouveauJour.centre) return;
    this.http.put(`${this.apiUrl}/${this.vehiculeSelectionne._id}/jours`, this.nouveauJour).subscribe(() => {
      this.chargerVehicules();
      this.fermerModaleJour();
    });
  }
  ouvrirModaleModifJour(jour: any) { this.jourEnModification = { ...jour }; this.afficherModaleModifJour = true; }
  fermerModaleModifJour() { this.afficherModaleModifJour = false; }
  sauvegarderModifJour() {
    if (!this.vehiculeSelectionne || !this.jourEnModification) return;
    this.http.put(`${this.apiUrl}/${this.vehiculeSelectionne._id}/jours/${this.jourEnModification._id}`, this.jourEnModification).subscribe(() => {
      this.chargerVehicules();
      this.fermerModaleModifJour();
    });
  }
  supprimerJour(jourId: string) {
    if (confirm('Supprimer ce jour de travail ?')) {
      this.http.delete(`${this.apiUrl}/${this.vehiculeSelectionne._id}/jours/${jourId}`).subscribe(() => this.chargerVehicules());
    }
  }
    // Calcul du total des charges affichées
  get totalChargesAffichees() {
    return this.chargesFiltrees.reduce((acc: number, c: any) => acc + c.montant, 0);
  }
    // --- GESTION DE L'EXPORT PDF ---
  ouvrirModaleExport(type: string) {
    this.typeExport = type; // 'charges' ou 'jours'
    this.dateDebutExport = '';
    this.dateFinExport = '';
    this.filtreExportTypeCharge = 'Tous';
    this.filtreExportCentre = '';
    this.afficherModaleExport = true;
  }

  fermerModaleExport() {
    this.afficherModaleExport = false;
  }

  exporterPDF() {
    if (!this.vehiculeSelectionne) return;

    let dataAExporter: any[] = [];
    let titre = '';
    let head: string[][] = [];
    let total = 0;

    if (this.typeExport === 'charges') {
      // Filtrer les charges
      dataAExporter = this.vehiculeSelectionne.charges.filter((c: any) => {
        const matchDateDebut = !this.dateDebutExport || new Date(c.date) >= new Date(this.dateDebutExport);
        const matchDateFin = !this.dateFinExport || new Date(c.date) <= new Date(this.dateFinExport);
        const matchType = this.filtreExportTypeCharge === 'Tous' || c.type === this.filtreExportTypeCharge;
        return matchDateDebut && matchDateFin && matchType;
      });

      titre = `Charges - ${this.vehiculeSelectionne.marque} (${this.vehiculeSelectionne.numeroSerie})`;
      head = [['Date', 'Type', 'Montant']];
      
      total = dataAExporter.reduce((acc, c) => acc + c.montant, 0);
    } 
    else if (this.typeExport === 'jours') {
      // Filtrer les jours
      dataAExporter = this.vehiculeSelectionne.joursTravail.filter((j: any) => {
        const matchDateDebut = !this.dateDebutExport || new Date(j.date) >= new Date(this.dateDebutExport);
        const matchDateFin = !this.dateFinExport || new Date(j.date) <= new Date(this.dateFinExport);
        const matchCentre = !this.filtreExportCentre || j.centre === this.filtreExportCentre;
        return matchDateDebut && matchDateFin && matchCentre;
      });

      titre = `Jours de travail - ${this.vehiculeSelectionne.marque} (${this.vehiculeSelectionne.numeroSerie})`;
      head = [['Date', 'Centre', 'Montant']];
      
      total = dataAExporter.reduce((acc, j) => acc + j.montant, 0);
    }

    // Trier par date croissante
    dataAExporter.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

    // Créer le PDF
    const doc = new jsPDF();

    doc.setFontSize(20);
    doc.text(titre, 14, 20);

    doc.setFontSize(11);
    doc.text(`Période : ${this.dateDebutExport || 'Début'} au ${this.dateFinExport || 'Aujourd\'hui'}`, 14, 28);
    doc.text(`Nombre d'éléments : ${dataAExporter.length}`, 14, 34);

    // Préparer les données du tableau
    let tableData = [];
    if (this.typeExport === 'charges') {
      tableData = dataAExporter.map(c => [c.date, c.type, `${c.montant} Dt`]);
    } else {
      tableData = dataAExporter.map(j => [j.date, j.centre, `${j.montant} Dt`]);
    }

    autoTable(doc, {
      startY: 45,
      head: head,
      body: tableData,
      theme: 'grid',
      headStyles: { fillColor: [37, 99, 235] },
      styles: { fontSize: 10 }
    });

    // Total en bas
    let finalY = (doc as any).lastAutoTable.finalY + 10;
    doc.setFontSize(14);
    doc.text(`Total : ${total} Dt`, 14, finalY);

    // Nom du fichier
    const dateDuJour = new Date().toLocaleDateString('fr-FR').replace(/\//g, '-');
    const nomFichier = `${this.typeExport === 'charges' ? 'Charges' : 'Jours'}_${this.vehiculeSelectionne.marque.replace(/\s+/g, '_')}_${dateDuJour}.pdf`;

    doc.save(nomFichier);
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