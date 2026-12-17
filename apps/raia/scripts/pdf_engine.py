#!/usr/bin/env python3
"""
SNS Trades 12-Page Agreement PDF Engine
- Preserves the exact 12-page master template (NEW AGREMENT.pdf) without altering legal clauses.
- Removes all BY EXLY / EXLY / TODAY'S DATE placeholders and yellow highlight artifacts.
- Restores the clean 9-row Page 2 Subscription Schedule table without duplicate overlays.
- Populates verified client and admin-approved subscription/payment details with wrapping & overflow detection.
- Runs automated PDF acceptance checks before returning success.
"""

import hashlib
import json
import os
import re
import sys
import fitz  # PyMuPDF


def sha256_file(path: str) -> str:
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(65536), b""):
            h.update(chunk)
    return h.hexdigest()


_SCRATCH_DOC = fitz.open()
_SCRATCH_PAGE = _SCRATCH_DOC.new_page(width=595, height=842)


def measure_fits_pymupdf(
    text: str,
    rect: fitz.Rect,
    fontname: str,
    fontsize: float,
    align: int = fitz.TEXT_ALIGN_LEFT,
) -> float:
    """Dry-runs insert_textbox on an in-memory scratch page using exact rect dimensions."""
    return _SCRATCH_PAGE.insert_textbox(
        fitz.Rect(0, 0, rect.width, rect.height),
        text,
        fontname=fontname,
        fontsize=fontsize,
        align=align,
    )


def insert_clean_textbox(
    page: fitz.Page,
    rect: fitz.Rect,
    text: str,
    fontname: str = "helv",
    start_size: float = 8.0,
    min_size: float = 5.0,
    align: int = fitz.TEXT_ALIGN_LEFT,
    color: tuple = (0, 0, 0),
    field_label: str = "field",
    warnings: list = None,
):
    if warnings is None:
        warnings = []
    clean = (text or "-").strip() or "-"
    chosen_size = min_size
    fits = False
    size = start_size

    while size >= min_size - 0.01:
        rc = measure_fits_pymupdf(clean, rect, fontname, size, align=align)
        if rc >= 0:
            chosen_size = size
            fits = True
            break
        size = round(size - 0.5, 2)

    if not fits:
        warnings.append(
            f"Field '{field_label}' is long ({len(clean)} chars) and requires Admin review for layout fit."
        )
        fallback_rc = measure_fits_pymupdf(clean, rect, fontname, 4.5, align=align)
        if fallback_rc >= 0:
            chosen_size = 4.5
        else:
            page.insert_textbox(
                fitz.Rect(rect.x0, rect.y0, rect.x1, rect.y1 + 6),
                clean,
                fontname=fontname,
                fontsize=4.5,
                color=color,
                align=align,
                lineheight=1.0,
            )
            return

    rc_actual = page.insert_textbox(
        rect,
        clean,
        fontname=fontname,
        fontsize=chosen_size,
        color=color,
        align=align,
    )
    if rc_actual < 0:
        warnings.append(f"Field '{field_label}' overflowed box during render.")


def clear_highlight_annots(page: fitz.Page):
    annots = list(page.annots() or [])
    for annot in annots:
        page.delete_annot(annot)


