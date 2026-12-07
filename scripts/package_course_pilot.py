"""Собрать локальные раздаточные материалы для читательского пилота."""

from pathlib import Path
from subprocess import check_output
from zipfile import ZIP_DEFLATED, ZipFile

from build_course_handout import OUT, ROOT, build, course_roots

COURSE_FILES = {
    'llm-manual-lab': ('docs/course-pilot', 'docs/series-', 'labs/order-facts/', 'scripts/build_course_handout.py',
                'scripts/package_course_pilot.py', 'tests/order-facts.test.ts'),
    'rag-manual-lab': ('docs/holdout', 'src/holdout', 'test/holdout.test.ts'),
    'agents-manual-lab': ('labs/invoice-transfer', 'labs/refund-replay/', 'labs/series-references.md',
                                     'test/invoice-transfer.test.ts', 'test/refund-replay-lab.test.ts'),
}


def tracked_files(folder: Path, extras: tuple[str, ...]) -> list[str]:
    tracked = check_output(['git', 'ls-files', '-z'], cwd=folder).decode('utf-8').split('\0')
    new = check_output(['git', 'ls-files', '-z', '--others', '--exclude-standard'],
                       cwd=folder).decode('utf-8').split('\0')
    return sorted(set(filter(None, tracked)) | {name for name in new if name.startswith(extras)})


def package_engineer(rag_root: Path, agents_root: Path) -> Path:
    folders = {'llm-manual-lab': ROOT, 'rag-manual-lab': rag_root, 'agents-manual-lab': agents_root}
    archive = OUT.parent / 'AI-Frontier-инженер.zip'
    with ZipFile(archive, 'w', compression=ZIP_DEFLATED, compresslevel=6) as output:
        output.writestr(
            'СТАРТ.md',
            '# Практикум AI Frontier\n\n'
            '[Карта маршрута](llm-manual-lab/docs/series-route.md)\n\n'
            'Нужен Node.js 24. Запускайте команды из папки практикума и делайте правки в своей копии.\n',
        )
        for name, extras in COURSE_FILES.items():
            folder = folders[name]
            for filename in tracked_files(folder, extras):
                path = folder / filename
                if not path.is_file() or path.is_symlink():
                    continue
                if name == 'llm-manual-lab' and filename in ('docs/series-route.md', 'docs/series-index.md'):
                    content = path.read_text(encoding='utf-8')
                    for sibling in ('rag-manual-lab', 'agents-manual-lab'):
                        content = content.replace(
                            f'https://github.com/ilyautov/{sibling}/blob/main/', f'../../{sibling}/',
                        )
                    output.writestr(f'{name}/{filename}', content)
                else:
                    output.write(path, f'{name}/{filename}')
    return archive


if __name__ == '__main__':
    roots = course_roots()
    page = build(*roots)
    OUT.parent.mkdir(exist_ok=True)
    OUT.write_text(page, encoding='utf-8')
    print(OUT)
    print(package_engineer(*roots))
