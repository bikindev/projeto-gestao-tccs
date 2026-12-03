import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CatalogService } from './catalog.service';
import { TccFormComponent } from './tcc-form.component';
import {
  Aluno,
  Curso,
  Departamento,
  Professor,
  SectionKey,
  Tcc,
  TccStatistics,
  UnidadeAcademica,
  WorkspaceData,
} from './models';
import { environment } from '../environments/environment';

interface DashboardGroup {
  title: string;
  description: string;
  rows: { label: string; count: number; width: number; share: number }[];
}

interface DashboardStatusSegment {
  label: string;
  count: number;
  percent: number;
  color: string;
  dasharray: string;
  dashoffset: number;
}

interface SemesterPoint {
  label: string;
  count: number;
  x: number;
  y: number;
}

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, FormsModule, TccFormComponent],
  templateUrl: './app.component.html',
  styleUrl: './app.component.css',
})
export class AppComponent implements OnInit {
  private readonly catalog = inject(CatalogService);

  readonly sections: { key: SectionKey; label: string; icon: string }[] = [
    { key: 'dashboard', label: 'Dashboard', icon: 'chart' },
    { key: 'alunos', label: 'Alunos', icon: 'people' },
    { key: 'professores', label: 'Professores', icon: 'person' },
    { key: 'cursos', label: 'Cursos', icon: 'book' },
    { key: 'departamentos', label: 'Departamentos', icon: 'building' },
    { key: 'unidades', label: 'Unidades acadêmicas', icon: 'campus' },
    { key: 'tccs', label: 'TCCs', icon: 'document' },
  ];

  readonly statuses = [
    { value: 'all', label: 'Todos os status' },
    { value: '0', label: 'Em elaboração' },
    { value: '1', label: 'Enviado' },
    { value: '2', label: 'Aprovado' },
    { value: '3', label: 'Reprovado' },
  ];
  readonly editableStatuses = this.statuses.filter((status) => status.value !== 'all');

  readonly apiOrigin = environment.apiOrigin;
  activeSection: SectionKey = 'alunos';
  searchTerm = '';
  statusFilter = 'all';
  tccCourseFilter = 'all';
  tccStudentFilter = 'all';
  tccAdvisorFilter = 'all';
  tccTypeFilter = 'all';
  tccSemesterFilter = 'all';
  loading = true;
  errorMessage = '';
  statisticsLoading = true;
  statisticsError = '';
  statistics: TccStatistics | null = null;
  showTccForm = false;
  readonly statusSelections: Record<number, string | undefined> = {};
  readonly statusUpdateErrors: Record<number, string> = {};
  readonly savingStatusIds = new Set<number>();
  private studentTccCountsById = new Map<number, number>();
  private advisorTccCountsById = new Map<number, number>();
  data: WorkspaceData = {
    alunos: [],
    professores: [],
    cursos: [],
    departamentos: [],
    unidades: [],
    tccs: [],
  };

  ngOnInit(): void {
    this.reload();
  }

  reload(): void {
    this.loading = true;
    this.errorMessage = '';
    this.catalog.loadWorkspace().subscribe({
      next: (data) => {
        this.data = data;
        this.rebuildRelatedTccCounts();
        this.loading = false;
      },
      error: () => {
        this.errorMessage =
          'Não foi possível carregar os dados. Confirme se a API Django está em execução e tente novamente.';
        this.loading = false;
      },
    });
    this.statisticsLoading = true;
    this.statisticsError = '';
    this.catalog.loadTccStatistics().subscribe({
      next: (statistics) => {
        this.statistics = statistics;
        this.statisticsLoading = false;
      },
      error: () => {
        this.statisticsError =
          'Não foi possível carregar as estatísticas. Tente atualizar os dados novamente.';
        this.statisticsLoading = false;
      },
    });
  }

  selectSection(section: SectionKey): void {
    this.activeSection = section;
    this.searchTerm = '';
    this.clearTccFilters();
    this.showTccForm = false;
  }

  navigateToStudentTccs(studentId: number): void {
    this.selectSection('tccs');
    this.tccStudentFilter = String(studentId);
  }

  navigateToAdvisorTccs(advisorId: number): void {
    this.selectSection('tccs');
    this.tccAdvisorFilter = String(advisorId);
  }

