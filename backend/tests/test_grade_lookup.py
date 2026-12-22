from app.core.models import Chunk
from app.query.grade_lookup import in_band, lookup


def test_boundaries():
    assert in_band("80 - <90", 89.9) is True
    assert in_band("80 - <90", 90) is False
    assert in_band("≥ 90", 90) is True
    assert in_band("unknown", 90) is None


def test_lookup_requires_absolute_table():
    table = Chunk(chunk_id="sample", section_name="Absolute grading", pdf_page=1,
                  chunk_type="table", source_document="sample.pdf",
                  text="| Marks range | Grade | Grade point |\n|---|---|---|\n| 80 - <90 | A | 8 |")
    result = lookup(85, [table])
    assert result["available"] and result["grade"] == "A" and result["grade_point"] == 8
    assert not lookup(70, [table])["available"]