def generate_agreement(payload: dict) -> dict:
    master_pdf = payload["master_pdf"]
    output_pdf = payload["output_pdf"]
    data = payload["data"]
    ra_sig_authorized = bool(payload.get("ra_signature_authorized", False))
    ra_sig_image_path = payload.get("ra_signature_image_path")

    master_sha_before = sha256_file(master_pdf)
    doc = fitz.open(master_pdf)
    warnings = []

    if len(doc) != 12:
        raise ValueError(f"Master PDF must have exactly 12 pages, found {len(doc)}")

    agreement_date = data["agreement_date"]
    client_name = data["client_full_name"]

    # ==========================================================
    # PAGE 1: Agreement Date & Client Full Legal Name
    # ==========================================================
    p1 = doc[0]
    clear_highlight_annots(p1)

    p1.add_redact_annot(fitz.Rect(77.0, 265.0, 520.0, 286.0), fill=(1, 1, 1))
    p1.add_redact_annot(fitz.Rect(77.0, 480.0, 522.0, 560.0), fill=(1, 1, 1))
    p1.apply_redactions(images=fitz.PDF_REDACT_IMAGE_NONE)

    insert_clean_textbox(
        p1,
        fitz.Rect(78.4, 268.0, 520.0, 298.0),
        f'"Agreement") is made on {agreement_date} and entered',
        fontname="hebo",
        start_size=13.0,
        min_size=10.0,
        field_label="Page 1 Agreement Date",
        warnings=warnings,
    )

    client_clause = (
        f'{client_name} (hereinafter referred to as the "Client"), which expression shall, '
        "unless repugnant to the context or meaning thereof, be deemed to mean and include his/"
        "her heirs, successors, executors, administrators and legal representatives and permitted "
        "assigns) of the SECOND PART."
    )
    insert_clean_textbox(
        p1,
        fitz.Rect(78.4, 483.0, 520.0, 575.0),
        client_clause,
        fontname="helv",
        start_size=10.8,
        min_size=7.5,
        field_label="Page 1 Client Legal Name",
        warnings=warnings,
    )

    # ==========================================================
    # PAGE 2: Client Details Table & Clean 9-Row Subscription Table
    # ==========================================================
    p2 = doc[1]
    clear_highlight_annots(p2)

    t1_cells = [
        ("Full legal name", fitz.Rect(295.2, 148.2, 509.0, 162.6), data["client_full_name"]),
        ("PAN", fitz.Rect(295.2, 163.2, 509.0, 177.5), data["pan_number"]),
        ("Date of birth / incorporation", fitz.Rect(295.2, 178.2, 509.0, 192.6), data["dob"]),
        ("Registered / residential address", fitz.Rect(295.2, 193.2, 509.0, 207.4), data["address"]),
        ("Mobile number", fitz.Rect(295.2, 208.2, 509.0, 222.5), data["mobile"]),
        ("Registered email ID", fitz.Rect(295.2, 223.2, 509.0, 237.1), data["email"]),
        ("KYC / KRA status or reference", fitz.Rect(295.2, 238.2, 509.0, 252.2), data["kyc_reference"]),
        ("Client category", fitz.Rect(295.2, 253.2, 509.0, 281.8), data["client_category"]),
    ]

    for _, rect, _ in t1_cells:
        p2.add_redact_annot(rect, fill=(1, 1, 1))

    p2.add_redact_annot(fitz.Rect(77.5, 305.0, 511.5, 483.0), fill=(1, 1, 1))
    p2.apply_redactions(images=fitz.PDF_REDACT_IMAGE_NONE)

    for label, rect, val in t1_cells:
        inner = fitz.Rect(rect.x0 + 4, rect.y0 + 1.2, rect.x1 - 4, rect.y1 - 0.3)
        insert_clean_textbox(
            p2,
            inner,
            val,
            fontname="helv",
            start_size=7.8,
            min_size=5.0,
            field_label=label,
            warnings=warnings,
        )

    x_left = 78.4
    x_mid = 294.5
    x_right = 509.2
    header_fill = (0.851, 0.918, 0.969)
    border_color = (0, 0, 0)

    sub_rows = [
        ("Subscription particulars", "Agreed details", 13.0, True),
        ("Selected research service / package", data["package_name"], 15.5, False),
        ("Service commencement date", data["commencement_date"], 14.0, False),
        ("Subscription end / renewal date", data["end_date"], 14.0, False),
        ("Subscription period", data["subscription_period"], 14.0, False),
        ("Agreed fee (excluding statutory taxes)", data["agreed_fee"], 14.0, False),
        ("GST / statutory charges, if applicable", data["gst_amount"], 14.0, False),
        ("Total amount payable", data["total_payable"], 14.0, False),
        ("Payment mode / transaction reference", data["payment_mode_ref"], 19.5, False),
        ("Service delivery channel and contact", data["delivery_channel_contact"], 14.0, False),
    ]

    # Dynamically expand tall rows (e.g. multi-plan package_name) within Page 2 blank space (y <= 482)
    cur_y = 306.0
    max_table_bottom = 482.0
    base_total_h = sum(r[2] for r in sub_rows)
    extra_budget = max(0.0, (max_table_bottom - cur_y) - base_total_h)
    pkg_text = (data["package_name"] or "-").strip() or "-"
    cell_inner_w = (x_right - x_mid) - 8.0
    if extra_budget > 0:
        needed_h = 15.5
        while needed_h <= 15.5 + extra_budget:
            test_rect = fitz.Rect(0, 0, cell_inner_w, needed_h - 2.0)
            if measure_fits_pymupdf(pkg_text, test_rect, "helv", 5.5) >= 0:
                break
            needed_h += 3.0
        needed_h = min(needed_h, 15.5 + extra_budget)
        if needed_h > sub_rows[1][2]:
            sub_rows[1] = (sub_rows[1][0], sub_rows[1][1], round(needed_h, 1), False)

    for left_txt, right_txt, row_h, is_header in sub_rows:
        r_left = fitz.Rect(x_left, cur_y, x_mid, cur_y + row_h)
        r_right = fitz.Rect(x_mid, cur_y, x_right, cur_y + row_h)
        fill_col = header_fill if is_header else (1, 1, 1)

        p2.draw_rect(r_left, color=border_color, fill=fill_col, width=0.8)
        p2.draw_rect(r_right, color=border_color, fill=fill_col, width=0.8)

        fn = "hebo" if is_header else "helv"
        fs = 7.6 if is_header else 7.8
        insert_clean_textbox(
            p2,
            fitz.Rect(r_left.x0 + 4, r_left.y0 + 1.5, r_left.x1 - 4, r_left.y1 - 0.5),
            left_txt,
            fontname=fn,
            start_size=fs,
            min_size=5.5,
            field_label=f"Label:{left_txt}",
            warnings=warnings,
        )
        insert_clean_textbox(
            p2,
            fitz.Rect(r_right.x0 + 4, r_right.y0 + 1.5, r_right.x1 - 4, r_right.y1 - 0.5),
            right_txt,
            fontname=fn,
            start_size=fs,
            min_size=5.0,
            field_label=left_txt,
            warnings=warnings,
        )
        cur_y += row_h

    # ==========================================================
    # PAGE 8: Agreement Date & Optional RA Signature Authorization
    # ==========================================================
    p8 = doc[7]
    clear_highlight_annots(p8)
    p8.add_redact_annot(fitz.Rect(77.5, 330.5, 200.0, 347.5), fill=(1, 1, 1))
    if not ra_sig_authorized:
        p8.add_redact_annot(fitz.Rect(80.0, 296.0, 210.0, 330.0), fill=(1, 1, 1))
        p8.apply_redactions(images=fitz.PDF_REDACT_IMAGE_REMOVE)
        insert_clean_textbox(
            p8,
            fitz.Rect(78.4, 304.0, 320.0, 328.0),
            "[Pending Authorized Research Analyst Signature]",
            fontname="helv",
            start_size=9.0,
            min_size=7.0,
            color=(0.35, 0.35, 0.35),
            field_label="Page 8 RA Signature Placeholder",
            warnings=warnings,
        )
    else:
        p8.apply_redactions(images=fitz.PDF_REDACT_IMAGE_NONE)
        if ra_sig_image_path and os.path.exists(ra_sig_image_path):
            p8.insert_image(fitz.Rect(82.5, 297.7, 190.0, 328.3), filename=ra_sig_image_path)

    insert_clean_textbox(
        p8,
        fitz.Rect(78.4, 332.0, 280.0, 356.0),
        f"Date: {agreement_date}",
        fontname="helv",
        start_size=11.0,
        min_size=9.0,
        field_label="Page 8 Date",
        warnings=warnings,
    )

    # ==========================================================
    # PAGE 12: Declaration Date & RA Signature Authorization
    # ==========================================================
    p12 = doc[11]
    clear_highlight_annots(p12)
    p12.add_redact_annot(fitz.Rect(77.5, 625.0, 130.0, 662.0), fill=(1, 1, 1))
    p12.add_redact_annot(fitz.Rect(77.5, 703.0, 220.0, 720.0), fill=(1, 1, 1))
    if not ra_sig_authorized:
        p12.add_redact_annot(fitz.Rect(148.0, 626.0, 276.0, 660.0), fill=(1, 1, 1))
        p12.apply_redactions(images=fitz.PDF_REDACT_IMAGE_REMOVE)
        insert_clean_textbox(
            p12,
            fitz.Rect(148.0, 646.0, 400.0, 668.0),
            "[Pending Authorized Research Analyst Signature]",
            fontname="helv",
            start_size=9.0,
            min_size=7.0,
            color=(0.35, 0.35, 0.35),
            field_label="Page 12 RA Signature Placeholder",
            warnings=warnings,
        )
    else:
        p12.apply_redactions(images=fitz.PDF_REDACT_IMAGE_NONE)
        if ra_sig_image_path and os.path.exists(ra_sig_image_path):
            p12.insert_image(fitz.Rect(149.8, 627.7, 257.0, 658.2), filename=ra_sig_image_path)

    insert_clean_textbox(
        p12,
        fitz.Rect(78.4, 646.0, 140.0, 670.0),
        "Signature:",
        fontname="helv",
        start_size=11.0,
        min_size=9.0,
        field_label="Page 12 Signature Label",
        warnings=warnings,
    )
    insert_clean_textbox(
        p12,
        fitz.Rect(78.4, 704.0, 280.0, 728.0),
        f"Date: {agreement_date}",
        fontname="helv",
        start_size=11.0,
        min_size=9.0,
        field_label="Page 12 Date",
        warnings=warnings,
    )

    os.makedirs(os.path.dirname(output_pdf), exist_ok=True)
    doc.save(output_pdf, garbage=4, deflate=True)
    doc.close()

    master_sha_after = sha256_file(master_pdf)

    report = run_acceptance_tests(
        output_pdf=output_pdf,
        data=data,
        master_unchanged=(master_sha_before == master_sha_after),
        overflow_warnings=warnings,
    )

    return {
        "output_pdf": output_pdf,
        "output_sha256": sha256_file(output_pdf),
        "master_sha256": master_sha_after,
        "overflow_warnings": warnings,
        "acceptance_report": report,
    }


