import { Component } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router, RouterModule } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-ajouter-vehicule',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './ajouter-vehicule.component.html',
  styleUrl: './ajouter-vehicule.component.css'
})
export class AjouterVehiculeComponent {
  apiUrl = 'https://backend-gestion-yat.onrender.com/api/vehicules';
  nouveauVehicule = { numeroSerie: '', marque: '' };

  constructor(private http: HttpClient, private router: Router) {}

  ajouterVehicule() {
    this.http.post(this.apiUrl, this.nouveauVehicule).subscribe({
      next: () => {
        alert('Véhicule ajouté !');
        this.router.navigate(['/vehicules/parc']);
      },
      error: (err) => alert("Erreur : " + err.message)
    });
  }
}