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

export type SectionKey =
  | 'alunos'
  | 'professores'
  | 'cursos'
  | 'departamentos'
  | 'unidades'
  | 'tccs';
