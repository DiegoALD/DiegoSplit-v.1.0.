import React, { useState } from 'react';
import { Upload, Music, Sparkles, Github, Twitter, Layers } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import AudioProcessor from './components/AudioProcessor';
import { motion, AnimatePresence } from 'motion/react';

export default function App() {
  const [file, setFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      setFile(e.dataTransfer.files[0]);
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground selection:bg-primary/30">
      {/* Navigation */}
      <nav className="border-b border-border bg-background/50 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
              <Layers className="w-5 h-5 text-white" />
            </div>
            <span className="font-bold text-xl tracking-tight">DiegoSplit v.1.0</span>
          </div>
          <div className="flex items-center gap-4">
            <Badge variant="secondary" className="font-mono text-[10px] uppercase tracking-wider">v1.0.0-beta</Badge>
            <div className="h-4 w-[1px] bg-border mx-2" />
            <Button variant="ghost" size="icon" className="text-muted-foreground hover:text-foreground">
              <Github className="w-5 h-5" />
            </Button>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-4 py-12">
        <AnimatePresence mode="wait">
          {!file ? (
            <motion.div
              key="upload"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="max-w-2xl mx-auto text-center space-y-8"
            >
              <div className="space-y-4">
                <Badge variant="outline" className="px-4 py-1 border-primary/20 text-primary bg-primary/5">
                  AI-Powered Source Separation
                </Badge>
                <h1 className="text-5xl md:text-6xl font-extrabold tracking-tight leading-tight">
                  Split your audio into <span className="text-primary">perfect stems</span>
                </h1>
                <p className="text-lg text-muted-foreground max-w-lg mx-auto">
                  Upload any track and extract vocals, drums, bass, and instruments with professional precision.
                </p>
              </div>

              <div
                onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                className={`
                  relative group cursor-pointer
                  border-2 border-dashed rounded-3xl p-12 transition-all duration-300
                  ${isDragging ? 'border-primary bg-primary/5 scale-[1.02]' : 'border-border hover:border-primary/50 hover:bg-white/5'}
                `}
              >
                <input
                  type="file"
                  accept="audio/*"
                  onChange={handleFileChange}
                  className="absolute inset-0 opacity-0 cursor-pointer"
                />
                <div className="space-y-4">
                  <div className="w-16 h-16 bg-primary/10 rounded-2xl flex items-center justify-center mx-auto group-hover:scale-110 transition-transform">
                    <Upload className="w-8 h-8 text-primary" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-xl font-semibold">Drop your audio here</p>
                    <p className="text-sm text-muted-foreground">MP3, WAV, FLAC or AAC (Max 50MB)</p>
                  </div>
                  <Button variant="outline" className="mt-4">
                    Browse Files
                  </Button>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-8 pt-8 border-t border-border">
                <div className="space-y-2">
                  <div className="text-2xl font-bold">48kHz</div>
                  <p className="text-xs text-muted-foreground uppercase tracking-widest">High Fidelity</p>
                </div>
                <div className="space-y-2">
                  <div className="text-2xl font-bold">4 Stems</div>
                  <p className="text-xs text-muted-foreground uppercase tracking-widest">Full Separation</p>
                </div>
                <div className="space-y-2">
                  <div className="text-2xl font-bold">0ms</div>
                  <p className="text-xs text-muted-foreground uppercase tracking-widest">Zero Latency</p>
                </div>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="processor"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="space-y-8"
            >
              <div className="flex items-center justify-between">
                <Button 
                  variant="ghost" 
                  onClick={() => setFile(null)}
                  className="text-muted-foreground hover:text-foreground"
                >
                  ← Back to Upload
                </Button>
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-primary animate-pulse" />
                  <span className="text-sm font-medium">Processing at 32-bit float</span>
                </div>
              </div>
              
              <AudioProcessor file={file} />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Footer */}
      <footer className="border-t border-border mt-24 py-12 bg-black/20">
        <div className="max-w-7xl mx-auto px-4 flex flex-col md:flex-row justify-between items-center gap-8">
          <div className="flex items-center gap-2 opacity-50">
            <Layers className="w-5 h-5" />
            <span className="font-bold">DiegoSplit v.1.0</span>
          </div>
          <div className="flex gap-8 text-sm text-muted-foreground">
            <a href="#" className="hover:text-primary transition-colors">Privacy</a>
            <a href="#" className="hover:text-primary transition-colors">Terms</a>
            <a href="#" className="hover:text-primary transition-colors">API</a>
            <a href="#" className="hover:text-primary transition-colors">Contact</a>
          </div>
          <div className="flex gap-4">
            <Button variant="ghost" size="icon" className="opacity-50 hover:opacity-100">
              <Twitter className="w-5 h-5" />
            </Button>
          </div>
        </div>
      </footer>
    </div>
  );
}
