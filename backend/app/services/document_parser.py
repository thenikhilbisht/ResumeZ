import io
import logging
from pathlib import Path
from fastapi import HTTPException, UploadFile
import pypdf
import docx

logger = logging.getLogger(__name__)

MAX_FILE_SIZE = 5 * 1024 * 1024  # 5 MB limit
ALLOWED_EXTENSIONS = {".pdf", ".docx"}
ALLOWED_MIME_TYPES = {
    "application/pdf",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "application/msword",
    "application/octet-stream",
}


class DocumentParser:
    """Safely extracts text from PDF and DOCX files entirely in memory."""

    @staticmethod
    async def validate_and_extract(file: UploadFile) -> dict:
        filename = file.filename or "unknown"
        ext = Path(filename).suffix.lower()

        if ext not in ALLOWED_EXTENSIONS:
            raise HTTPException(
                status_code=400,
                detail=f"Unsupported file extension '{ext}'. Only .pdf and .docx documents are supported.",
            )

        # Read content into memory
        content = await file.read()
        file_size = len(content)

        logger.info(
            "Processing upload '%s', size: %d bytes, mime: %s",
            Path(filename).name,
            file_size,
            file.content_type,
        )

        if file_size == 0:
            raise HTTPException(
                status_code=400,
                detail="The uploaded file is completely empty (0 bytes).",
            )

        if file_size > MAX_FILE_SIZE:
            raise HTTPException(
                status_code=413,
                detail=f"File exceeds maximum allowed size of 5 MB ({file_size / (1024 * 1024):.2f} MB received).",
            )

        if ext == ".pdf":
            extracted_text = DocumentParser._extract_pdf(content)
        elif ext == ".docx":
            extracted_text = DocumentParser._extract_docx(content)
        else:
            raise HTTPException(
                status_code=400,
                detail=f"Unsupported file format: {ext}",
            )

        cleaned_text = DocumentParser._clean_text(extracted_text)

        if len(cleaned_text.strip()) < 20:
            raise HTTPException(
                status_code=400,
                detail=(
                    "Document contains insufficient readable text (fewer than 20 characters). "
                    "Scanned image-only PDFs without OCR are not supported."
                ),
            )

        words = cleaned_text.split()
        return {
            "filename": Path(filename).name,
            "extension": ext,
            "size_bytes": file_size,
            "text": cleaned_text,
            "word_count": len(words),
            "char_count": len(cleaned_text),
        }

    @staticmethod
    def _extract_pdf(content: bytes) -> str:
        try:
            reader = pypdf.PdfReader(io.BytesIO(content))
        except Exception as e:
            logger.warning("PDF header parsing failed: %s", str(e))
            raise HTTPException(
                status_code=400,
                detail="The uploaded file is not a valid or readable PDF document.",
            )

        if reader.is_encrypted:
            raise HTTPException(
                status_code=400,
                detail="The PDF is password-protected or encrypted. Please remove encryption before uploading.",
            )

        page_texts = []
        try:
            for page_idx, page in enumerate(reader.pages):
                text = page.extract_text() or ""
                if text.strip():
                    page_texts.append(text)
        except Exception as e:
            logger.warning("Error extracting text from PDF page: %s", str(e))
            raise HTTPException(
                status_code=400,
                detail="Failed to extract text from the PDF due to internal corruption or unsupported encoding.",
            )

        return "\n\n".join(page_texts)

    @staticmethod
    def _extract_docx(content: bytes) -> str:
        try:
            doc = docx.Document(io.BytesIO(content))
        except Exception as e:
            logger.warning("DOCX parsing failed: %s", str(e))
            raise HTTPException(
                status_code=400,
                detail="The uploaded file is not a valid DOCX document or archive is corrupted.",
            )

        paragraphs = []
        for p in doc.paragraphs:
            text = p.text.strip()
            if text:
                paragraphs.append(text)

        for table in doc.tables:
            for row in table.rows:
                row_texts = [cell.text.strip() for cell in row.cells if cell.text.strip()]
                if row_texts:
                    paragraphs.append(" | ".join(row_texts))

        return "\n".join(paragraphs)

    @staticmethod
    def _clean_text(text: str) -> str:
        """Sanitizes text by removing non-printable control characters while preserving structure."""
        cleaned = text.replace("\r\n", "\n").replace("\r", "\n")
        # Filter null bytes and rogue non-printable control chars, keeping newlines & tabs
        return "".join(
            ch for ch in cleaned if ch in ("\n", "\t") or (32 <= ord(ch) <= 126) or ord(ch) > 127
        )
