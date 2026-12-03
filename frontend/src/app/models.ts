export interface UnidadeAcademica {
  id: number;
  nome: string;
  sigla: string;
}

export interface Departamento {
  id: number;
  nome: string;
  sigla: string;
  unidade_academica: number;
}

export interface Curso {
  id: number;
  nome: string;
  sigla: string;
  codigo: string;
}

export interface Aluno {
  id: number;
  nome: string;
  matricula: string;
  curso: number;
}

export interface Professor {
  id: number;
  nome: string;
  departamento: number;
}

export interface Tcc {
  id: number;
  titulo: string;
  resumo: string;
  palavras_chave: string;
  tipo: string;
  tipo_display?: string;
  idioma: string;
  idioma_display?: string;
  aluno: number;
  orientador: number;
  coorientador: number | null;
  presidente: number;
  primeiro_membro: number;
  segundo_membro: number;
  semestre_letivo_defesa: string | null;
  status: string;
  status_display?: string;
  arquivo: string | null;
}

export interface WorkspaceData {
  alunos: Aluno[];
  professores: Professor[];
  cursos: Curso[];
  departamentos: Departamento[];
  unidades: UnidadeAcademica[];
  tccs: Tcc[];
}

export interface TccStatistics {
  total_geral: number;
  por_status: Record<string, number>;
  por_tipo: Record<string, number>;
  por_idioma: Record<string, number>;
  por_semestre: Record<string, number>;
  por_orientador: Record<string, number>;
  por_coorientador: Record<string, number>;
  por_curso: Record<string, number>;
  por_departamento: Record<string, number>;
  por_unidade_academica: Record<string, number>;
}

export type SectionKey =
  | 'dashboard'
  | 'alunos'
  | 'professores'
  | 'cursos'
  | 'departamentos'
  | 'unidades'
  | 'tccs';
