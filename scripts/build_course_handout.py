"""Собрать автономный HTML для маршрута аналитика из рабочих папок курса."""

from argparse import ArgumentParser
from html import escape
from pathlib import Path
from subprocess import run

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'dist' / 'AI-Frontier-практикум.html'


def render(source: str) -> str:
    return run(
        ['pandoc', '--from=markdown-auto_identifiers', '--to=html5', '--shift-heading-level-by=1',
         '--syntax-highlighting=none'],
        input=source, text=True, capture_output=True, check=True,
    ).stdout


def read(path: Path, links: dict[str, str] | None = None) -> str:
    text = path.read_text(encoding='utf-8')
    if links:
        for old, new in links.items():
            text = text.replace(f']({old})', f']({new})')
    return text


def section(slug: str, task: str, control: str, solution: str) -> str:
    return f'''<section id="{slug}">
{render(task)}
<details id="{slug}-control">
<summary>Контрольный случай · откройте после первого решения</summary>
{render(control)}
</details>
<details id="{slug}-solution">
<summary>Разбор · откройте после контроля</summary>
{render(solution)}
</details>
</section>'''


def fixtures(folder: Path, names: tuple[str, ...]) -> str:
    return '\n'.join(
        f'## {name}\n\n```json\n{read(folder / "fixtures" / f"{name}.json")}```\n'
        for name in names
    )


def course_roots() -> tuple[Path, Path]:
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('--rag-root', type=Path, default=ROOT.parent / 'rag-manual-lab')
    parser.add_argument('--agents-root', type=Path, default=ROOT.parent / 'agents-manual-lab')
    args = parser.parse_args()
    return args.rag_root.resolve(), args.agents_root.resolve()


def build(rag_root: Path, agents_root: Path) -> str:
    rag = rag_root / 'docs'
    agents = agents_root / 'labs'
    llm = ROOT / 'labs' / 'order-facts'
    refund = agents / 'refund-replay'
    invoice = agents / 'invoice-transfer'
    llm_links = {
        'analyst-control.md': '#llm-control',
        'solution.md': '#llm-solution',
        'format.ts': 'https://github.com/ilyautov/llm-manual-lab#readme',
        'verify.ts': '#llm-solution',
        'attempt.ts': '#llm',
        '../../docs/live-lab.md': 'https://github.com/ilyautov/llm-manual-lab/blob/main/docs/live-lab.md',
    }
    rag_links = {
        'holdout-analyst-control.md': '#rag-control',
        'holdout-solution.md': '#rag-solution',
    }
    agent_links = {
        'analyst-control.md': '#refund-control',
        'solution.md': '#refund-solution',
        'attempt.ts': '#refund',
        '../invoice-transfer.md': '#invoice',
    }

    invoice_task = '''# Итоговая работа · счёт поставщика

Вы согласуете счёт на частичную поставку. Все суммы в копейках. Откройте
документы и сохранённый черновик. Сверьте каждую выставленную строку с
действующей редакцией и отдельно проверьте итог. Сдайте таблицу
«строка счёта | действующий источник | расхождение | действие», решение
и правило приёмки. После сдачи примените то же правило к контрольному счёту.
'''
    content = [
        section('llm', read(llm / 'analyst.md', llm_links), read(llm / 'analyst-control.md'),
                read(llm / 'solution.md', llm_links)),
        section('rag', read(rag / 'holdout-analyst.md', rag_links), read(rag / 'holdout-analyst-control.md'),
                read(rag / 'holdout-solution.md')),
        section('refund', read(refund / 'analyst.md', agent_links), read(refund / 'analyst-control.md'),
                read(refund / 'solution.md', agent_links)),
        section('invoice', invoice_task + fixtures(invoice, ('request', 'spec-v1', 'spec-v2', 'approval', 'invoice'))
                + '\n' + read(invoice / 'chat-sample.md'),
                fixtures(invoice, ('invoice-control',)) + '\nПосле собственной сверки прочитайте черновик.\n\n'
                + read(invoice / 'chat-control-sample.md'), read(invoice / 'solution.md')),
    ]
    title = escape('AI Frontier · практикум для аналитика и руководителя')
    return f'''<!doctype html>
<html lang="ru">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title}</title>
<style>
body {{ font: 1rem/1.6 system-ui, sans-serif; margin: 2rem auto; padding: 0 1.25rem; max-width: 52rem; color: #1f2724; }}
a {{ color: #164f75; }} header, section {{ margin-bottom: 3rem; }}
details {{ border: 1px solid #bcc5bf; padding: .75rem 1rem; margin: 1rem 0; }}
summary {{ cursor: pointer; font-weight: 650; }}
pre {{ white-space: pre-wrap; overflow-wrap: anywhere; background: #f1f3ef; padding: 1rem; }}
table {{ border-collapse: collapse; }} td, th {{ border: 1px solid #bcc5bf; padding: .5rem; text-align: left; }}
</style>
<header>
<h1>{title}</h1>
<p>Записывайте первый вывод до открытия контроля. После контроля сверьте решение с разбором.</p>
<nav aria-label="Практикумы"><ol>
<li><a href="#llm">Факт в отчёте</a></li>
<li><a href="#rag">Поиск и контекст</a></li>
<li><a href="#refund">Возврат после падения</a></li>
<li><a href="#invoice">Счёт поставщика</a></li>
<li><a href="#record">Карта наблюдения</a></li>
</ol></nav>
</header>
{''.join(content)}
<section id="record">{render(read(ROOT / 'docs' / 'course-pilot-record.md'))}</section>
</html>
'''


if __name__ == '__main__':
    page = build(*course_roots())
    OUT.parent.mkdir(exist_ok=True)
    OUT.write_text(page, encoding='utf-8')
    print(OUT)
