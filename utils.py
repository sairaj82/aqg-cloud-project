import pypdf
import pdfplumber
import fitz  # PyMuPDF
import re
import os

def extract_text_from_pdf(pdf_path):
    """Extracts text from a PDF file using fitz (primary), pdfplumber, or pypdf (fallbacks)."""
    text = ""
    
    if not os.path.exists(pdf_path):
        print(f"Error: File {pdf_path} not found.")
        return ""

    # 1. Try PyMuPDF (fitz) - Usually fastest and most accurate
    try:
        doc = fitz.open(pdf_path)
        for page in doc:
            page_text = page.get_text()
            if page_text:
                text += page_text + "\n"
        doc.close()
        print(f"PyMuPDF extracted {len(text)} characters.")
    except Exception as e:
        print(f"PyMuPDF extraction error: {e}")
        
    # 2. If PyMuPDF returned very little, try pdfplumber
    if len(text.strip()) < 100:
        try:
            with pdfplumber.open(pdf_path) as pdf:
                temp_text = ""
                for page in pdf.pages:
                    page_text = page.extract_text()
                    if page_text:
                        temp_text += page_text + "\n"
                if len(temp_text) > len(text):
                    text = temp_text
            print(f"pdfplumber extraction attempt finished. Total chars: {len(text)}")
        except Exception as e:
            print(f"pdfplumber extraction error: {e}")
            
    # 3. Fallback to pypdf
    if not text.strip():
        try:
            reader = pypdf.PdfReader(pdf_path)
            for page in reader.pages:
                page_text = page.extract_text()
                if page_text:
                    text += page_text + "\n"
            print(f"pypdf extraction attempt finished. Total chars: {len(text)}")
        except Exception as e:
            print(f"pypdf extraction error: {e}")
            
    # Post-processing: Clean the text
    text = clean_extracted_text(text)
    
    return text

def clean_extracted_text(text):
    """Basic cleaning of extracted text."""
    if not text:
        return ""
    
    # Remove multiple newlines
    text = re.sub(r'\n+', '\n', text)
    # Remove multiple spaces
    text = re.sub(r' +', ' ', text)
    # Basic unicode normalization or cleanup could go here
    
    return text.strip()