  clearTccFilters(): void {
    this.statusFilter = 'all';
    this.tccCourseFilter = 'all';
    this.tccStudentFilter = 'all';
    this.tccAdvisorFilter = 'all';
    this.tccTypeFilter = 'all';
    this.tccSemesterFilter = 'all';
  }

  clearSearchAndTccFilters(): void {
    this.searchTerm = '';
    this.clearTccFilters();
  }

  get hasActiveTccFilters(): boolean {
    return (
      this.statusFilter !== 'all' ||
      this.tccCourseFilter !== 'all' ||
      this.tccStudentFilter !== 'all' ||
      this.tccAdvisorFilter !== 'all' ||
      this.tccTypeFilter !== 'all' ||
      this.tccSemesterFilter !== 'all'
    );
  }

  onTccSaved(): void {
    this.showTccForm = false;
    this.activeSection = 'tccs';
    this.reload();
  }

  changeTccStatus(tcc: Tcc, status: string): void {
    if (
      status === tcc.status ||
      this.savingStatusIds.has(tcc.id) ||
      !this.editableStatuses.some((option) => option.value === status)
    ) {
      return;
    }

    this.statusSelections[tcc.id] = status;
    delete this.statusUpdateErrors[tcc.id];
    this.savingStatusIds.add(tcc.id);

    this.catalog.updateTccStatus(tcc.id, status).subscribe({
      next: (updatedTcc) => {
        tcc.status = updatedTcc.status;
        tcc.status_display = updatedTcc.status_display;
        delete this.statusSelections[tcc.id];
        this.savingStatusIds.delete(tcc.id);
      },
      error: () => {
        delete this.statusSelections[tcc.id];
        this.statusUpdateErrors[tcc.id] =
          'Não foi possível salvar o novo status. O valor anterior foi mantido.';
        this.savingStatusIds.delete(tcc.id);
      },
    });
  }

  get sectionLabel(): string {
    return this.sections.find((section) => section.key === this.activeSection)?.label ?? '';
  }

  get sectionDescription(): string {
    const descriptions: Record<SectionKey, string> = {
      dashboard: 'Acompanhe os indicadores e a distribuição dos trabalhos acadêmicos.',
      alunos: 'Consulte estudantes e seus cursos de graduação.',
      professores: 'Encontre docentes e seus departamentos.',
      cursos: 'Explore os cursos disponíveis no catálogo.',
      departamentos: 'Consulte os departamentos e suas unidades acadêmicas.',
      unidades: 'Conheça as unidades acadêmicas cadastradas.',
      tccs: 'Pesquise trabalhos, acompanhe o status e acesse os arquivos.',
    };
    return descriptions[this.activeSection];
  }

  get searchPlaceholder(): string {
    const placeholders: Record<SectionKey, string> = {
      dashboard: 'Buscar no dashboard',
      alunos: 'Buscar por nome, matrícula ou curso',
      professores: 'Buscar por nome ou departamento',
      cursos: 'Buscar por nome, sigla ou código',
      departamentos: 'Buscar por nome, sigla ou unidade',
      unidades: 'Buscar por nome ou sigla',
      tccs: 'Buscar por título, aluno, orientador ou palavra-chave',
    };
    return placeholders[this.activeSection];
  }

  get totalRecords(): number {
    return this.activeSection === 'dashboard'
      ? this.statistics?.total_geral ?? 0
      : this.data[this.activeSection].length;
  }

  recordCount(section: SectionKey): number {
    return section === 'dashboard' ? 0 : this.data[section].length;
  }

  get filteredAlunos(): Aluno[] {
    return this.data.alunos.filter((aluno) =>
      this.matches(
        this.searchTerm,
        aluno.nome,
        aluno.matricula,
        this.cursoNome(aluno.curso),
      ),
    );
  }

  get filteredProfessores(): Professor[] {
    return this.data.professores.filter((professor) =>
      this.matches(
        this.searchTerm,
        professor.nome,
        this.departamentoNome(professor.departamento),
        this.unidadeNomeForProfessor(professor),
      ),
    );
  }

  get filteredCursos(): Curso[] {
    return this.data.cursos.filter((curso) =>
      this.matches(this.searchTerm, curso.nome, curso.sigla, curso.codigo),
    );
  }

  get filteredDepartamentos(): Departamento[] {
    return this.data.departamentos.filter((departamento) =>
      this.matches(
        this.searchTerm,
        departamento.nome,
        departamento.sigla,
        this.unidadeNome(departamento.unidade_academica),
      ),
    );
  }

