import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AjouterTransactionComponent } from './ajouter-transaction.component';

describe('AjouterTransactionComponent', () => {
  let component: AjouterTransactionComponent;
  let fixture: ComponentFixture<AjouterTransactionComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AjouterTransactionComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AjouterTransactionComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
