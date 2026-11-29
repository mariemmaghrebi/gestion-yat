import { Component } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router, RouterModule } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './login.component.html',
  styleUrl: './login.component.css'
})
export class LoginComponent {
  credentials = { username: '', password: '' };
  erreurMessage = '';
  isLoading = false;

  constructor(private http: HttpClient, private router: Router) {}

  seConnecter() {
    if (!this.credentials.username || !this.credentials.password) {
      this.erreurMessage = "Veuillez remplir tous les champs.";
      return;
    }

    this.isLoading = true;
    this.http.post<any>('https://backend-gestion-yat.onrender.com/api/login', this.credentials).subscribe({
      next: (res) => {
        // On stocke le token dans le localStorage pour le réutiliser plus tard
        localStorage.setItem('token', res.token);
        localStorage.setItem('role', res.role);
        localStorage.setItem('username', res.username);
        
        // On redirige vers le dashboard
        this.router.navigate(['/liste']); 
      },
      error: (err) => {
        this.isLoading = false;
        this.erreurMessage = err.error.message || "Erreur de connexion.";
      }
    });
  }
}