  get filteredUnidades(): UnidadeAcademica[] {
    return this.data.unidades.filter((unidade) =>
      this.matches(this.searchTerm, unidade.nome, unidade.sigla),
    );
  }

  get filteredTccs(): Tcc[] {
    return this.data.tccs.filter((tcc) => {
      const matchesStatus = this.statusFilter === 'all' || tcc.status === this.statusFilter;
      const student = this.data.alunos.find((item) => item.id === tcc.aluno);
      const matchesCourse =
        this.tccCourseFilter === 'all' ||
        student?.curso === Number(this.tccCourseFilter);
      const matchesStudent =
        this.tccStudentFilter === 'all' ||
        tcc.aluno === Number(this.tccStudentFilter);
      const matchesAdvisor =
        this.tccAdvisorFilter === 'all' ||
        tcc.orientador === Number(this.tccAdvisorFilter);
      const matchesType = this.tccTypeFilter === 'all' || tcc.tipo === this.tccTypeFilter;
      const matchesSemester =
        this.tccSemesterFilter === 'all' ||
        tcc.semestre_letivo_defesa === this.tccSemesterFilter;
      return (
        matchesStatus &&
        matchesCourse &&
        matchesStudent &&
        matchesAdvisor &&
        matchesType &&
        matchesSemester &&
        this.matches(
          this.searchTerm,
          tcc.titulo,
          tcc.resumo,
          tcc.palavras_chave,
          tcc.tipo_display || tcc.tipo,
          this.alunoNome(tcc.aluno),
          this.professorNome(tcc.orientador),
          student ? this.cursoNome(student.curso) : '',
        )
      );
    });
  }

  get tccCourseOptions(): Curso[] {
    const courseIds = new Set(
      this.data.tccs
        .map((tcc) => this.data.alunos.find((aluno) => aluno.id === tcc.aluno)?.curso)
        .filter((courseId): courseId is number => courseId !== undefined),
    );
    return this.data.cursos
      .filter((course) => courseIds.has(course.id))
      .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
  }

  get tccStudentOptions(): Aluno[] {
    const studentIds = new Set(this.data.tccs.map((tcc) => tcc.aluno));
    return this.data.alunos
      .filter((student) => studentIds.has(student.id))
      .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
  }

  get tccAdvisorOptions(): Professor[] {
    const advisorIds = new Set(this.data.tccs.map((tcc) => tcc.orientador));
    return this.data.professores
      .filter((professor) => advisorIds.has(professor.id))
      .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
  }

  get tccTypeOptions(): { value: string; label: string }[] {
    const types = new Map<string, string>();
    for (const tcc of this.data.tccs) {
      if (tcc.tipo) {
        types.set(tcc.tipo, tcc.tipo_display || tcc.tipo);
      }
    }
    return Array.from(types, ([value, label]) => ({ value, label })).sort((a, b) =>
      a.label.localeCompare(b.label, 'pt-BR'),
    );
  }

  get tccSemesterOptions(): string[] {
    return Array.from(
      new Set(
        this.data.tccs
          .map((tcc) => tcc.semestre_letivo_defesa)
          .filter((semester): semester is string => !!semester),
      ),
    ).sort((a, b) => a.localeCompare(b, 'pt-BR', { numeric: true }));
  }

  studentTccCount(studentId: number): number {
    return this.studentTccCountsById.get(studentId) ?? 0;
  }

  advisorTccCount(advisorId: number): number {
    return this.advisorTccCountsById.get(advisorId) ?? 0;
  }

