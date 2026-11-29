import { Component, OnInit } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
@Component({
  selector: 'app-historique-ouvriers',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './historique-ouvriers.component.html',
  styleUrl: './historique-ouvriers.component.css'
})
export class HistoriqueOuvriersComponent implements OnInit {
  apiUrl = 'https://backend-gestion-yat.onrender.com/api/historique-ouvriers';
  apiCentresUrl = 'https://backend-gestion-yat.onrender.com/api/centres';
  apiHistoriqueCentresUrl = 'https://backend-gestion-yat.onrender.com/api/historique-centres';

  // Gestion des onglets
  ongletActif: string = 'ouvriers'; // 'ouvriers' ou 'centres'

  // Données
  historique: any[] = [];
  historiqueCentres: any[] = [];
  centres: any[] = [];

  // Filtres Ouvriers
  filtreRecherche: string = '';
  filtreStatut: string = 'Tous';
  filtreDateDebut: string = '';
  filtreDateFin: string = '';
  filtreCentre: string = '';

  // Filtres Centres
  filtreCentreNom: string = '';
  filtreTypeCentre: string = 'Tous';
 filtreCentreDateDebut: string = ''; // <-- NOUVEAU
  filtreCentreDateFin: string = '';   // <-- NOUVEAU
  
  afficherModaleExport: boolean = false;
  typeExport: string = '';
  dateDebutExport: string = '';
  dateFinExport: string = '';
  filtreExportRecherche: string = ''; // Nom ou CIN
  filtreExportStatut: string = 'Tous'; // Présent ou Absent
  filtreExportCentre: string = ''; // Centre
  filtreExportTypeCentre: string = 'Tous'; // Pour l'onglet Centres

  constructor(private http: HttpClient) {}

  ngOnInit() {
    this.chargerHistoriqueOuvriers();
    this.chargerHistoriqueCentres();
    this.chargerCentres();
  }

  chargerHistoriqueOuvriers() {
    this.http.get<any[]>(this.apiUrl).subscribe(data => {
      this.historique = data;
    });
  }

  chargerHistoriqueCentres() {
    this.http.get<any[]>(this.apiHistoriqueCentresUrl).subscribe(data => {
      this.historiqueCentres = data;
    });
  }

  chargerCentres() {
    this.http.get<any[]>(this.apiCentresUrl).subscribe(data => {
      this.centres = data;
    });
  }

  changerOnglet(onglet: string) {
    this.ongletActif = onglet;
  }

  // --- FILTRAGE OUVRIERS ---
  get historiqueFiltre() {
    return this.historique.filter(h => {
      const recherche = this.filtreRecherche.toLowerCase().trim();
      const matchRecherche = h.nomOuvrier.toLowerCase().includes(recherche) || h.cin.toLowerCase().includes(recherche);
      const matchStatut = this.filtreStatut === 'Tous' || h.statut === this.filtreStatut;
      const matchDateDebut = !this.filtreDateDebut || new Date(h.date) >= new Date(this.filtreDateDebut);
      const matchDateFin = !this.filtreDateFin || new Date(h.date) <= new Date(this.filtreDateFin);
      const matchCentre = !this.filtreCentre || h.centre === this.filtreCentre;
      return matchRecherche && matchStatut && matchDateDebut && matchDateFin && matchCentre;
    });
  }

  // Total des ouvriers filtrés
  get totalOuvriersFiltres() {
    return this.historiqueFiltre.reduce((acc, h) => acc + h.montant, 0);
  }

  // --- FILTRAGE CENTRES (Mis à jour) ---
  get historiqueCentresFiltre() {
    return this.historiqueCentres.filter(h => {
      const matchCentre = !this.filtreCentreNom || h.centre === this.filtreCentreNom;
      const matchType = this.filtreTypeCentre === 'Tous' || h.type === this.filtreTypeCentre;
      
    // Filtres de date
      const matchDateDebut = !this.filtreCentreDateDebut || new Date(h.date) >= new Date(this.filtreCentreDateDebut);
      const matchDateFin = !this.filtreCentreDateFin || new Date(h.date) <= new Date(this.filtreCentreDateFin);
      
      return matchCentre && matchType && matchDateDebut && matchDateFin;
    });
  }
    // Total des centres filtrés
  get totalCentresFiltres() {
    return this.historiqueCentresFiltre.reduce((acc, h) => acc + h.montant, 0);
  }
    // Total des factures filtrées
  get totalFacturesCentres() {
    return this.historiqueCentresFiltre
      .filter(h => h.type === 'Facture')
      .reduce((acc, h) => acc + h.montant, 0);
  }

  // Total des véhicules filtrés
  get totalVehiculesCentres() {
    return this.historiqueCentresFiltre
      .filter(h => h.type === 'Véhicule')
      .reduce((acc, h) => acc + h.montant, 0);
  }

