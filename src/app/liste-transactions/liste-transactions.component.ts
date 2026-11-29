import { Component, OnInit } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

@Component({
  selector: 'app-liste-transactions',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './liste-transactions.component.html',
  styleUrl: './liste-transactions.component.css'
})
export class ListeTransactionsComponent implements OnInit {
  apiUrl = 'https://backend-gestion-yat.onrender.com/api/transactions';
  transactions: any[] = [];

  // --- FILTRES AVANCÉS ---
  filtreNumero: string = '';
  filtreType: string = 'Tous';
  filtreDateDebut: string = '';
  filtreDateFin: string = '';

  // --- Modale de Modification ---
  afficherModaleModif: boolean = false;
  transactionEnModification: any = null;
  nouveauJustificatif: File | null = null;

  // --- NOUVELLE Modale d'Ajout ---
  afficherModaleAjout: boolean = false;
  nouvelleTransaction: any = { type: 'Virement', date: '', montant: null };
  fichierSelectionneAjout: File | null = null;
    // Modale Export PDF
  afficherModaleExport: boolean = false;
  dateDebutExport: string = '';
  dateFinExport: string = '';

  constructor(private http: HttpClient) {}

  ngOnInit() {
    this.chargerTransactions();
  }

  chargerTransactions() {
    this.http.get<any[]>(this.apiUrl).subscribe(data => {
      this.transactions = data;
    });
  }

  // --- FILTRAGE ET TRI ---
  get transactionsFiltrees() {
    let filtrees = this.transactions.filter(t => {
      // 1. Numéro de transaction
      const matchNumero = !this.filtreNumero || t.numeroTransaction.toLowerCase().includes(this.filtreNumero.toLowerCase());
      
      // 2. Type
      const matchType = this.filtreType === 'Tous' || t.type === this.filtreType;
      
      // 3. Date Début
      const matchDateDebut = !this.filtreDateDebut || new Date(t.date) >= new Date(this.filtreDateDebut);
      
      // 4. Date Fin
      const matchDateFin = !this.filtreDateFin || new Date(t.date) <= new Date(this.filtreDateFin);

      return matchNumero && matchType && matchDateDebut && matchDateFin;
    });

    // Tri par date décroissante (plus récent en haut)
    return filtrees.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }

  // Statistiques
  get nbEspeces() { return this.transactionsFiltrees.filter(t => t.type === 'Espéce').length; }
  get totalEspeces() { return this.transactionsFiltrees.filter(t => t.type === 'Espéce').reduce((acc, t) => acc + t.montant, 0); }
  
  get nbVirements() { return this.transactionsFiltrees.filter(t => t.type === 'Virement').length; }
  get totalVirements() { return this.transactionsFiltrees.filter(t => t.type === 'Virement').reduce((acc, t) => acc + t.montant, 0); }

  // NOUVEAU : Total général
  get totalGeneral() { return this.transactionsFiltrees.reduce((acc, t) => acc + t.montant, 0); }

  supprimerTransaction(id: string) {
    if (confirm('Voulez-vous vraiment supprimer cette transaction ?')) {
      this.http.delete(`${this.apiUrl}/${id}`).subscribe(() => this.chargerTransactions());
    }
  }

  // --- LOGIQUE D'AJOUT ---
  ouvrirModaleAjout() {
    const today = new Date().toISOString().split('T')[0];
    this.nouvelleTransaction = { type: 'Virement', date: today, montant: null };
    this.fichierSelectionneAjout = null;
    this.afficherModaleAjout = true;
  }

  fermerModaleAjout() {
    this.afficherModaleAjout = false;
  }

  onFileSelectedAjout(event: any) {
    const file: File = event.target.files[0];
    if (file) this.fichierSelectionneAjout = file;
  }

  ajouterTransaction() {
    if (!this.nouvelleTransaction.date || !this.nouvelleTransaction.montant) {
      alert('Veuillez remplir tous les champs obligatoires.');
      return;
    }

    const formData = new FormData();
    formData.append('type', this.nouvelleTransaction.type);
    formData.append('date', this.nouvelleTransaction.date);
    formData.append('montant', String(this.nouvelleTransaction.montant));
    
    if (this.fichierSelectionneAjout) {
      formData.append('justificatif', this.fichierSelectionneAjout);
    }

    this.http.post(this.apiUrl, formData).subscribe({
      next: () => {
        alert('Transaction ajoutée avec succès !');
        this.fermerModaleAjout();
        this.chargerTransactions();
      },
      error: (err) => alert("Erreur : " + err.message)
    });
  }

  // --- LOGIQUE DE MODIFICATION ---
  ouvrirModaleModif(transaction: any) {
    this.transactionEnModification = { ...transaction };
    this.nouveauJustificatif = null;
    this.afficherModaleModif = true;
  }

  fermerModaleModif() {
    this.afficherModaleModif = false;
    this.transactionEnModification = null;
    this.nouveauJustificatif = null;
  }

  onFileSelected(event: any) {
    const file: File = event.target.files[0];
    if (file) this.nouveauJustificatif = file;
  }

  sauvegarderModification() {
    if (!this.transactionEnModification) return;

    const formData = new FormData();
    formData.append('type', this.transactionEnModification.type);
    formData.append('date', this.transactionEnModification.date);
    formData.append('montant', String(this.transactionEnModification.montant));
    
    if (this.nouveauJustificatif) {
      formData.append('justificatif', this.nouveauJustificatif);
    }

    this.http.put(`${this.apiUrl}/${this.transactionEnModification._id}`, formData).subscribe({
      next: () => {
        alert('Transaction modifiée avec succès !');
        this.fermerModaleModif();
        this.chargerTransactions();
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
    // 1. Filtrer les transactions selon la période choisie
    let transactionsAExporter = this.transactions.filter(t => {
      const matchDateDebut = !this.dateDebutExport || new Date(t.date) >= new Date(this.dateDebutExport);
      const matchDateFin = !this.dateFinExport || new Date(t.date) <= new Date(this.dateFinExport);
      return matchDateDebut && matchDateFin;
    });

    // Tri par date croissante
    transactionsAExporter.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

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

    // 5. Titre et infos (décalés à droite)
    doc.setFontSize(20);
    doc.text("Liste des Transactions", 50, 20);

    doc.setFontSize(11);
    doc.text(`Période : ${this.dateDebutExport || 'Début'} au ${this.dateFinExport || 'Aujourd\'hui'}`, 50, 28);
    doc.text(`Nombre total : ${transactionsAExporter.length}`, 50, 34);

    // 6. Tableau
    const tableData = transactionsAExporter.map(t => [
      t.numeroTransaction,
      t.date,
      t.type,
      `${t.montant} Dt`
    ]);

    autoTable(doc, {
      startY: 45,
      head: [['N° Transaction', 'Date', 'Type', 'Montant']],
      body: tableData,
      theme: 'grid',
      headStyles: { fillColor: [37, 99, 235] }, // Bleu
      styles: { fontSize: 10 }
    });

    // 7. Total en bas
    let total = transactionsAExporter.reduce((acc, t) => acc + t.montant, 0);
    let finalY = (doc as any).lastAutoTable.finalY + 10;
    
    doc.setFontSize(14);
    doc.text(`Total Général : ${total} Dt`, 14, finalY);

    // 8. Nom du fichier
    const dateDuJour = new Date().toLocaleDateString('fr-FR').replace(/\//g, '-');
    const nomFichier = `Transactions_${dateDuJour}.pdf`;

    // 9. Télécharger
    doc.save(nomFichier);
    
    this.fermerModaleExport();
  }
}