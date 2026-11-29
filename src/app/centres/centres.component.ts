import { Component, OnInit } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-centres',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './centres.component.html',
  styleUrl: './centres.component.css'
})
export class CentresComponent implements OnInit {
  apiUrl = 'https://backend-gestion-yat.onrender.com/api/centres';
  centres: any[] = [];

  // Modales
  afficherModaleAjout: boolean = false;
  afficherModaleModif: boolean = false;

  // Variables
  nouveauCentre = { nom: '' };
  centreEnModification: any = null;

  constructor(private http: HttpClient) {}

  ngOnInit() {
    this.chargerCentres();
  }

  chargerCentres() {
    this.http.get<any[]>(this.apiUrl).subscribe(data => {
      this.centres = data;
    });
  }

  // --- AJOUT ---
  ouvrirModaleAjout() {
    this.nouveauCentre = { nom: '' };
    this.afficherModaleAjout = true;
  }

  fermerModaleAjout() {
    this.afficherModaleAjout = false;
  }

  ajouterCentre() {
    if (!this.nouveauCentre.nom) {
      alert('Veuillez saisir un nom.');
      return;
    }

    this.http.post(this.apiUrl, this.nouveauCentre).subscribe({
      next: () => {
        alert('Centre ajouté !');
        this.fermerModaleAjout();
        this.chargerCentres();
      },
      error: (err) => alert("Erreur : " + err.message)
    });
  }

  // --- MODIFICATION ---
  ouvrirModaleModif(centre: any) {
    this.centreEnModification = { ...centre };
    this.afficherModaleModif = true;
  }

  fermerModaleModif() {
    this.afficherModaleModif = false;
    this.centreEnModification = null;
  }

  sauvegarderModif() {
    if (!this.centreEnModification) return;
    this.http.put(`${this.apiUrl}/${this.centreEnModification._id}`, this.centreEnModification).subscribe({
      next: () => {
        alert('Centre modifié !');
        this.fermerModaleModif();
        this.chargerCentres();
      },
      error: (err) => alert("Erreur : " + err.message)
    });
  }

  // --- SUPPRESSION ---
  supprimerCentre(id: string) {
    if (confirm('Voulez-vous vraiment supprimer ce centre ?')) {
      this.http.delete(`${this.apiUrl}/${id}`).subscribe({
        next: () => this.chargerCentres(),
        error: (err) => alert("Erreur : " + err.message)
      });
    }
  }
}