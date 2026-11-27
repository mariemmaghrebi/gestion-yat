import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ParcAutomobileComponent } from './parc-automobile.component';

describe('ParcAutomobileComponent', () => {
  let component: ParcAutomobileComponent;
  let fixture: ComponentFixture<ParcAutomobileComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ParcAutomobileComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ParcAutomobileComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