  // Total des ouvriers filtrés (dans l'onglet centres)
  get totalOuvriersCentres() {
    return this.historiqueCentresFiltre
      .filter(h => h.type === 'Ouvrier')
      .reduce((acc, h) => acc + h.montant, 0);
  }
  
  
   ouvrirModaleExport(type: string) {
    this.typeExport = type;
    // Réinitialisation des filtres d'export
    this.dateDebutExport = '';
    this.dateFinExport = '';
    this.filtreExportRecherche = '';
    this.filtreExportStatut = 'Tous';
    this.filtreExportCentre = '';
    this.filtreExportTypeCentre = 'Tous';
    this.afficherModaleExport = true;
  }
  fermerModaleExport() {
    this.afficherModaleExport = false;
  }

    // 1. FONCTION UTILITAIRE POUR CONVERTIR LE LOGO EN BASE64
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
      // On pointe vers le dossier public
      img.src = imageUrl; 
    });
  }

  // 2. FONCTION D'EXPORT ASYNCHRONE
  async exporterPDF() {
    let dataAExporter: any[] = [];
    let titre = '';
    let head: string[][] = [];
    let body: any[][] = [];
    let total = 0;

    if (this.typeExport === 'ouvriers') {
      dataAExporter = this.historique.filter(h => {
        const recherche = this.filtreExportRecherche.toLowerCase().trim();
        const matchRecherche = !recherche || h.nomOuvrier.toLowerCase().includes(recherche) || h.cin.toLowerCase().includes(recherche);
        const matchStatut = this.filtreExportStatut === 'Tous' || h.statut === this.filtreExportStatut;
        const matchCentre = !this.filtreExportCentre || h.centre === this.filtreExportCentre;
        const matchDateDebut = !this.dateDebutExport || new Date(h.date) >= new Date(this.dateDebutExport);
        const matchDateFin = !this.dateFinExport || new Date(h.date) <= new Date(this.dateFinExport);
        return matchRecherche && matchStatut && matchCentre && matchDateDebut && matchDateFin;
      });

      titre = "Historique des Ouvriers";
      head = [['Nom', 'CIN', 'Date', 'Statut', 'Centre', 'Montant']];
      body = dataAExporter.map(h => [h.nomOuvrier, h.cin, h.date, h.statut, h.centre, `${h.montant} Dt`]);
      total = dataAExporter.reduce((acc, h) => acc + h.montant, 0);
    } 
    else if (this.typeExport === 'centres') {
      dataAExporter = this.historiqueCentres.filter(h => {
        const matchCentre = !this.filtreExportCentre || h.centre === this.filtreExportCentre;
        const matchType = this.filtreExportTypeCentre === 'Tous' || h.type === this.filtreExportTypeCentre;
        const matchDateDebut = !this.dateDebutExport || new Date(h.date) >= new Date(this.dateDebutExport);
        const matchDateFin = !this.dateFinExport || new Date(h.date) <= new Date(this.dateFinExport);
        return matchCentre && matchType && matchDateDebut && matchDateFin;
      });

      titre = "Historique des Centres";
      head = [['Date', 'Centre', 'Type', 'Nom', 'Montant']];
      body = dataAExporter.map(h => [h.date, h.centre, h.type, h.nom, `${h.montant} Dt`]);
      total = dataAExporter.reduce((acc, h) => acc + h.montant, 0);
    }

    // --- RÉCUPÉRATION DU LOGO ---
    let logoBase64 = '';
    try {
      logoBase64 = await this.getBase64ImageFromUrl('logo.png');
    } catch (error) {
      console.error("Impossible de charger le logo", error);
    }

    // --- GÉNÉRATION DU PDF ---
    const doc = new jsPDF();
    
    // Ajout du logo (x=14, y=10, largeur=30, hauteur=20)
    if (logoBase64) {
      doc.addImage(logoBase64, 'PNG', 14, 10, 30, 20);
    }

    // Titre (décalé à x=50 pour laisser la place au logo)
    doc.setFontSize(20);
    doc.text(titre, 50, 20);
    
    doc.setFontSize(11);
    // Les textes en dessous sont aussi décalés
    doc.text(`Période : ${this.dateDebutExport || 'Début'} au ${this.dateFinExport || 'Aujourd\'hui'}`, 50, 28);
    doc.text(`Exporté le : ${new Date().toLocaleDateString('fr-FR')}`, 50, 34);

    // Tableau (on le commence un peu plus bas, à Y=45)
    autoTable(doc, {
      startY: 45,
      head: head,
      body: body,
      theme: 'grid',
      headStyles: { fillColor: [37, 99, 235] },
      styles: { fontSize: 10 }
    });

    // Total en bas
    let finalY = (doc as any).lastAutoTable.finalY + 10;
    doc.setFontSize(14);
    doc.text(`Total : ${total} Dt`, 14, finalY);

    // Sauvegarde
    const nomFichier = `${this.typeExport}_${new Date().toLocaleDateString('fr-FR').replace(/\//g, '-')}.pdf`;
    doc.save(nomFichier);
    this.fermerModaleExport();
  }
}