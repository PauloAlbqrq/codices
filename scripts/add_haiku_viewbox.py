from pathlib import Path
import re


ICONS_DIR = Path("public/icons/haiku")


def decode_svg(data: bytes) -> tuple[str, str] | None:
    if data.startswith((b"\xff\xfe", b"\xfe\xff")):
        encoding = "utf-16"
    else:
        encoding = "utf-8"

    try:
        return data.decode(encoding), encoding
    except UnicodeDecodeError:
        return None


def add_viewbox(svg_path: Path) -> str:
    data = svg_path.read_bytes()
    decoded = decode_svg(data)

    if decoded is None:
        return "ignorado: encoding não suportado"

    code, encoding = decoded

    if not re.search(r"<svg\b", code, re.IGNORECASE):
        return "ignorado: não parece ser SVG"

    if re.search(r"\bviewBox\s*=", code, re.IGNORECASE):
        return "ignorado: já possui viewBox"

    updated_code, replacements = re.subn(
        r"<svg\b",
        '<svg viewBox="0 0 64 64"',
        code,
        count=1,
        flags=re.IGNORECASE,
    )

    if replacements == 0:
        return "ignorado: tag <svg> não encontrada"

    svg_path.write_bytes(updated_code.encode(encoding))
    return "alterado"


def main() -> None:
    if not ICONS_DIR.exists():
        raise FileNotFoundError(
            f"Diretório não encontrado: {ICONS_DIR.resolve()}"
        )

    altered = 0
    skipped = 0

    for svg_path in sorted(ICONS_DIR.rglob("*.svg")):
        try:
            result = add_viewbox(svg_path)
        except OSError as error:
            result = f"erro de leitura/escrita: {error}"

        print(f"[{result}] {svg_path}")

        if result == "alterado":
            altered += 1
        else:
            skipped += 1

    print()
    print(f"Arquivos alterados: {altered}")
    print(f"Arquivos ignorados: {skipped}")


if __name__ == "__main__":
    main()