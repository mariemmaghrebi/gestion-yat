import { Component, OnInit } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';

@Component({
  selector: 'app-liste-ouvriers',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './liste-ouvriers.component.html',
  styleUrl: './liste-ouvriers.component.css'
})
export class ListeOuvriersComponent implements OnInit {
  tousLesOuvriers: any[] = [];
  centres: any[] = []; 
  apiUrl = 'https://backend-gestion-yat.onrender.com/api/ouvriers';
  apiCentresUrl = 'https://backend-gestion-yat.onrender.com/api/centres';

  termeRecherche: string = '';
  filtreStatut: string = 'actif';

  // Modales
  afficherModale: boolean = false;
  ouvrierSelectionne: any = null;
  centreSelectionne: string = ''; 
  datePointage: string = ''; // <-- Nouvelle variable pour la date

  afficherModaleModif: boolean = false;
  ouvrierEnModification: any = null;

  // Variables Ajout
  afficherModaleAjout: boolean = false;
  nouvelOuvrier: any = { nom: '', cin: '', tel: '', prixJournalier: null };

  constructor(private http: HttpClient) { }

  ngOnInit() {
    this.chargerOuvriers();
    this.chargerCentres();
  }

  chargerOuvriers() {
    this.http.get<any[]>(this.apiUrl).subscribe(data => {
      this.tousLesOuvriers = data;
    });
  }

  chargerCentres() {
    this.http.get<any[]>(this.apiCentresUrl).subscribe(data => {
      this.centres = data;
    });
  }

  get ouvriersFiltres() {
    return this.tousLesOuvriers.filter(ouvrier => {
      const matchStatut = ouvrier.statut === this.filtreStatut;
      
      // On convertit la recherche en minuscules pour ignorer la casse
      const recherche = this.termeRecherche.toLowerCase().trim();
      
      // On vérifie si la recherche correspond au nom, au CIN ou au téléphone
      const matchRecherche = 
        ouvrier.nom.toLowerCase().includes(recherche) || 
        (ouvrier.cin && ouvrier.cin.toLowerCase().includes(recherche)) || 
        (ouvrier.tel && ouvrier.tel.toString().includes(recherche));
        
      return matchStatut && matchRecherche;
    });
  }

  changerFiltre(statut: string) {
    this.filtreStatut = statut;
  }

  getDateDuJour(): string {
    const date = new Date();
    const jour = String(date.getDate()).padStart(2, '0');
    const mois = String(date.getMonth() + 1).padStart(2, '0');
    const annee = date.getFullYear();
    return `${annee}-${mois}-${jour}`; 
  }

  // --- LOGIQUE DU POINTAGE ---
  ouvrirModalePointage(ouvrier: any) {
    this.ouvrierSelectionne = ouvrier;
    this.centreSelectionne = ''; 
    this.datePointage = this.getDateDuJour(); // Pré-remplit avec la date du jour
    this.afficherModale = true;
  }

  fermerModale() {
    this.afficherModale = false;
    this.ouvrierSelectionne = null;
  }

  pointerPresent() {
    if (!this.ouvrierSelectionne) return;
    if (!this.centreSelectionne) {
      alert('Veuillez sélectionner un centre.');
      return;
    }
    if (!this.datePointage) {
      alert('Veuillez sélectionner une date.');
      return;
    }

    const data = {
      action: 'present',
      prixJournalier: this.ouvrierSelectionne.prixJournalier,
      centre: this.centreSelectionne,
      datePointage: this.datePointage
    };

    this.http.put(`${this.apiUrl}/${this.ouvrierSelectionne._id}`, data).subscribe({
      next: () => {
        this.fermerModale();
        this.chargerOuvriers();
      },
      error: (err) => alert(err.error.message || "Erreur : " + err.message)
    });
  }

  pointerAbsent() {
    if (!this.ouvrierSelectionne) return;
    if (!this.datePointage) {
      alert('Veuillez sélectionner une date.');
      return;
    }

    const data = { 
      action: 'absent',
      datePointage: this.datePointage
    };

    this.http.put(`${this.apiUrl}/${this.ouvrierSelectionne._id}`, data).subscribe({
      next: () => {
        this.fermerModale();
        this.chargerOuvriers();
      },
      error: (err) => alert(err.error.message || "Erreur : " + err.message)
    });
  }

  // --- AJOUT ---
  ouvrirModaleAjout() {
    this.nouvelOuvrier = { nom: '', cin: '', tel: '', prixJournalier: null };
    this.afficherModaleAjout = true;
  }

  fermerModaleAjout() {
    this.afficherModaleAjout = false;
  }

  ajouterOuvrier() {
    if (!this.nouvelOuvrier.nom || !this.nouvelOuvrier.cin || !this.nouvelOuvrier.tel || !this.nouvelOuvrier.prixJournalier) {
      alert('Veuillez remplir tous les champs.');
      return;
    }

    this.http.post(this.apiUrl, this.nouvelOuvrier).subscribe({
      next: () => {
        alert('Ouvrier ajouté avec succès !');
        this.fermerModaleAjout();
        this.chargerOuvriers();
      },
      error: (err) => alert("Erreur : " + err.message)
    });
  }

  // --- MODIFICATION ---
  ouvrirModaleModif(ouvrier: any) {
    this.ouvrierEnModification = { ...ouvrier };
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
        this.chargerOuvriers();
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
        this.chargerOuvriers();
      },
      error: (err) => alert("Erreur : " + err.message)
    });
  }
}