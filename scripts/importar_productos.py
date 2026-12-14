#!/usr/bin/env python3
"""Importa la hoja Productos de productos_limpio_300.xlsx a public/productos.json."""

import argparse
import json
import re
import sys
import zipfile
from pathlib import Path, PurePosixPath
from xml.etree import ElementTree as ET


ROOT = Path(__file__).resolve().parents[1]
NS = {
    "main": "http://schemas.openxmlformats.org/spreadsheetml/2006/main",
    "office_rel": "http://schemas.openxmlformats.org/officeDocument/2006/relationships",
    "package_rel": "http://schemas.openxmlformats.org/package/2006/relationships",
}
FORMAT_RE = re.compile(r"^\s*(\d+(?:[.,]\d+)?)\s*x\s*(\d+(?:[.,]\d+)?)\s*$", re.I)


def column_index(cell_ref):
    letters = re.match(r"[A-Z]+", cell_ref.upper()).group(0)
    index = 0
    for letter in letters:
        index = index * 26 + ord(letter) - ord("A") + 1
    return index - 1


def worksheet_path(archive, sheet_name):
    workbook = ET.fromstring(archive.read("xl/workbook.xml"))
    relationships = ET.fromstring(archive.read("xl/_rels/workbook.xml.rels"))
    targets = {item.attrib["Id"]: item.attrib["Target"] for item in relationships}
    for sheet in workbook.find("main:sheets", NS):
        if sheet.attrib["name"] == sheet_name:
            target = targets[sheet.attrib[f"{{{NS['office_rel']}}}id"]]
            return str(PurePosixPath("xl") / target.lstrip("/")) if not target.startswith("/") else target.lstrip("/")
    raise ValueError(f"No se encontró la hoja {sheet_name!r}.")


def shared_strings(archive):
    if "xl/sharedStrings.xml" not in archive.namelist():
        return []
    root = ET.fromstring(archive.read("xl/sharedStrings.xml"))
    return [
        "".join(node.text or "" for node in item.findall(".//main:t", NS))
        for item in root.findall("main:si", NS)
    ]


def cell_value(cell, strings):
    kind = cell.attrib.get("t")
    if kind == "inlineStr":
        return "".join(node.text or "" for node in cell.findall(".//main:t", NS)).strip()
    value = cell.find("main:v", NS)
    if value is None or value.text is None:
        return ""
    if kind == "s":
        return strings[int(value.text)]
    return value.text.strip()


def read_sheet(archive, sheet_name):
    strings = shared_strings(archive)
    root = ET.fromstring(archive.read(worksheet_path(archive, sheet_name)))
    rows = []
    for row in root.findall(".//main:sheetData/main:row", NS):
        cells = {
            column_index(cell.attrib["r"]): cell_value(cell, strings)
            for cell in row.findall("main:c", NS)
        }
        rows.append(cells)
    if not rows:
        raise ValueError(f"La hoja {sheet_name!r} está vacía.")
    headers = [str(rows[0].get(i, "")).strip() for i in range(max(rows[0]) + 1)]
    return [
        {header: row.get(i, "") for i, header in enumerate(headers) if header}
        for row in rows[1:]
    ]


def number(value, field, row_number):
    try:
        return float(str(value).replace(",", "."))
    except (TypeError, ValueError) as error:
        raise ValueError(f"Fila {row_number}: valor inválido en {field}: {value!r}.") from error


def parse_product(row, row_number):
    code = str(row.get("Código", "")).strip()
    name = str(row.get("Nombre", "")).strip()
    kind = str(row.get("Tipo", "")).strip()
    dimensions = FORMAT_RE.match(str(row.get("Formato (cm)", "")))
    if not code or not name or kind not in {"Piso", "Pared"} or not dimensions:
        raise ValueError(f"Fila {row_number}: código, nombre, tipo o formato inválido.")

    color_hex = str(row.get("Color HEX", "")).strip().lstrip("#").upper()
    if not re.fullmatch(r"[0-9A-F]{6}", color_hex):
        raise ValueError(f"Fila {row_number}: Color HEX inválido: {color_hex!r}.")

    environments = [
        item.strip()
        for item in str(row.get("Ambientes sugeridos", "")).split(",")
        if item.strip()
    ]
    return {
        "codigo": code,
        "nombre": name,
        "tipo": kind,
        "categoria": str(row.get("Categoría", "")).strip(),
        "marca": str(row.get("Marca", "")).strip(),
        "formato_cm": str(row.get("Formato (cm)", "")).strip().lower(),
        "ancho_cm": number(dimensions.group(1), "Formato (cm)", row_number),
        "largo_cm": number(dimensions.group(2), "Formato (cm)", row_number),
        "rendimiento_m2_caja": number(row.get("Rendimiento (m²/caja)"), "Rendimiento", row_number),
        "precio_m2": number(row.get("Precio (S/ por m²)"), "Precio por m²", row_number),
        "precio_caja": number(row.get("Precio por caja (S/)"), "Precio por caja", row_number),
        "color_base": str(row.get("Color base", "")).strip(),
        "color_hex": f"#{color_hex}",
        "estilo": str(row.get("Estilo", "")).strip(),
        "ambientes": environments,
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "excel",
        nargs="?",
        type=Path,
        default=ROOT / "data" / "productos_limpio_300.xlsx",
        help="Excel de origen (por defecto: data/productos_limpio_300.xlsx)",
    )
    parser.add_argument(
        "--salida",
        type=Path,
        default=ROOT / "public" / "productos.json",
        help="JSON de salida (por defecto: public/productos.json)",
    )
    args = parser.parse_args()

    try:
        with zipfile.ZipFile(args.excel) as archive:
            records = [
                parse_product(row, index + 2)
                for index, row in enumerate(read_sheet(archive, "Productos"))
                if str(row.get("Código", "")).strip()
            ]
        counts = {kind: sum(item["tipo"] == kind for item in records) for kind in ("Piso", "Pared")}
        codes = [item["codigo"] for item in records]
        if len(records) != 300 or counts != {"Piso": 150, "Pared": 150}:
            raise ValueError(f"Se esperaban 300 productos (150 por tipo); se encontraron {counts}.")
        if len(set(codes)) != len(codes):
            raise ValueError("Hay códigos de producto duplicados.")
        if any(item["rendimiento_m2_caja"] <= 0 or item["precio_m2"] < 0 or item["precio_caja"] < 0 for item in records):
            raise ValueError("Rendimientos deben ser positivos y precios no negativos.")

        args.salida.parent.mkdir(parents=True, exist_ok=True)
        args.salida.write_text(json.dumps(records, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    except (OSError, zipfile.BadZipFile, ET.ParseError, KeyError, ValueError) as error:
        print(f"Error al importar productos: {error}", file=sys.stderr)
        return 1

    print(f"{args.salida}: {len(records)} productos ({counts['Piso']} pisos, {counts['Pared']} paredes).")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
