import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ListeOuvriersComponent } from './liste-ouvriers.component';

describe('ListeOuvriersComponent', () => {
  let component: ListeOuvriersComponent;
  let fixture: ComponentFixture<ListeOuvriersComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ListeOuvriersComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ListeOuvriersComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
