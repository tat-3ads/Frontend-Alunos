import { ComponentFixture, TestBed } from '@angular/core/testing';

import { EntrarSessaoComponent } from './entrar-sessao';

describe('EntrarSessao', () => {
  let component: EntrarSessaoComponent;
  let fixture: ComponentFixture<EntrarSessaoComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [EntrarSessaoComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(EntrarSessaoComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
