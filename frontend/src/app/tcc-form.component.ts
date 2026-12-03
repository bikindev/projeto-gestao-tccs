import { HttpErrorResponse } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output, inject } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { CatalogService } from './catalog.service';
import { Aluno, Professor } from './models';

@Component({
  selector: 'app-tcc-form',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './tcc-form.component.html',
  styleUrl: './tcc-form.component.css',
})
export class TccFormComponent {
  private readonly catalog = inject(CatalogService);

  @Input({ required: true }) alunos: Aluno[] = [];
  @Input({ required: true }) professores: Professor[] = [];
  @Output() cancelled = new EventEmitter<void>();
  @Output() saved = new EventEmitter<void>();

  readonly tipos = [
    { value: 'MONOGRAFIA', label: 'Monografia' },
    { value: 'RELATORIO_ESTAGIO', label: 'Relatório de estágio' },
    { value: 'RELATORIO_TECNICO', label: 'Relatório técnico' },
    { value: 'ARTIGO', label: 'Artigo' },
  ];
  readonly idiomas = [
    { value: 'PT', label: 'Português' },
    { value: 'EN', label: 'Inglês' },
  ];
  readonly semestres = [
    '2020/1', '2020/2', '2021/1', '2021/2', '2022/1', '2022/2',
    '2023/1', '2023/2', '2024/1', '2024/2', '2025/1', '2025/2', '2026/1',
  ];

  titulo = '';
  resumo = '';
  palavrasChave = '';
  tipo = '';
  idioma = '';
  aluno: number | null = null;
  orientador: number | null = null;
  coorientador: number | null = null;
  presidente: number | null = null;
  primeiroMembro: number | null = null;
  segundoMembro: number | null = null;
  semestreLetivoDefesa = '';
  arquivo: File | null = null;
  fileError = '';
  errorMessage = '';
  saving = false;

  onFileSelected(event: Event): void {
    const input = event.target;
    if (!(input instanceof HTMLInputElement)) {
      return;
    }

    const file = input.files?.[0] ?? null;
    if (file && !file.name.toLowerCase().endsWith('.pdf')) {
      this.arquivo = null;
      this.fileError = 'Selecione um arquivo PDF.';
      input.value = '';
      return;
    }

    this.arquivo = file;
    this.fileError = '';
  }

  submit(form: NgForm): void {
    if (form.invalid || this.saving || this.fileError) {
      form.form.markAllAsTouched();
      return;
    }

    const formData = new FormData();
    formData.append('titulo', this.titulo.trim());
    formData.append('resumo', this.resumo.trim());
    formData.append('palavras_chave', this.palavrasChave.trim());
    formData.append('tipo', this.tipo);
    formData.append('idioma', this.idioma);

    if (this.aluno !== null) {
      formData.append('aluno', String(this.aluno));
    }
    if (this.orientador !== null) {
      formData.append('orientador', String(this.orientador));
    }
    if (this.coorientador !== null) {
      formData.append('coorientador', String(this.coorientador));
    }
    if (this.presidente !== null) {
      formData.append('presidente', String(this.presidente));
    }
    if (this.primeiroMembro !== null) {
      formData.append('primeiro_membro', String(this.primeiroMembro));
    }
    if (this.segundoMembro !== null) {
      formData.append('segundo_membro', String(this.segundoMembro));
    }
    if (this.semestreLetivoDefesa) {
      formData.append('semestre_letivo_defesa', this.semestreLetivoDefesa);
    }
    if (this.arquivo) {
      formData.append('arquivo', this.arquivo);
    }

    this.saving = true;
    this.errorMessage = '';
    this.catalog.createTcc(formData).subscribe({
      next: () => {
        this.saving = false;
        this.saved.emit();
      },
      error: (error: unknown) => {
        this.saving = false;
        this.errorMessage = this.describeError(error);
      },
    });
  }

  private describeError(error: unknown): string {
    if (!(error instanceof HttpErrorResponse)) {
      return 'Não foi possível cadastrar o TCC. Tente novamente.';
    }

    const payload: unknown = error.error;
    if (payload && typeof payload === 'object') {
      const details = Object.entries(payload).flatMap(([field, value]) => {
        if (Array.isArray(value)) {
          return value.map((message: unknown) => `${field}: ${String(message)}`);
        }
        return typeof value === 'string' ? [`${field}: ${value}`] : [];
      });
      if (details.length > 0) {
        return details.join(' ');
      }
    }

    return `Não foi possível cadastrar o TCC (erro ${error.status}). Tente novamente.`;
  }
}
