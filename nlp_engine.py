import torch
import nltk
from transformers import AutoTokenizer, AutoModelForSeq2SeqLM
from nltk import pos_tag, word_tokenize, sent_tokenize
import random
import re

# Download necessary NLTK data
try:
    nltk.download('punkt', quiet=True)
    nltk.download('averaged_perceptron_tagger', quiet=True)
    nltk.download('punkt_tab', quiet=True)
except:
    pass

class QuestionGenerator:
    def __init__(self, model_name="valhalla/t5-base-qg-hl"):
        print(f"Loading model {model_name}...")
        self.tokenizer = AutoTokenizer.from_pretrained(model_name)
        self.model = AutoModelForSeq2SeqLM.from_pretrained(model_name)
        self.device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
        self.model.to(self.device)
        print("Model loaded successfully.")

    def extract_keywords(self, text):
        """Extracts significant keywords/nouns from the entire text for distractors."""
        words = word_tokenize(text)
        tagged = pos_tag(words)
        # Keep proper nouns and common nouns that are likely concepts
        keywords = [word for word, pos in tagged if pos.startswith('NN') and len(word) > 3]
        return list(set(keywords))

    def generate_question(self, sentence, answer):
        """Generates a question using T5 with highlight tags."""
        input_text = f"generate question: <hl> {answer} <hl> {sentence}"
        inputs = self.tokenizer.encode(input_text, return_tensors="pt").to(self.device)
        # Optimized for CPU: num_beams=1 is much faster than 4
        outputs = self.model.generate(inputs, max_length=64, num_beams=1)
        question = self.tokenizer.decode(outputs[0], skip_special_tokens=True)
        return question

    def process_text(self, text, progress_callback=None):
        """Main pipeline to generate 10 MCQs, 7 Short, and 7 Long questions."""
        sentences = sent_tokenize(text)
        all_keywords = self.extract_keywords(text)
        
        results = {
            "mcqs": [],
            "short_questions": [],
            "long_questions": []
        }
        
        # 1. BROAD EXTRACTION
        random.shuffle(sentences)
        
        seen_q = set()
        unique_qa = []
        
        # Limit processing to speed up (max 50 sentences or 30 unique questions)
        process_limit = 50
        target_unique = 30
        sentences_to_process = sentences[:process_limit]
        total_steps = len(sentences_to_process)
        
        if progress_callback:
            progress_callback(5) # Initialized

        for i, sent in enumerate(sentences_to_process):
            if len(unique_qa) >= target_unique: break
            
            sent = sent.strip()
            if len(sent.split()) < 5: continue
            
            # Extract nouns from this sentence as potential answers
            words = word_tokenize(sent)
            tagged = pos_tag(words)
            potential_answers = [word for word, pos in tagged if pos.startswith('NN') and len(word) > 2]
            
            for answer in potential_answers[:1]:
                question = self.generate_question(sent, answer)
                if question and "?" in question:
                    q_lower = question.lower()
                    if q_lower not in seen_q:
                        unique_qa.append({
                            "question": question,
                            "answer": answer,
                            "context": sent
                        })
                        seen_q.add(q_lower)
            
            # Update progress (from 5% to 80%)
            if progress_callback:
                progress = 5 + int((i + 1) / total_steps * 75)
                progress_callback(progress)

        random.shuffle(unique_qa)

        if progress_callback:
            progress_callback(85) # Categorizing

        # 2. CATEGORIZE & FILL (Balanced Distribution)
        total_available = len(unique_qa)
        
        # MCQ Section
        mcq_pool = unique_qa[:10]
        for pair in mcq_pool:
            distractors = [k for k in all_keywords if k.lower() != pair['answer'].lower()]
            if len(distractors) < 3:
                distractors += ["Detail", "Component", "Aspect", "Factor"]
            
            options = [pair['answer']] + random.sample(distractors, 3)
            random.shuffle(options)
            results["mcqs"].append({
                "question": pair['question'],
                "answer": pair['answer'],
                "options": options
            })

        if progress_callback:
            progress_callback(90)

        # Short Questions
        short_pool = unique_qa[10:17] if total_available > 17 else (unique_qa[5:12] if total_available > 5 else unique_qa)
        for pair in short_pool:
            if len(results["short_questions"]) >= 7: break
            results["short_questions"].append({
                "question": pair['question'],
                "answer": pair['context'].strip()
            })

        if progress_callback:
            progress_callback(95)

        # Long Questions
        long_pool = unique_qa[17:24] if total_available > 24 else unique_qa[-7:]
        for pair in long_pool:
            if len(results["long_questions"]) >= 7: break
            q = pair['question']
            if not q.lower().startswith(("how", "why", "explain")):
                q = f"Explain the significance of {pair['answer']} in the following context: {q}"
            
            results["long_questions"].append({
                "question": q,
                "answer": f"Based on the provided text, {pair['context']} This illustrates how {pair['answer']} functions as a critical component of the system being described."
            })

        if progress_callback:
            progress_callback(100)

        return results


# Singleton instance
generator = None

def get_generator():
    global generator
    if generator is None:
        generator = QuestionGenerator()
    return generator

