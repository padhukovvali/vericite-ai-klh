"""Read absolute grading bands from retrieved Markdown tables."""
import re


def cells(line):
    return [c.strip().replace("*", "").strip() for c in line.strip().strip("|").split("|")]


def in_band(label, value):
    label = label.lower().replace("–", "-").replace("−", "-").replace("%", "").strip()
    label = re.sub(r"\s+", " ", label)
    number = r"(\d+(?:\.\d+)?)"
    match = re.fullmatch(r"(>=|≥|>|<=|≤|<)\s*" + number, label)
    if match:
        op, n = match.group(1), float(match.group(2))
        return {">=": value >= n, "≥": value >= n, ">": value > n,
                "<=": value <= n, "≤": value <= n, "<": value < n}[op]
    match = re.fullmatch(number + r"\s*(?:-|to)\s*(<|≤|<=)?\s*" + number, label)
    if match:
        low, upper, high = float(match.group(1)), match.group(2), float(match.group(3))
        return low <= value < high if upper == "<" else low <= value <= high
    match = re.fullmatch(number + r"\s*(?:and above|or above|and over|or more)", label)
    if match:
        return value >= float(match.group(1))
    return None


def lookup(percent, chunks):
    matches = []
    for chunk in chunks:
        if chunk.chunk_type != "table" or "absolute" not in (chunk.section_name + " " + chunk.text).lower():
            continue
        lines = [line for line in chunk.text.splitlines() if "|" in line]
        if len(lines) < 3:
            continue
        header = [c.lower() for c in cells(lines[0])]
        point = next((i for i,c in enumerate(header) if "point" in c), None)
        grade = next((i for i,c in enumerate(header) if "grade" in c and "point" not in c), None)
        marks = next((i for i,c in enumerate(header) if any(w in c for w in ("mark", "percent", "range", "%"))), None)
        if None in (point, grade, marks):
            continue
        for line in lines[1:]:
            row = cells(line)
            if len(row) <= max(point, grade, marks):
                continue
            band = in_band(row[marks], percent)
            if band is True and re.fullmatch(r"[A-Za-z][A-Za-z+\-]*", row[grade]) and re.fullmatch(r"\d+(?:\.\d+)?", row[point]):
                matches.append({"grade": row[grade], "grade_point": float(row[point]), "band": row[marks],
                                "row": line, "chunk": chunk})
    unique = {(m["grade"], m["grade_point"], m["band"]) for m in matches}
    if len(unique) != 1:
        return {"available": False, "message": "No single unambiguous absolute grading row was found. Inspect the source table in Rule Explorer."}
    match = matches[0]
    c = match.pop("chunk")
    return {"available": True, **match, "citation": {"section_name": c.section_name,
            "pdf_page": c.pdf_page, "printed_page": c.printed_page, "chunk_id": c.chunk_id}, "text": c.text}
