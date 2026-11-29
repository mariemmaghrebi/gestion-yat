import { Component, OnInit } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
@Component({
  selector: 'app-banque',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './banque.component.html',
  styleUrl: './banque.component.css'
})
export class BanqueComponent implements OnInit {
  apiUrl = 'https://backend-gestion-yat.onrender.com/api/banque';
  mouvements: any[] = [];
  
  // --- FILTRES ---
  filtreType: string = 'Tous';
  filtreDateDebut: string = '';
  filtreDateFin: string = '';
  // Modale Export PDF
  afficherModaleExport: boolean = false;
  dateDebutExport: string = '';
  dateFinExport: string = '';
  filtreExportType: string = 'Tous'; // Filtre type spécifique à l'export
  constructor(private http: HttpClient) {}

  ngOnInit() {
    this.chargerMouvements();
  }

  chargerMouvements() {
    this.http.get<any[]>(this.apiUrl).subscribe(data => {
      this.mouvements = data;
    });
  }

  // --- LOGIQUE DE FILTRAGE ET TRI ---
  get mouvementsFiltres() {
    let resultat = this.mouvements.filter(m => {
      // 1. Filtre par Type
      const matchType = this.filtreType === 'Tous' || m.type === this.filtreType;
      
      // 2. Filtre par Date de début
      const matchDateDebut = !this.filtreDateDebut || new Date(m.date) >= new Date(this.filtreDateDebut);
      
      // 3. Filtre par Date de fin
      const matchDateFin = !this.filtreDateFin || new Date(m.date) <= new Date(this.filtreDateFin);

      return matchType && matchDateDebut && matchDateFin;
    });

    // Tri par date décroissante (la plus récente en haut)
    return resultat.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }

  // --- CALCULS DES TOTAUX ---
  get totalFactures() {
    return this.mouvementsFiltres.filter(m => m.type === 'Facture').reduce((acc, m) => acc + m.montant, 0);
  }

  get totalTransactions() {
    return this.mouvementsFiltres.filter(m => m.type === 'Transaction').reduce((acc, m) => acc + m.montant, 0);
  }

  get totalChargesVehicules() {
    return this.mouvementsFiltres.filter(m => m.type === 'Charge Véhicule').reduce((acc, m) => acc + m.montant, 0);
  }

  get totalOuvriers() {
    return this.mouvementsFiltres.filter(m => m.type === 'Paiement Ouvrier').reduce((acc, m) => acc + m.montant, 0);
  }

  get totalDepenses() {
    return this.totalChargesVehicules + this.totalOuvriers;
  }

  get potentiel() {
    return this.totalFactures;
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
      img.src = imageUrl;
    });
  }
    // --- GESTION DE L'EXPORT PDF ---
  ouvrirModaleExport() {
    this.dateDebutExport = '';
    this.dateFinExport = '';
    this.filtreExportType = 'Tous';
    this.afficherModaleExport = true;
  }

  fermerModaleExport() {
    this.afficherModaleExport = false;
  }

  async exporterPDF() {
    // 1. Filtrer les mouvements selon les critères de la modale
    let mouvementsAExporter = this.mouvements.filter(m => {
      const matchType = this.filtreExportType === 'Tous' || m.type === this.filtreExportType;
      const matchDateDebut = !this.dateDebutExport || new Date(m.date) >= new Date(this.dateDebutExport);
      const matchDateFin = !this.dateFinExport || new Date(m.date) <= new Date(this.dateFinExport);
      return matchType && matchDateDebut && matchDateFin;
    });

    // Tri par date croissante pour le PDF
    mouvementsAExporter.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

    // 2. Récupérer le logo
    let logoBase64 = '';
    try {
      logoBase64 = await this.getBase64ImageFromUrl('logo.png');
    } catch (error) {
      console.error("Impossible de charger le logo", error);
    }

    // 3. Créer le document PDF
    const doc = new jsPDF();

    // 4. Ajouter le logo
    if (logoBase64) {
      doc.addImage(logoBase64, 'PNG', 14, 10, 30, 20);
    }

    // 5. Titre et infos
    doc.setFontSize(20);
    doc.text("Vue globale des mouvements", 50, 20);

    doc.setFontSize(11);
    doc.text(`Période : ${this.dateDebutExport || 'Début'} au ${this.dateFinExport || 'Aujourd\'hui'}`, 50, 28);
    doc.text(`Type : ${this.filtreExportType}`, 50, 34);

    // 6. Tableau
    const tableData = mouvementsAExporter.map(m => [
      m.date,
      m.type,
      m.description,
      `${(m.type === 'Facture' || m.type === 'Transaction') ? '+' : '-'}${m.montant} Dt`
    ]);

    autoTable(doc, {
      startY: 45,
      head: [['Date', 'Type', 'Description', 'Montant']],
      body: tableData,
      theme: 'grid',
      headStyles: { fillColor: [37, 99, 235] },
      styles: { fontSize: 10 }
    });

    // 7. Totaux en bas
    let finalY = (doc as any).lastAutoTable.finalY + 10;
    
    // On calcule les totaux sur les mouvements exportés
    const totalFactures = mouvementsAExporter.filter(m => m.type === 'Facture').reduce((acc, m) => acc + m.montant, 0);
    const totalTransactions = mouvementsAExporter.filter(m => m.type === 'Transaction').reduce((acc, m) => acc + m.montant, 0);
    const totalCharges = mouvementsAExporter.filter(m => m.type === 'Charge Véhicule').reduce((acc, m) => acc + m.montant, 0);
    const totalOuvriers = mouvementsAExporter.filter(m => m.type === 'Paiement Ouvrier').reduce((acc, m) => acc + m.montant, 0);
    const totalDepenses = totalCharges + totalOuvriers;

    doc.setFontSize(12);
    doc.text(`Potentiel (Factures) : ${totalFactures} Dt`, 14, finalY);
    doc.text(`Total Réel (Transactions) : ${totalTransactions} Dt`, 14, finalY + 7);
    doc.text(`Total Dépenses (Charges + Ouvriers) : ${totalDepenses} Dt`, 14, finalY + 14);

    // 8. Nom du fichier
    const dateDuJour = new Date().toLocaleDateString('fr-FR').replace(/\//g, '-');
    const nomFichier = `Banque_${dateDuJour}.pdf`;

    // 9. Télécharger
    doc.save(nomFichier);
    this.fermerModaleExport();
  }
}