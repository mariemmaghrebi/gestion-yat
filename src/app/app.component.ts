import { Component, OnInit } from '@angular/core';
import { Router, NavigationEnd, RouterModule } from '@angular/router';
import { CommonModule } from '@angular/common';
import { SidebarComponent } from './sidebar/sidebar.component';
import { filter } from 'rxjs/operators';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, RouterModule, SidebarComponent],
  templateUrl: './app.component.html',
  styleUrl: './app.component.css'
})
export class AppComponent implements OnInit {
  afficherSidebar: boolean = true;
  urlActuelle: string = '';

  constructor(private router: Router) {}

  ngOnInit() {
    // On écoute chaque changement de page
    this.router.events.pipe(
      filter(event => event instanceof NavigationEnd)
    ).subscribe((event: any) => {
      this.urlActuelle = event.urlAfterRedirects;

      // LOGIQUE : On cache le menu sur les pages d'ajout et de détail
      if (
        this.urlActuelle.includes('/ajouter') || this.urlActuelle.includes('/login') || 
        this.urlActuelle.includes('/ouvrier/') ||this.urlActuelle.includes('/facture/ajouter') 
      ) {
        this.afficherSidebar = false;
      } else {
        this.afficherSidebar = true;
      }
    });
  }
}