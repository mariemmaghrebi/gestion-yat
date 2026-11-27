import { ComponentFixture, TestBed } from '@angular/core/testing';

import { DetailOuvrierComponent } from './detail-ouvrier.component';

describe('DetailOuvrierComponent', () => {
  let component: DetailOuvrierComponent;
  let fixture: ComponentFixture<DetailOuvrierComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DetailOuvrierComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(DetailOuvrierComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
