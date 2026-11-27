import { ComponentFixture, TestBed } from '@angular/core/testing';

import { HistoriqueOuvriersComponent } from './historique-ouvriers.component';

describe('HistoriqueOuvriersComponent', () => {
  let component: HistoriqueOuvriersComponent;
  let fixture: ComponentFixture<HistoriqueOuvriersComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HistoriqueOuvriersComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(HistoriqueOuvriersComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
