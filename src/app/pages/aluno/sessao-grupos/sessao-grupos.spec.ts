import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SessaoGruposComponent } from './sessao-grupos';

describe('SessaoGruposComponent', () => {
  let component: SessaoGruposComponent;
  let fixture: ComponentFixture<SessaoGruposComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SessaoGruposComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(SessaoGruposComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
