from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, PageBreak
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.pagesizes import letter
from reportlab.lib.units import inch
import io
import random

class PDFGenerator:
    def __init__(self):
        self.styles = getSampleStyleSheet()
        self.title_style = self.styles['Title']
        self.heading_style = self.styles['Heading2']
        self.normal_style = self.styles['Normal']
        
        # Custom style for answers to make them stand out in Teacher copy
        self.answer_style = ParagraphStyle(
            'AnswerStyle',
            parent=self.styles['Normal'],
            textColor='#4f46e5',
            leftIndent=20,
            fontName='Helvetica-Bold'
        )

    def generate(self, data, mode='teacher'):
        """
        data: { 'mcqs': [...], 'short_questions': [...], 'long_questions': [...] }
        mode: 'student' or 'teacher'
        """
        buffer = io.BytesIO()
        doc = SimpleDocTemplate(buffer, pagesize=letter, topMargin=0.5*inch, bottomMargin=0.5*inch)
        content = []

        title_text = "EXAMINATION PAPER - STUDENT COPY" if mode == 'student' else "EXAMINATION PAPER - TEACHER ANSWER KEY"
        content.append(Paragraph(title_text, self.title_style))
        content.append(Spacer(1, 0.2 * inch))

        if mode == 'student':
            content.append(Paragraph("Name: _________________________________    Date: __________", self.normal_style))
            content.append(Spacer(1, 0.3 * inch))

        # 1. MCQs Section
        if data.get('mcqs'):
            content.append(Paragraph("Section A: Multiple Choice Questions (1 Mark Each)", self.heading_style))
            content.append(Spacer(1, 0.1 * inch))
            for i, item in enumerate(data['mcqs'], 1):
                content.append(Paragraph(f"{i}. {item['question']}", self.normal_style))
                for j, opt in enumerate(item['options']):
                    label = chr(65 + j)
                    # Highlight answer only in teacher mode
                    style = self.answer_style if (mode == 'teacher' and opt == item['answer']) else self.normal_style
                    content.append(Paragraph(f"&nbsp;&nbsp;&nbsp;&nbsp;{label}. {opt}", style))
                content.append(Spacer(1, 0.1 * inch))

        # 2. Short Questions Section
        if data.get('short_questions'):
            content.append(Paragraph("Section B: Short Answer Questions (2-3 Marks Each)", self.heading_style))
            content.append(Spacer(1, 0.1 * inch))
            for i, item in enumerate(data['short_questions'], 1):
                content.append(Paragraph(f"{i}. {item['question']}", self.normal_style))
                if mode == 'teacher':
                    content.append(Paragraph(f"Suggested Answer: {item['answer']}", self.answer_style))
                else:
                    content.append(Paragraph("Ans: __________________________________________________________________", self.normal_style))
                    content.append(Paragraph("_______________________________________________________________________", self.normal_style))
                content.append(Spacer(1, 0.15 * inch))

        # 3. Long Questions Section
        if data.get('long_questions'):
            content.append(Paragraph("Section C: Long Answer Questions (5-10 Marks Each)", self.heading_style))
            content.append(Spacer(1, 0.1 * inch))
            for i, item in enumerate(data['long_questions'], 1):
                content.append(Paragraph(f"{i}. {item['question']}", self.normal_style))
                if mode == 'teacher':
                    content.append(Paragraph(f"Detailed Explanation: {item['answer']}", self.answer_style))
                else:
                    content.append(Spacer(1, 0.8 * inch)) # Space to write
                content.append(Spacer(1, 0.2 * inch))

        doc.build(content)
        buffer.seek(0)
        return buffer

