import { Component } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';

@Component({
  selector: 'app-ajouter-transaction',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './ajouter-transaction.component.html',
  styleUrl: './ajouter-transaction.component.css'
})
export class AjouterTransactionComponent {
  apiUrl = 'https://backend-gestion-yat.onrender.com/api/transactions';
  
  nouvelleTransaction = {
    type: 'Virement',
    date: new Date().toISOString().split('T')[0],
    montant: null as number | null
  };
  fichierSelectionne: File | null = null;

  constructor(private http: HttpClient, private router: Router) {}

  onFileSelected(event: any) {
    const file: File = event.target.files[0];
    if (file) this.fichierSelectionne = file;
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
    
    if (this.fichierSelectionne) {
      formData.append('justificatif', this.fichierSelectionne);
    }

    this.http.post(this.apiUrl, formData).subscribe({
      next: () => {
        alert('Transaction ajoutée avec succès !');
        this.router.navigate(['/transactions/liste']);
      },
      error: (err) => alert("Erreur : " + err.message)
    });
  }
}