def run_acceptance_tests(
    output_pdf: str,
    data: dict,
    master_unchanged: bool,
    overflow_warnings: list,
) -> dict:
    doc = fitz.open(output_pdf)
    page_count = len(doc)
    full_text = "\n".join(page.get_text("text") for page in doc)
    upper_text = full_text.upper()

    forbidden_tokens = [
        "BY EXLY",
        "EXLY",
        "TODAY'S DATE",
        "TODAY’S DATE",
        "TODAY”S DATE",
        "CLIENT NAME (",
        "ITS MOSTLY INDIVIDUAL",
    ]
    found_forbidden = [tok for tok in forbidden_tokens if tok in upper_text]

    required_legal_anchors = [
        "2. OBLIGATIONS ON RA",
        "8. GRIEVANCE REDRESSAL AND DISPUTE RESOLUTION",
        "CLIENT CONSENT",
        "ANNEXURE B",
        "MOST IMPORTANT TERMS AND CONDITIONS (MITC)",
        "DECLARATION BY RESEARCH ANALYST",
    ]
    missing_anchors = [a for a in required_legal_anchors if a not in upper_text]

    normalized_upper = re.sub(r"\s+", " ", upper_text)
    expected_values = [
        data["client_full_name"],
        data["pan_number"],
        data["email"],
        data["mobile"],
        data["package_name"],
        data["agreement_date"],
    ]
    missing_values = [
        v
        for v in expected_values
        if v and re.sub(r"\s+", " ", str(v).strip().upper()) not in normalized_upper
    ]

    doc.close()

    checks = {
        "exact_12_pages": page_count == 12,
        "no_exly_or_today_placeholders": len(found_forbidden) == 0,
        "legal_clauses_and_annexures_intact": len(missing_anchors) == 0,
        "client_and_package_fields_present": len(missing_values) == 0,
        "master_pdf_unmodified": master_unchanged,
        "no_overflow_warnings": len(overflow_warnings) == 0,
    }

    passed = (
        checks["exact_12_pages"]
        and checks["no_exly_or_today_placeholders"]
        and checks["legal_clauses_and_annexures_intact"]
        and checks["client_and_package_fields_present"]
        and checks["master_pdf_unmodified"]
    )

    return {
        "passed": passed,
        "page_count": page_count,
        "checks": checks,
        "found_forbidden": found_forbidden,
        "missing_anchors": missing_anchors,
        "missing_values": missing_values,
        "overflow_warnings": overflow_warnings,
    }


