import os
import uuid
import threading
from flask import Flask, request, jsonify, send_file
from flask_cors import CORS
from nlp_engine import get_generator
from utils import extract_text_from_pdf
from pdf_generator import PDFGenerator

app = Flask(__name__)
CORS(app)

# Ensure upload folder exists
UPLOAD_FOLDER = 'uploads'
if not os.path.exists(UPLOAD_FOLDER):
    os.makedirs(UPLOAD_FOLDER)

# Global store for progress
# In a production app, use Redis or a similar store
progress_store = {}

@app.route('/api/progress/<request_id>', methods=['GET'])
def get_progress(request_id):
    progress = progress_store.get(request_id, 0)
    return jsonify({"progress": progress})

@app.route('/api/process-text', methods=['POST'])
def process_text():
    data = request.json
    text = data.get('text', '')
    request_id = data.get('request_id', str(uuid.uuid4()))
    
    if not text:
        return jsonify({"error": "No text provided"}), 400
        
    try:
        progress_store[request_id] = 0
        def update_progress(val):
            progress_store[request_id] = val
            
        generator = get_generator()
        results = generator.process_text(text, progress_callback=update_progress)
        return jsonify({"results": results, "request_id": request_id})
    except Exception as e:
        return jsonify({"error": str(e)}), 500
    finally:
        # We might want to keep progress at 100 for a bit, or clean up
        # For now, let's keep it so the frontend can see 100%
        pass

@app.route('/api/process-pdf', methods=['POST'])
def process_pdf():
    if 'file' not in request.files:
        return jsonify({"error": "No file part"}), 400
        
    file = request.files['file']
    request_id = request.form.get('request_id', str(uuid.uuid4()))
    
    if file.filename == '':
        return jsonify({"error": "No selected file"}), 400
        
    if file:
        filepath = os.path.join(UPLOAD_FOLDER, file.filename)
        file.save(filepath)
        
        try:
            progress_store[request_id] = 2 # Started extraction
            text = extract_text_from_pdf(filepath)
            
            if not text or len(text.strip()) < 50:
                return jsonify({
                    "error": "No sufficient text could be extracted from this PDF. "
                             "It might be a scanned image or protected. "
                             "Please try copy-pasting the text instead."
                }), 400
                
            progress_store[request_id] = 5 # Text extracted, starting NLP
            
            def update_progress(val):
                progress_store[request_id] = val
                
            generator = get_generator()
            results = generator.process_text(text, progress_callback=update_progress)
            return jsonify({"results": results, "request_id": request_id})
        except Exception as e:
            return jsonify({"error": str(e)}), 500
        finally:
            # Cleanup
            if os.path.exists(filepath):
                os.remove(filepath)

@app.route('/api/download-pdf', methods=['POST'])
def download_pdf():
    data = request.json
    results = data.get('results', {})
    mode = data.get('mode', 'teacher') # 'student' or 'teacher'
    
    if not results:
        return jsonify({"error": "No results to export"}), 400
        
    try:
        pdf_gen = PDFGenerator()
        pdf_buffer = pdf_gen.generate(results, mode=mode)
        
        filename = f"Exam_{mode.capitalize()}_Copy.pdf"
        
        return send_file(
            pdf_buffer,
            as_attachment=True,
            download_name=filename,
            mimetype='application/pdf'
        )
    except Exception as e:
        return jsonify({"error": str(e)}), 500

if __name__ == '__main__':
    # Pre-load model on startup
    print("Pre-loading NLP models...")
    get_generator()
    # Using threaded=True to allow progress polling during heavy computation
    app.run(debug=True, port=5000, use_reloader=False, threaded=True)
