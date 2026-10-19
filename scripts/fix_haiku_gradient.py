from pathlib import Path
import re


ICONS_DIR = Path("public/icons/haiku/svg")


ID_PATTERN = re.compile(r'\bid="([^"]+)"')
URL_PATTERN = re.compile(r"url\(#([^)]+)\)")


def make_prefix(svg_path: Path) -> str:
    prefix = re.sub(r"[^a-zA-Z0-9]+", "-", svg_path.stem)
    return prefix.strip("-").lower()


def make_ids_unique(svg_path: Path) -> bool:
    if svg_path.is_symlink() and not svg_path.exists():
        print(f"[ignorado] link simbólico quebrado: {svg_path}")
        return False

    if not svg_path.is_file():
        print(f"[ignorado] não é arquivo regular: {svg_path}")
        return False

    code = svg_path.read_text(encoding="utf-8")
    prefix = make_prefix(svg_path)

    ids = ID_PATTERN.findall(code)

    if not ids:
        return False

    replacements = {
        old_id: f"{prefix}-{old_id}"
        for old_id in dict.fromkeys(ids)
        if not old_id.startswith(f"{prefix}-")
    }

    if not replacements:
        return False

    updated_code = code

    for old_id, new_id in replacements.items():
        updated_code = re.sub(
            rf'\bid="{re.escape(old_id)}"',
            f'id="{new_id}"',
            updated_code,
        )

        updated_code = updated_code.replace(
            f"url(#{old_id})",
            f"url(#{new_id})",
        )

    if updated_code == code:
        return False

    svg_path.write_text(updated_code, encoding="utf-8")
    return True


def main() -> None:
    if not ICONS_DIR.exists():
        raise FileNotFoundError(
            f"Diretório não encontrado: {ICONS_DIR.resolve()}"
        )

    altered = 0
    skipped = 0

    for svg_path in sorted(ICONS_DIR.rglob("*.svg")):
        try:
            if make_ids_unique(svg_path):
                print(f"[alterado] {svg_path}")
                altered += 1
            else:
                print(f"[ignorado] sem IDs internos: {svg_path}")
                skipped += 1
        except UnicodeDecodeError:
            print(f"[ignorado] encoding não suportado: {svg_path}")
            skipped += 1
        except FileNotFoundError:
            print(f"[ignorado] arquivo ou destino ausente: {svg_path}")
            skipped += 1

    print()
    print(f"Arquivos alterados: {altered}")
    print(f"Arquivos ignorados: {skipped}")


if __name__ == "__main__":
    main()