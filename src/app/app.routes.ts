import { Routes } from '@angular/router';
import { ListeOuvriersComponent } from './liste-ouvriers/liste-ouvriers.component';
import { DetailOuvrierComponent } from './detail-ouvrier/detail-ouvrier.component';
import { FacturesComponent } from './factures/factures.component';
import { ListeFacturesComponent } from './liste-factures/liste-factures.component';
import { AjouterTransactionComponent } from './ajouter-transaction/ajouter-transaction.component';
import { ListeTransactionsComponent } from './liste-transactions/liste-transactions.component';
import { AjouterVehiculeComponent } from './ajouter-vehicule/ajouter-vehicule.component';
import { ParcAutomobileComponent } from './parc-automobile/parc-automobile.component';
import { BanqueComponent } from './banque/banque.component';
import { LoginComponent } from './login/login.component';
import { AuthGuard } from './auth.guard';
import { CentresComponent } from './centres/centres.component';
import { HistoriqueOuvriersComponent } from './historique-ouvriers/historique-ouvriers.component';


export const routes: Routes = [
    { path: 'liste', component: ListeOuvriersComponent, canActivate: [AuthGuard] },
    { path: 'ouvrier/:id', component: DetailOuvrierComponent, canActivate: [AuthGuard] },
    { path: 'facture/ajouter', component: FacturesComponent, canActivate: [AuthGuard] },
    { path: 'factures/liste', component: ListeFacturesComponent, canActivate: [AuthGuard] },
    { path: 'transactions/ajouter', component: AjouterTransactionComponent, canActivate: [AuthGuard] },
    { path: 'transactions/liste', component: ListeTransactionsComponent, canActivate: [AuthGuard] },
    { path: 'vehicules/ajouter', component: AjouterVehiculeComponent, canActivate: [AuthGuard] },
    { path: 'vehicules/parc', component: ParcAutomobileComponent, canActivate: [AuthGuard] },
    { path: 'banque', component: BanqueComponent, canActivate: [AuthGuard] },
    { path: '', redirectTo: 'login', pathMatch: 'full' },
    { path: 'login', component: LoginComponent },
    { path: 'historique-ouvriers', component: HistoriqueOuvriersComponent },
    { path: 'centres', component: CentresComponent }

];