  exportFilteredTccs(): void {
    const rows: unknown[][] = [
      [
        'Título',
        'Aluno(a)',
        'Matrícula',
        'Curso',
        'Orientador(a)',
        'Coorientador(a)',
        'Tipo',
        'Idioma',
        'Semestre da defesa',
        'Status',
        'Palavras-chave',
        'Arquivo',
      ],
      ...this.filteredTccs.map((tcc) => {
        const student = this.data.alunos.find((item) => item.id === tcc.aluno);
        return [
          tcc.titulo,
          this.alunoNome(tcc.aluno),
          student?.matricula ?? '',
          student ? this.cursoNome(student.curso) : '',
          this.professorNome(tcc.orientador),
          this.professorNome(tcc.coorientador),
          tcc.tipo_display || tcc.tipo,
          tcc.idioma_display || tcc.idioma,
          tcc.semestre_letivo_defesa ?? '',
          this.statusLabel(tcc),
          tcc.palavras_chave,
          tcc.arquivo ? this.fileUrl(tcc.arquivo) : '',
        ];
      }),
    ];
    const csv = `\uFEFF${rows
      .map((row) => row.map((value) => this.csvCell(value)).join(';'))
      .join('\r\n')}`;
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const downloadUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = downloadUrl;
    const today = new Date();
    const localDate = [
      today.getFullYear(),
      String(today.getMonth() + 1).padStart(2, '0'),
      String(today.getDate()).padStart(2, '0'),
    ].join('-');
    link.download = `tccs-filtrados-${localDate}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 0);
  }

  get resultCount(): number {
    switch (this.activeSection) {
      case 'alunos':
        return this.filteredAlunos.length;
      case 'professores':
        return this.filteredProfessores.length;
      case 'cursos':
        return this.filteredCursos.length;
      case 'departamentos':
        return this.filteredDepartamentos.length;
      case 'unidades':
        return this.filteredUnidades.length;
      case 'tccs':
        return this.filteredTccs.length;
      case 'dashboard':
        return 0;
    }
  }

  get approvedTccs(): number {
    return this.countStatuses('aprov');
  }

  get activeTccs(): number {
    return this.countStatuses('elabora', 'enviado');
  }

  get semesterCount(): number {
    return Object.keys(this.statistics?.por_semestre ?? {}).length;
  }

  get dashboardStatusSegments(): DashboardStatusSegment[] {
    const values = Object.entries(this.statistics?.por_status ?? {})
      .map(([label, count]) => ({ label, count }))
      .filter((item) => item.count > 0)
      .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, 'pt-BR'));
    const total = values.reduce((sum, item) => sum + item.count, 0);
    const circumference = 2 * Math.PI * 43;
    const colors = ['#4f8064', '#d2ae62', '#8196ad', '#bd7869'];
    let offset = 0;

    return values.map((item, index) => {
      const length = total ? (item.count / total) * circumference : 0;
      const segment = {
        ...item,
        percent: total ? Math.round((item.count / total) * 100) : 0,
        color: colors[index % colors.length],
        dasharray: `${length} ${circumference - length}`,
        dashoffset: -offset,
      };
      offset += length;
      return segment;
    });
  }

  get dashboardSemesterPoints(): SemesterPoint[] {
    const values = Object.entries(this.statistics?.por_semestre ?? {})
      .map(([label, count]) => ({ label, count }))
      .sort((a, b) => a.label.localeCompare(b.label, 'pt-BR', { numeric: true }))
      .slice(-8);
    if (values.length === 0) {
      return [];
    }

    const maximum = Math.max(...values.map((item) => item.count), 1);
    const left = 34;
    const right = 584;
    const top = 20;
    const bottom = 168;

    return values.map((item, index) => ({
      ...item,
      x: values.length === 1 ? (left + right) / 2 : left + (index / (values.length - 1)) * (right - left),
      y: bottom - (item.count / maximum) * (bottom - top),
    }));
  }

  get dashboardSemesterPath(): string {
    return this.dashboardSemesterPoints
      .map((point, index) => `${index === 0 ? 'M' : 'L'} ${point.x} ${point.y}`)
      .join(' ');
  }

  get dashboardSemesterArea(): string {
    const points = this.dashboardSemesterPoints;
    if (points.length === 0) {
      return '';
    }
    return `${this.dashboardSemesterPath} L ${points[points.length - 1].x} 178 L ${points[0].x} 178 Z`;
  }

  get dashboardGroups(): DashboardGroup[] {
    if (!this.statistics) {
      return [];
    }

    return [
      this.createDashboardGroup('Trabalhos por status', 'Situação atual dos TCCs', this.statistics.por_status),
      this.createDashboardGroup('Trabalhos por tipo', 'Distribuição por modalidade', this.statistics.por_tipo),
      this.createDashboardGroup('Trabalhos por idioma', 'Idioma registrado nos trabalhos', this.statistics.por_idioma),
      this.createDashboardGroup('Defesas por semestre', 'Semestre letivo informado para defesa', this.statistics.por_semestre),
      this.createDashboardGroup('Por curso', 'Cursos com trabalhos cadastrados', this.statistics.por_curso),
      this.createDashboardGroup('Por orientador', 'Docentes que orientam trabalhos', this.statistics.por_orientador),
      this.createDashboardGroup('Por coorientador', 'Docentes que coorientam trabalhos', this.statistics.por_coorientador),
      this.createDashboardGroup('Por departamento', 'Departamentos vinculados aos orientadores', this.statistics.por_departamento),
      this.createDashboardGroup('Por unidade acadêmica', 'Unidades vinculadas aos trabalhos', this.statistics.por_unidade_academica),
    ];
  }

  cursoNome(id: number): string {
    return this.data.cursos.find((curso) => curso.id === id)?.nome ?? 'Curso não encontrado';
  }

  departamentoNome(id: number): string {
    return this.data.departamentos.find((departamento) => departamento.id === id)?.nome ??
      'Departamento não encontrado';
  }

  departamentoSigla(id: number): string {
    return this.data.departamentos.find((departamento) => departamento.id === id)?.sigla ?? '—';
  }

  unidadeNome(id: number): string {
    return this.data.unidades.find((unidade) => unidade.id === id)?.nome ??
      'Unidade não encontrada';
  }

  alunoNome(id: number): string {
    return this.data.alunos.find((aluno) => aluno.id === id)?.nome ?? 'Aluno não encontrado';
  }

  professorNome(id: number | null): string {
    if (id === null) {
      return '—';
    }
    return this.data.professores.find((professor) => professor.id === id)?.nome ??
      'Professor não encontrado';
  }

  unidadeNomeForProfessor(professor: Professor): string {
    const departamento = this.data.departamentos.find(
      (item) => item.id === professor.departamento,
    );
    return departamento ? this.unidadeNome(departamento.unidade_academica) : '';
  }

  departmentCount(unitId: number): number {
    return this.data.departamentos.filter(
      (departamento) => departamento.unidade_academica === unitId,
    ).length;
  }

  statusLabel(tcc: Tcc): string {
    return tcc.status_display ??
      this.statuses.find((status) => status.value === tcc.status)?.label ??
      'Status desconhecido';
  }

  statusClass(status: string): string {
    const classes: Record<string, string> = {
      '0': 'status-draft',
      '1': 'status-submitted',
      '2': 'status-approved',
      '3': 'status-rejected',
    };
    return classes[status] ?? 'status-draft';
  }

  fileUrl(file: string): string {
    return new URL(file, this.apiOrigin).toString();
  }

  private matches(term: string, ...values: (string | null | undefined)[]): boolean {
    const normalizedTerm = this.normalize(term);
    return (
      normalizedTerm.length === 0 ||
      values.some((value) => this.normalize(value ?? '').includes(normalizedTerm))
    );
  }

  private normalize(value: string): string {
    return value
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLocaleLowerCase('pt-BR')
      .trim();
  }

  private csvCell(value: unknown): string {
    return `"${String(value ?? '').replace(/"/g, '""')}"`;
  }

  private rebuildRelatedTccCounts(): void {
    this.studentTccCountsById = new Map();
    this.advisorTccCountsById = new Map();
    for (const tcc of this.data.tccs) {
      this.studentTccCountsById.set(
        tcc.aluno,
        (this.studentTccCountsById.get(tcc.aluno) ?? 0) + 1,
      );
      this.advisorTccCountsById.set(
        tcc.orientador,
        (this.advisorTccCountsById.get(tcc.orientador) ?? 0) + 1,
      );
    }
  }

  private countStatuses(...terms: string[]): number {
    return Object.entries(this.statistics?.por_status ?? {}).reduce(
      (total, [status, count]) =>
        terms.some((term) => this.normalize(status).includes(term)) ? total + count : total,
      0,
    );
  }

  private createDashboardGroup(
    title: string,
    description: string,
    values: Record<string, number>,
  ): DashboardGroup {
    const allRows = Object.entries(values)
      .map(([label, count]) => ({
        label: !label.trim() || label.toLocaleLowerCase('pt-BR') === 'none'
          ? 'Não informado'
          : label.trim(),
        count,
        share: this.statistics?.total_geral
          ? Math.round((count / this.statistics.total_geral) * 100)
          : 0,
      }))
      .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, 'pt-BR'));
    const maximum = Math.max(...allRows.map((row) => row.count), 0);

    return {
      title,
      description,
      rows: allRows.map((row) => ({
        ...row,
        width: maximum ? Math.max((row.count / maximum) * 100, 2) : 0,
      })),
    };
  }
}
