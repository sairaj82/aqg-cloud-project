import React, { useState } from 'react';
import axios from 'axios';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Upload, FileText, Send, Sparkles, CheckCircle, 
  Download, AlertCircle, Loader2, Bookmark, 
  GraduationCap, Users, LayoutList, ClipboardCheck,
  FileSearch, PenTool, BookOpen, Layers
} from 'lucide-react';

const API_BASE = 'http://localhost:5000/api';
axios.defaults.timeout = 300000; // 5 minutes timeout for heavy AI processing

function App() {
  const [text, setText] = useState('');
  const [file, setFile] = useState(null);
  const [activeTab, setActiveTab] = useState('text'); // 'text' or 'pdf'
  const [resultTab, setResultTab] = useState('mcqs'); // 'mcqs', 'short', 'long'
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [loadingMessage, setLoadingMessage] = useState('');
  const [results, setResults] = useState(null); 
  const [error, setError] = useState(null);
  const [downloading, setDownloading] = useState(null); // 'student' or 'teacher' or null

  const messages = [
    "Analyzing document structure...",
    "Extracting key concepts...",
    "Synthesizing MCQ distractors...",
    "Formatting student templates...",
    "Generating deep context questions...",
    "Finalizing assessment set..."
  ];

  const handleProcess = async () => {
    setLoading(true);
    setProgress(0);
    setError(null);
    setResults(null);
    setLoadingMessage(messages[0]);

    const requestId = Math.random().toString(36).substring(7);
    let pollInterval;

    // Start polling progress
    pollInterval = setInterval(async () => {
      try {
        const { data } = await axios.get(`${API_BASE}/progress/${requestId}`);
        setProgress(data.progress);
        
        // Update message based on progress
        const msgIdx = Math.min(Math.floor(data.progress / 20), messages.length - 1);
        setLoadingMessage(messages[msgIdx]);
      } catch (e) {
        console.error("Progress poll error", e);
      }
    }, 1000);

    try {
      if (activeTab === 'text') {
        if (!text.trim() || text.length < 50) throw new Error("Please provide more text (at least 50 chars) for better yield.");
        const response = await axios.post(`${API_BASE}/process-text`, { text, request_id: requestId });
        setResults(response.data.results);
      } else {
        if (!file) throw new Error("Please upload a PDF file first.");
        const formData = new FormData();
        formData.append('file', file);
        formData.append('request_id', requestId);
        const response = await axios.post(`${API_BASE}/process-pdf`, formData);
        setResults(response.data.results);
      }
      setProgress(100);
    } catch (err) {
      setError(err.response?.data?.error || err.message);
    } finally {
      clearInterval(pollInterval);
      setLoading(false);
    }
  };

  const handleDownload = async (mode) => {
    if (!results) return;
    setDownloading(mode);
    try {
      const response = await axios.post(`${API_BASE}/download-pdf`, { results, mode }, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `Exam_${mode.capitalize()}_Copy.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (err) {
      alert("Download failed: " + err.message);
    } finally {
      setDownloading(null);
    }
  };

  const totalQuestions = results ? 
    (results.mcqs?.length || 0) + 
    (results.short_questions?.length || 0) + 
    (results.long_questions?.length || 0) : 0;

  const TabButton = ({ id, label, icon: Icon, active, onClick }) => (
    <button onClick={onClick}
      className={`flex items-center gap-2 px-6 py-3 rounded-xl font-bold uppercase tracking-widest transition-all border ${
        active ? 'tab-active bg-indigo-500/10 border-indigo-500/50' : 'text-slate-500 border-transparent hover:text-slate-300'
      }`}>
      <Icon size={18} /> {label}
    </button>
  );

  return (
    <div className="min-h-screen p-4 md:p-8 selection:bg-indigo-500/30">
      <nav className="max-w-6xl mx-auto flex justify-between items-center mb-12">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-indigo-600 rounded-2xl flex items-center justify-center shadow-lg shadow-indigo-500/30 float">
            <Layers className="text-white" size={24} />
          </div>
          <div>
            <h1 className="text-3xl font-black tracking-tighter text-white">NLP <span className="gradient-text">ELITE</span></h1>
            <p className="text-[10px] uppercase tracking-widest text-slate-500 font-bold">Advanced Question Engine</p>
          </div>
        </div>
        <div className="hidden md:flex gap-8 items-center bg-slate-900/40 p-2 px-6 rounded-full border border-white/5">
           <div className="flex items-center gap-2 text-[10px] font-black text-slate-400 tracking-widest hover:text-indigo-400 transition-colors cursor-default"><Users size={12}/> STUDENT READY</div>
           <div className="w-1 h-1 bg-slate-800 rounded-full"></div>
           <div className="flex items-center gap-2 text-[10px] font-black text-slate-400 tracking-widest hover:text-indigo-400 transition-colors cursor-default"><GraduationCap size={12}/> TEACHER OPTIMIZED</div>
        </div>
      </nav>

      <main className="max-w-5xl mx-auto mt-4">
        <section className="text-center mb-12">
          <motion.h2 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-5xl md:text-7xl font-black text-white mb-6 leading-[1.05] tracking-tight">
            Intelligent <br/><span className="gradient-text">Assessment Builder</span>
          </motion.h2>
          <p className="text-slate-400 text-lg max-w-2xl mx-auto leading-relaxed font-medium">
            Generate complex exams in seconds. Extract MCQs, Short, and Long questions <br/>with advanced T5 context awareness.
          </p>
        </section>

        {/* Input Region */}
        <section className="glass p-8 md:p-10 mb-16 relative overflow-hidden group">
          <div className="absolute -top-20 -right-20 w-40 h-40 bg-indigo-600/10 rounded-full blur-3xl group-hover:bg-indigo-600/20 transition-all duration-700"></div>
          
          <div className="flex p-1 bg-slate-950/50 rounded-2xl border border-white/5 mb-8 w-fit mx-auto md:mx-0">
            {['text', 'pdf'].map(tab => (
              <button key={tab} onClick={() => setActiveTab(tab)}
                className={`px-8 py-3 rounded-xl font-black uppercase tracking-widest text-xs transition-all ${
                  activeTab === tab ? 'bg-indigo-600 text-white shadow-xl' : 'text-slate-500 hover:text-slate-300'
                }`}>
                {tab === 'text' ? 'Source Text' : 'Import PDF'}
              </button>
            ))}
          </div>

          <div className="relative">
            <textarea 
              className={`w-full h-72 bg-slate-950/50 text-white p-8 rounded-3xl border border-white/5 focus:border-indigo-500/50 outline-none transition-all mb-8 text-lg font-medium leading-relaxed placeholder:text-slate-700 ${activeTab === 'text' ? 'block' : 'hidden'}`}
              placeholder="Paste your learning material here... (The more context, the better the questions!)"
              value={text} onChange={(e) => setText(e.target.value)} />
            
            {activeTab === 'pdf' && (
              <div className="h-72 border-2 border-dashed border-slate-800 rounded-3xl flex flex-col items-center justify-center bg-slate-950/30 mb-8 hover:bg-slate-950/50 transition-all cursor-pointer group relative">
                <input type="file" accept=".pdf" className="absolute inset-0 opacity-0 cursor-pointer" onChange={(e) => setFile(e.target.files[0])} />
                <div className="w-16 h-16 bg-indigo-500/10 rounded-2xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                  <Upload className="text-indigo-400" size={32} />
                </div>
                <p className="text-lg font-bold text-slate-300 group-hover:text-white transition-colors">{file ? file.name : "Select or Drop Exam PDF"}</p>
                <p className="text-xs text-slate-500 uppercase tracking-widest mt-2">Maximum file size: 10MB</p>
              </div>
            )}
          </div>

          <button onClick={handleProcess} disabled={loading} className="btn-premium w-full py-6 text-white rounded-2xl font-black uppercase tracking-widest text-lg md:text-xl active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed">
            {loading ? (
              <div className="w-full flex flex-col items-center">
                <div className="flex items-center justify-center gap-3 mb-4">
                  <Loader2 className="animate-spin" /> {loadingMessage}
                </div>
                
                <div className="w-full max-w-md bg-white/10 h-3 rounded-full overflow-hidden border border-white/5 mb-2">
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: `${progress}%` }}
                    className="h-full bg-indigo-500 shadow-[0_0_15px_rgba(99,102,241,0.5)]"
                  />
                </div>
                
                <div className="flex justify-between w-full max-w-md px-1">
                   <span className="text-[10px] font-black text-indigo-300 uppercase tracking-widest">{progress}% COMPLETE</span>
                   <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">T5-BASE ENGINE</span>
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-center gap-3">
                <Sparkles size={20} /> Generate Question Set
              </div>
            )}
          </button>
          
          {error && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mt-8 p-5 bg-red-900/10 border border-red-500/20 text-red-300 rounded-2xl font-bold text-sm flex items-center gap-3">
              <AlertCircle size={18}/> {error}
            </motion.div>
          )}
        </section>

        {/* Results Region */}
        <AnimatePresence>
          {results && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="pb-32">
              <div className="flex flex-col md:flex-row items-center justify-between gap-8 mb-12 p-10 glass rounded-[2.5rem] relative overflow-hidden">
                <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500/5 blur-3xl -z-10"></div>
                 <div className="space-y-2">
                    <h3 className="text-3xl font-black text-white">Generation Result</h3>
                    <div className="flex items-center gap-4">
                      <div className="px-3 py-1 bg-indigo-500/20 rounded-full border border-indigo-500/30 flex items-center gap-2">
                        <Sparkles size={14} className="text-indigo-400"/>
                        <span className="text-[10px] font-black text-indigo-300 uppercase tracking-widest">{totalQuestions} Questions Total</span>
                      </div>
                    </div>
                 </div>
                 <div className="flex flex-wrap gap-4 w-full md:w-auto">
                    <button 
                      onClick={() => handleDownload('student')} 
                      disabled={downloading}
                      className="flex-1 md:flex-none px-6 py-4 bg-slate-800 hover:bg-slate-700 text-white rounded-xl font-black text-xs uppercase tracking-widest flex items-center justify-center gap-3 transition-all">
                      {downloading === 'student' ? <Loader2 className="animate-spin" /> : <><GraduationCap size={16} /> Student Copy</>}
                    </button>
                    <button 
                      onClick={() => handleDownload('teacher')} 
                      disabled={downloading}
                      className="flex-1 md:flex-none px-6 py-4 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-black text-xs uppercase tracking-widest flex items-center justify-center gap-3 transition-all shadow-lg shadow-emerald-500/20">
                      {downloading === 'teacher' ? <Loader2 className="animate-spin" /> : <><Users size={16} /> Teacher Key</>}
                    </button>
                 </div>
              </div>

              {/* Result Tabs */}
              <div className="flex gap-2 mb-8 border-b border-white/5 pb-4 overflow-x-auto no-scrollbar">
                <TabButton id="mcqs" label={`MCQs (${results.mcqs?.length || 0})`} icon={LayoutList} active={resultTab === 'mcqs'} onClick={() => setResultTab('mcqs')} />
                <TabButton id="short" label={`Short Questions (${results.short_questions?.length || 0})`} icon={PenTool} active={resultTab === 'short'} onClick={() => setResultTab('short')} />
                <TabButton id="long" label={`Long / Deep (${results.long_questions?.length || 0})`} icon={BookOpen} active={resultTab === 'long'} onClick={() => setResultTab('long')} />
              </div>

              {/* Questions Display */}
              <div className="space-y-6">
                {resultTab === 'mcqs' && results.mcqs?.map((item, idx) => (
                  <QuestionCard key={idx} index={idx + 1} type="MCQ" {...item} />
                ))}
                {resultTab === 'short' && results.short_questions?.map((item, idx) => (
                  <QuestionCard key={idx} index={idx + 1} type="Short" {...item} />
                ))}
                {resultTab === 'long' && results.long_questions?.map((item, idx) => (
                  <QuestionCard key={idx} index={idx + 1} type="Long" {...item} />
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <footer className="py-16 text-center border-t border-white/5 mt-20">
         <div className="flex items-center justify-center gap-2 mb-4 opacity-50">
           <Bookmark size={14} className="text-indigo-400"/>
           <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Built for Academic Excellence</p>
         </div>
      </footer>
    </div>
  );
}

const QuestionCard = ({ index, type, question, answer, options }) => (
  <motion.div 
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ delay: index * 0.05 }}
    className="glass p-8 relative overflow-hidden card-reveal mb-6"
  >
    <div className="flex items-start justify-between mb-6">
      <div className="flex items-center gap-4">
        <span className="w-10 h-10 bg-indigo-500/10 rounded-xl flex items-center justify-center font-black text-indigo-400 text-sm border border-indigo-500/20">#{index}</span>
        <h4 className="text-xl font-bold text-white leading-tight">{question}</h4>
      </div>
    </div>
    
    {type === 'MCQ' ? (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-6">
        {options.map((opt, i) => (
          <div key={i} className={`p-4 rounded-xl border flex items-center gap-3 transition-all ${
            opt === answer ? 'bg-indigo-500/10 border-indigo-500/30' : 'bg-slate-900/40 border-white/5'
          }`}>
            <span className="w-6 h-6 rounded-lg bg-slate-950 flex items-center justify-center font-black text-slate-500 text-[10px]">{String.fromCharCode(65 + i)}</span>
            <span className={opt === answer ? 'text-indigo-100 font-bold' : 'text-slate-400 font-medium'}>{opt}</span>
            {opt === answer && <CheckCircle size={14} className="text-indigo-400 ml-auto" />}
          </div>
        ))}
      </div>
    ) : (
      <div className="mt-4 p-6 bg-slate-950/40 rounded-2xl border border-white/5">
        <div className="flex items-center gap-2 mb-3">
           <ClipboardCheck size={14} className="text-emerald-400" />
           <span className="text-[10px] uppercase font-black tracking-widest text-emerald-300">Suggested Answer</span>
        </div>
        <p className="text-slate-300 leading-relaxed italic">{answer}</p>
      </div>
    )}
  </motion.div>
);

String.prototype.capitalize = function() {
  return this.charAt(0).toUpperCase() + this.slice(1);
}

export default App;
