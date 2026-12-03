import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { forkJoin, Observable } from 'rxjs';
import { environment } from '../environments/environment';
import {
  Aluno,
  Curso,
  Departamento,
  Professor,
  Tcc,
  TccStatistics,
  UnidadeAcademica,
  WorkspaceData,
} from './models';

@Injectable({ providedIn: 'root' })
export class CatalogService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = environment.apiUrl;

  loadWorkspace(): Observable<WorkspaceData> {
    return forkJoin({
      alunos: this.http.get<Aluno[]>(`${this.apiUrl}/alunos/`),
      professores: this.http.get<Professor[]>(`${this.apiUrl}/professores/`),
      cursos: this.http.get<Curso[]>(`${this.apiUrl}/cursos/`),
      departamentos: this.http.get<Departamento[]>(`${this.apiUrl}/departamentos/`),
      unidades: this.http.get<UnidadeAcademica[]>(`${this.apiUrl}/unidades-academicas/`),
      tccs: this.http.get<Tcc[]>(`${this.apiUrl}/tccs/`),
    });
  }

  loadTccStatistics(): Observable<TccStatistics> {
    return this.http.get<TccStatistics>(`${this.apiUrl}/tccs/estatisticas/`);
  }

  createTcc(formData: FormData): Observable<Tcc> {
    return this.http.post<Tcc>(`${this.apiUrl}/tccs/`, formData);
  }

  updateTccStatus(id: number, status: string): Observable<Tcc> {
    return this.http.patch<Tcc>(`${this.apiUrl}/tccs/${id}/`, { status });
  }
}
