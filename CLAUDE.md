# CV

**Plano (MUST, único): ler `C:\Users\quent\Obsidian\Nuno\Claude\CV Plano.md` no início da sessão; actualizá-lo (e o campo `revisto`) a cada marco, no mesmo passo; ≤80 linhas; nunca criar outro plano.**

Site estático (Jekyll / GitHub Pages): CV, escritos e activismo. Publicado em **coolio1.github.io** (repo público `coolio1/coolio1.github.io`). Comandos Jekyll: skill `/jekyll`; `baseurl` vazio.

## Dados e geradores
- Fonte autoritativa das publicações: `C:\Users\<nome>\Zotero\export.json` (Zotero: `File → Export Library → Better CSL JSON`). Alternativa: `update_zotero.py` (lê `zotero.sqlite`; Zotero DEVE estar fechado).
- `site_data.py`: funções puras partilhadas (`load_items`, `categorize`, `format_apa`, `render_items`, `render_featured`); importado pelos geradores.
- `generate_site.py` → `index.html`, `escritos.html`; overrides manuais de datas para 4 itens sem data no export.
- `generate_activismo_parque.py` → `activismo-parque.html`; `generate_activismo_quercus.py` → `activismo-quercus.html`.
- `convert_one.py`, `convert_parque.py`, `convert_quercus.py`: doc→PDF (Word COM). `copy_images.py`, `copy_pdfs.py`: cópia para o repo. `extract_texts.py` (chama `extract_single.py`) → `data/` (JSON).
- Pastas: `pdfs/` (+ `pdfs/activismo/`), `img/` (capas), `logos/`, `covers/`.
- PDFs originais: `C:\Users\<nome>\OneDrive\Documentos\Escritos (versoes finais)` (read-only, nunca modificar) → copiar para `pdfs/` antes de processar.
- Publicações: ordem cronológica inversa.

## Publicar
1. Actualizar Zotero e exportar (ou `update_zotero.py`).
2. `python generate_site.py` (+ geradores de activismo, se necessário).
3. Abrir o HTML localmente; confirmar links relativos e formatação (`python -m http.server` se necessário).
4. Commit local; push só pelo utilizador: `! python ~/.claude/scripts/publicar.py cv` (repo público, fora do hook de push).

## Repositório
- `.nojekyll` desactiva o processamento Jekyll; manter mesmo assim o `exclude` do `_config.yml` (`*.py`, `data/`, …).
- Site irmão: Porto Verde (`coolio1/porto_areas_verdes_mudanca`).
