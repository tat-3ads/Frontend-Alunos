import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { HeaderComponent } from '../../../shared/header/header';
import { UsuarioService } from '../../../services/usuario.service';

@Component({
  selector: 'app-validar-identidade',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, HeaderComponent],
  templateUrl: './validar-identidade.html',
  styleUrl: './validar-identidade.css',
})
export class ValidarIdentidadeComponent implements OnInit {
  usuarioForm!: FormGroup;
  mostrarModalSucesso = false;
  mostrarModalErro = false;
  hash: string | null = null;
  private readonly nomePattern = '^[a-zA-ZÀ-ÿ\\s]+$';

  constructor(
    private router: Router,
    private route: ActivatedRoute,
    private usuarioService: UsuarioService,
    private cdr: ChangeDetectorRef,
    private fb: FormBuilder,
  ) {}

  ngOnInit() {
    this.hash = this.route.snapshot.queryParamMap.get('hash');
    console.log('Hash recebido:', this.hash);

    this.usuarioForm = this.fb.group({
      nome: ['', [Validators.required, Validators.pattern(this.nomePattern)]],
      sobrenome: ['', [Validators.required, Validators.pattern(this.nomePattern)]],
    });
  }

  validarNome() {
    if (!this.hash) {
      return;
    }

    if (this.usuarioForm.invalid) {
      this.usuarioForm.markAllAsTouched();
      return;
    }

    const dados = {
      nome: this.usuarioForm.value.nome,
      sobrenome: this.usuarioForm.value.sobrenome,
      hash: this.hash,
    };

    this.usuarioService.cadastrar(dados).subscribe({
      next: (usuario: any) => {
        console.log('Usuário criado:', usuario);

        localStorage.setItem('usuario', JSON.stringify(usuario));

        this.mostrarModalSucesso = true;
        this.cdr.detectChanges();
      },
      error: (erro) => {
        console.error('Erro ao cadastrar:', erro);

        this.mostrarModalErro = true;
        this.cdr.detectChanges();
      },
    });
  }

  irParaGrupos() {
    this.mostrarModalSucesso = false;
    this.router.navigate(['/aluno/grupos']);
  }

  get nome(): string {
    return this.usuarioForm?.get('nome')?.value || '';
  }

  get sobrenome(): string {
    return this.usuarioForm?.get('sobrenome')?.value || '';
  }
}