def stamp_sandbox_esign(payload: dict) -> dict:
    """Stamps a clearly labelled TEST MODE sandbox eSign audit footer on every PDF page."""
    doc = fitz.open(payload["input_pdf"])
    stamp_text = (
        f"[TEST MODE - SANDBOX eSIGN] Signed by {payload['signer_name']} "
        f"({payload['signer_email']}) | Ref: {payload['digio_document_id']} | "
        f"UTC: {payload['signed_at']} | NOT A REAL LEGAL AADHAAR eSIGN"
    )
    for page in doc:
        h = page.rect.height
        rect = fitz.Rect(78.4, h - 58.0, 550.0, h - 22.0)
        page.draw_rect(rect, color=(0.75, 0.35, 0.0), fill=(1.0, 0.96, 0.90), width=0.8)
        page.insert_textbox(
            fitz.Rect(83.0, h - 55.0, 545.0, h - 25.0),
            stamp_text,
            fontname="helv",
            fontsize=7.0,
            color=(0.6, 0.25, 0.0),
        )
    os.makedirs(os.path.dirname(payload["output_pdf"]), exist_ok=True)
    doc.save(payload["output_pdf"], garbage=4, deflate=True)
    page_count = len(doc)
    doc.close()
    return {"output_pdf": payload["output_pdf"], "page_count": page_count}


if __name__ == "__main__":
    raw = sys.argv[1] if len(sys.argv) > 1 else sys.stdin.read()
    payload = json.loads(raw)
    mode = payload.get("mode", "generate_agreement")
    if mode == "stamp_sandbox_esign":
        result = stamp_sandbox_esign(payload)
    else:
        result = generate_agreement(payload)
    print(json.dumps(result))
