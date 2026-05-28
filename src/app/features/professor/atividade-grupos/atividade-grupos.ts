import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, ActivatedRoute } from '@angular/router';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { HeaderComponent } from '../../../shared/header/header';
import { RelatorioService } from '../../../services/relatorio.service';
import { AtividadeService } from '../../../services/atividade.service';
import { GrupoService } from '../../../services/grupo.service';
import { GruposDTO } from '../../../models/grupos-dto';

@Component({
  selector: 'app-atividade-grupos',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, HeaderComponent],
  templateUrl: './atividade-grupos.html',
  styleUrls: ['./atividade-grupos.css'],
})
export class AtividadeGruposComponent implements OnInit {
  atividadeHash: string = '';
  atividadeId!: number;

  grupos: GruposDTO[] = [];
  nomeAtividade: string = '';

  // Formulário de edição validado
  formEdicao: FormGroup;

  modalAberto = false;
  ModalResetTodos = false;
  ModalResetGrupo = false;
  ModalSucesso = false;
  ModalSucessoFinal = false;
  ModalErro = false;
  ModalAtualizar = false;
  grupoResetId: number | null = null;
  modalErroTitulo = 'Erro ao limpar';
  modalErroMensagem = 'Não foi possível realizar a ação.';
  modalSucessoTitulo = 'Grupos limpos';
  modalSucessoMensagem = 'A limpeza foi concluída com sucesso.';

  constructor(
    private router: Router,
    private route: ActivatedRoute,
    private relatorioService: RelatorioService,
    private atividadeService: AtividadeService,
    private cdr: ChangeDetectorRef,
    private grupoService: GrupoService,
    private fb: FormBuilder
  ) {
    this.formEdicao = this.fb.group({
      idGrupo: [null],
      nomeGrupo: ['', [Validators.required, Validators.minLength(1)]]
    });
  }

  ngOnInit(): void {
    this.carregarGrupos();
  }

  gerarQRCodes() {
    if (!this.atividadeHash) {
      alert('Erro: Hash não encontrado.');
      return;
    }

    const url = this.router.serializeUrl(
      this.router.createUrlTree(['/professor/atividades/qrcodes'], {
        queryParams: { hash: this.atividadeHash },
      }),
    );

    window.open(url, '_blank');
  }

  abrirEdicao(grupo: any) {
    this.formEdicao.patchValue({
      idGrupo: grupo.idGrupo,
      nomeGrupo: grupo.descricao // Ajuste caso a propriedade seja 'descricao' ou 'nomeGrupo'
    });
    this.modalAberto = true;
  }

  salvarGrupo() {
    if (this.formEdicao.invalid) {
      alert('O nome do grupo é obrigatório.');
      return;
    }

    const { idGrupo, nomeGrupo } = this.formEdicao.value;

    this.atividadeService.alterarNomeGrupo(idGrupo, nomeGrupo).subscribe({
      next: () => {
        this.fecharModal();
        this.carregarGrupos();
      },
      error: (err) => {
        console.error('Erro ao editar grupo:', err);
        alert('Erro ao editar o grupo.');
      },
    });
  }

  fecharModal() {
    this.modalAberto = false;
    this.formEdicao.reset();
  }

  temAlunos(): boolean {
    return (
      this.grupos.length > 0 &&
      this.grupos.every((grupo) => grupo.qtdeUsuarios === grupo.qtdePessoas)
    );
  }

  exportarPDF() {
    if (!this.atividadeId) {
      alert('Erro: ID da atividade não carregado.');
      return;
    }

    const idNumerico = Number(String(this.atividadeId).replace(/\D/g, ''));

    this.relatorioService.downloadPdf(idNumerico).subscribe({
      next: (blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `relatorio-agrupa-${idNumerico}.pdf`;
        a.click();
        window.URL.revokeObjectURL(url);
      },
      error: (err) => console.error('Erro ao gerar PDF:', err),
    });
  }

  carregarGrupos() {
    this.grupoService.listarTodosGrupos().subscribe({
      next: (dados) => {
        this.grupos = dados.map((g: any) => {
          const usuariosValidos = (g.usuarios || []).filter(
            (u: any) => u && u.nomeUsuario && u.nomeUsuario.trim() !== '',
          );

          return {
            ...g,
            usuarios: usuariosValidos,
            qtdeUsuarios: usuariosValidos.length,
          };
        });

        if (dados.length > 0) {
          this.nomeAtividade = dados[0].nomeAtividade;
          this.atividadeHash = dados[0].hash;
          this.atividadeId = dados[0].idAtividade;
        }

        this.cdr.detectChanges();
      },
      error: (err) => console.error('Erro ao carregar grupos:', err),
    });
  }

  abrirConfirmacaoResetTodos() {
    this.ModalResetTodos = true;
  }

  confirmarResetTodos() {
    if (!this.temUsuariosEmAlgumGrupo()) {
      this.ModalResetTodos = false;
      this.exibirErro('Nada para limpar', 'Não há usuários em nenhum grupo para remover.');
      return;
    }

    this.ModalResetTodos = false;
    this.ModalSucesso = true;
    this.ModalErro = false;

    this.grupoService.resetarTodosGrupos().subscribe({
      next: () => {
        this.carregarGrupos();
        this.ModalSucesso = false;
        this.exibirSucesso('Todos os grupos foram limpos com sucesso.');
      },
      error: (err) => {
        console.error('Erro ao limpar grupos:', err);
        this.ModalSucesso = false;
        this.exibirErro('Erro ao limpar', 'Não foi possível limpar os grupos.');
      },
    });
  }

  abrirConfirmacaoResetGrupo(idGrupo: number) {
    this.grupoResetId = idGrupo;
    this.ModalResetGrupo = true;
  }

  confirmarResetGrupo() {
    if (!this.grupoResetId) return;

    this.ModalResetGrupo = false;
    this.ModalSucesso = true;

    this.grupoService.resetarGrupo(this.grupoResetId).subscribe({
      next: () => {
        this.ModalSucesso = false;
        this.exibirSucesso('Grupo limpo com sucesso.');
        this.carregarGrupos();
      },
      error: (err) => {
        console.error('Erro ao limpar grupo:', err);
        this.ModalSucesso = false;
        this.exibirErro('Erro ao limpar', 'Não foi possível limpar o grupo.');
      },
    });

    this.grupoResetId = null;
  }

  atualizarGrupos() {
    this.ModalAtualizar = true;
    setTimeout(() => { window.location.reload(); }, 1500);
  }

  private temUsuariosEmAlgumGrupo(): boolean {
    return this.grupos.some((grupo) => grupo.usuarios && grupo.usuarios.length > 0);
  }

  private exibirErro(titulo: string, mensagem: string): void {
    this.modalErroTitulo = titulo;
    this.modalErroMensagem = mensagem;
    this.ModalErro = true;
  }

  private exibirSucesso(mensagem: string): void {
    this.modalSucessoTitulo = 'Sucesso';
    this.modalSucessoMensagem = mensagem;
    this.ModalSucessoFinal = true;
  }
}