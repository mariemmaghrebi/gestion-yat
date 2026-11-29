import { Component, OnInit } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule,Router } from '@angular/router';

@Component({
  selector: 'app-factures',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './factures.component.html',
  styleUrl: './factures.component.css'
})
export class FacturesComponent implements OnInit {
  apiUrl = 'https://backend-gestion-yat.onrender.com/api/factures';
  factures: any[] = [];

  // Variable pour le formulaire
 nouvelleFacture: { date: string, centre: string, montant: number | null } = {
  date: '',
  centre: '',
  montant: null
};
  fichierSelectionne: File | null = null;

  constructor(private http: HttpClient, private router: Router) {}

  ngOnInit() {
    this.chargerFactures();
    // On pré-remplit la date du jour
    const today = new Date().toISOString().split('T')[0];
    this.nouvelleFacture.date = today;
  }

  chargerFactures() {
    this.http.get<any[]>(this.apiUrl).subscribe(data => {
      this.factures = data;
    });
  }

  // Quand on sélectionne un fichier
  onFileSelected(event: any) {
    const file: File = event.target.files[0];
    if (file) {
      this.fichierSelectionne = file;
    }
  }

  ajouterFacture() {
    // On utilise FormData pour envoyer du texte ET un fichier
    const formData = new FormData();
    formData.append('date', this.nouvelleFacture.date);
    formData.append('centre', this.nouvelleFacture.centre);
    formData.append('montant', this.nouvelleFacture.montant!.toString());
    
    if (this.fichierSelectionne) {
      formData.append('justificatif', this.fichierSelectionne);
    }

    this.http.post(this.apiUrl, formData).subscribe({
      next: () => {
        alert('Facture ajoutée avec succès !');
        this.chargerFactures();
        // Réinitialiser le formulaire
        this.nouvelleFacture = { date: new Date().toISOString().split('T')[0], centre: '', montant: null };
        this.fichierSelectionne = null;
      },
      error: (err) => alert("Erreur : " + err.message)
    });
  }

  supprimerFacture(id: string) {
    if (confirm('Voulez-vous vraiment supprimer cette facture ?')) {
      this.http.delete(`${this.apiUrl}/${id}`).subscribe(() => {
        this.chargerFactures();
      });
    }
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