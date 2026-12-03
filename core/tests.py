import tempfile
from pathlib import Path

from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import override_settings
from django.urls import reverse
from rest_framework.test import APITestCase

from .models import Aluno, Curso, Departamento, Professor, TCC, UnidadeAcademica


class TCCRegistrationTests(APITestCase):
    def setUp(self):
        unidade = UnidadeAcademica.objects.create(nome="Instituto de Teste", sigla="IT")
        departamento = Departamento.objects.create(
            nome="Departamento de Teste",
            sigla="DT",
            unidade_academica=unidade,
        )
        curso = Curso.objects.create(
            nome="Curso de Teste",
            sigla="CT",
            codigo="CURSO-TESTE",
        )
        self.aluno = Aluno.objects.create(
            nome="Ana Silva",
            matricula="20260001",
            curso=curso,
        )
        self.professores = [
            Professor.objects.create(
                nome=f"Professor {index}",
                departamento=departamento,
            )
            for index in range(1, 5)
        ]

    def test_create_tcc_with_pdf_upload(self):
        with tempfile.TemporaryDirectory() as media_root:
            with override_settings(MEDIA_ROOT=media_root):
                response = self.client.post(
                    reverse("tcc-list"),
                    {
                        "titulo": "Sistema de gestão acadêmica",
                        "resumo": "Resumo do trabalho.",
                        "palavras_chave": "gestão; sistemas",
                        "tipo": "MONOGRAFIA",
                        "idioma": "PT",
                        "aluno": self.aluno.pk,
                        "orientador": self.professores[0].pk,
                        "presidente": self.professores[1].pk,
                        "primeiro_membro": self.professores[2].pk,
                        "segundo_membro": self.professores[3].pk,
                        "arquivo": SimpleUploadedFile(
                            "trabalho.pdf",
                            b"%PDF-1.4\nConteudo de teste\n",
                            content_type="application/pdf",
                        ),
                    },
                    format="multipart",
                )

                self.assertEqual(response.status_code, 201, response.data)
                tcc = TCC.objects.get(pk=response.data["id"])
                self.assertEqual(tcc.status, "0")
                self.assertTrue(Path(tcc.arquivo.path).is_file())

    def test_update_tcc_status(self):
        tcc = TCC.objects.create(
            titulo="Sistema de gestão acadêmica",
            resumo="Resumo do trabalho.",
            palavras_chave="gestão; sistemas",
            tipo="MONOGRAFIA",
            idioma="PT",
            aluno=self.aluno,
            orientador=self.professores[0],
            presidente=self.professores[1],
            primeiro_membro=self.professores[2],
            segundo_membro=self.professores[3],
        )

        response = self.client.patch(
            reverse("tcc-detail", kwargs={"pk": tcc.pk}),
            {"status": "2"},
            format="json",
        )

        self.assertEqual(response.status_code, 200, response.data)
        tcc.refresh_from_db()
        self.assertEqual(tcc.status, "2")
        self.assertEqual(response.data["status_display"], "Aprovado")
