import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, ActivatedRoute } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { HeaderComponent } from '../../../shared/header/header';
import { RelatorioService } from '../../../services/relatorio.service';
import { AtividadeService } from '../../../services/atividade.service';
import { GrupoService } from '../../../services/grupo.service';
import { GruposDTO } from '../../../models/grupos-dto';

@Component({
  selector: 'app-atividade-grupos',
  standalone: true,
  imports: [CommonModule, FormsModule, HeaderComponent],
  templateUrl: './atividade-grupos.html',
  styleUrls: ['./atividade-grupos.css'],
})
export class AtividadeGruposComponent implements OnInit {
  atividadeHash: string = '';
  atividadeId!: number;

  grupos: GruposDTO[] = [];
  nomeAtividade: string = '';

  grupoSelecionado: any = { idGrupo: null, nomeGrupo: '' };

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
  ) {}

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
    this.grupoSelecionado = { ...grupo };
    this.modalAberto = true;
  }

  salvarGrupo() {
    const id = this.grupoSelecionado.idGrupo;
    const nome = this.grupoSelecionado.nomeGrupo;

    if (!nome || nome.trim() === '') return;

    this.atividadeService.alterarNomeGrupo(id, nome).subscribe({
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
      this.exibirErro(
        'Nada para limpar',
        'Não há usuários em nenhum grupo para remover.',
      );
      return;
    }

    this.ModalResetTodos = false;

    this.ModalSucesso = true;
    this.ModalErro = false;

    this.grupoService.resetarTodosGrupos().subscribe({
      next: () => {
        this.grupos = this.grupos.map((grupo) => ({
          ...grupo,
          usuarios: [],
          qtdeUsuarios: 0,
        }));
        this.ModalSucesso = false;
        this.exibirSucesso('Todos os grupos foram limpos com sucesso.');
        this.carregarGrupos();
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Erro ao limpar grupos:', err);
        this.ModalSucesso = false;
        this.exibirErro('Erro ao limpar', 'Não foi possível limpar os grupos.');
        this.cdr.detectChanges();
      },
    });
  }

  abrirConfirmacaoResetGrupo(idGrupo: number) {
    this.grupoResetId = idGrupo;
    this.ModalResetGrupo = true;
  }

  confirmarResetGrupo() {
    if (!this.grupoResetId) return;

    const grupoAtual = this.grupos.find((g) => g.idGrupo === this.grupoResetId);
    if (!grupoAtual || grupoAtual.usuarios.length === 0) {
      this.ModalResetGrupo = false;
      this.exibirErro(
        'Nada para limpar',
        'Não há usuários neste grupo para remover.',
      );
      this.grupoResetId = null;
      return;
    }

    this.ModalResetGrupo = false;

    this.ModalSucesso = true;
    this.ModalErro = false;

    this.grupoService.resetarGrupo(this.grupoResetId).subscribe({
      next: () => {
        const grupoAtualizado = this.grupos.find((g) => g.idGrupo === this.grupoResetId);
        if (grupoAtualizado) {
          grupoAtualizado.usuarios = [];
          grupoAtualizado.qtdeUsuarios = 0;
        }
        this.ModalSucesso = false;
        this.exibirSucesso('Grupo limpo com sucesso.');
        this.carregarGrupos();
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Erro ao limpar grupo:', err);
        this.ModalSucesso = false;
        this.exibirErro('Erro ao limpar', 'Não foi possível limpar o grupo.');
        this.cdr.detectChanges();
      },
    });

    this.grupoResetId = null;
  }

  atualizarGrupos() {
    this.ModalAtualizar = true;

    setTimeout(() => {
      window.location.reload();
    }, 1500);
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
