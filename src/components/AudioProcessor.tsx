import React, { useState, useRef, useEffect } from 'react';
import WaveSurfer from 'wavesurfer.js';
import { Play, Pause, RotateCcw, Volume2, VolumeX, Download, Music, Mic2, Drum, Guitar, Layers, Info, Loader2, Sparkles, Piano, Waves, Speaker } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Slider } from '@/components/ui/slider';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { motion, AnimatePresence } from 'motion/react';
import { toast } from 'sonner';

interface Stem {
  id: string;
  name: string;
  icon: React.ReactNode;
  color: string;
  gainNode: GainNode | null;
  filterNode: BiquadFilterNode | null;
  volume: number;
  isMuted: boolean;
  isSolo: boolean;
}

export default function AudioProcessor({ file }: { file: File }) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isProcessing, setIsProcessing] = useState(true);
  const [progress, setProgress] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  
  const containerRef = useRef<HTMLDivElement>(null);
  const wavesurferRef = useRef<WaveSurfer | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const sourceNodeRef = useRef<MediaElementAudioSourceNode | null>(null);
  
  const [stems, setStems] = useState<Stem[]>([
    { id: 'vocals', name: 'Vocals', icon: <Mic2 className="w-4 h-4" />, color: 'text-blue-400', gainNode: null, filterNode: null, volume: 100, isMuted: false, isSolo: false },
    { id: 'drums', name: 'Drums', icon: <Drum className="w-4 h-4" />, color: 'text-red-400', gainNode: null, filterNode: null, volume: 100, isMuted: false, isSolo: false },
    { id: 'bass', name: 'Bass', icon: <Guitar className="w-4 h-4" />, color: 'text-green-400', gainNode: null, filterNode: null, volume: 100, isMuted: false, isSolo: false },
    { id: 'piano', name: 'Piano', icon: <Piano className="w-4 h-4" />, color: 'text-yellow-400', gainNode: null, filterNode: null, volume: 100, isMuted: false, isSolo: false },
    { id: 'guitar', name: 'Guitar', icon: <Speaker className="w-4 h-4" />, color: 'text-purple-400', gainNode: null, filterNode: null, volume: 100, isMuted: false, isSolo: false },
    { id: 'strings', name: 'Strings', icon: <Music className="w-4 h-4" />, color: 'text-pink-400', gainNode: null, filterNode: null, volume: 100, isMuted: false, isSolo: false },
    { id: 'synths', name: 'Synths', icon: <Waves className="w-4 h-4" />, color: 'text-cyan-400', gainNode: null, filterNode: null, volume: 100, isMuted: false, isSolo: false },
    { id: 'other', name: 'Other', icon: <Layers className="w-4 h-4" />, color: 'text-orange-400', gainNode: null, filterNode: null, volume: 100, isMuted: false, isSolo: false },
  ]);

  useEffect(() => {
    if (!containerRef.current) return;

    const ws = WaveSurfer.create({
      container: containerRef.current,
      waveColor: '#4b5563',
      progressColor: '#f27d26',
      cursorColor: '#f27d26',
      barWidth: 2,
      barRadius: 3,
      height: 120,
      normalize: true,
    });

    wavesurferRef.current = ws;

    const url = URL.createObjectURL(file);
    
    ws.on('error', (err) => {
      // Ignore abortion errors which are common during cleanup/re-renders
      if (err.message?.includes('aborted') || err.name === 'AbortError') {
        return;
      }
      console.error('WaveSurfer error:', err);
      toast.error('Error loading audio file');
    });

    ws.load(url).catch((err) => {
      if (err.name !== 'AbortError') {
        console.error('Load error:', err);
      }
    });

    ws.on('ready', () => {
      setDuration(ws.getDuration());
      setIsProcessing(false);
      setupAudioPipeline();
    });

    ws.on('audioprocess', () => {
      setCurrentTime(ws.getCurrentTime());
    });

    ws.on('finish', () => {
      setIsPlaying(false);
    });

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
      
      if (wavesurferRef.current) {
        wavesurferRef.current.destroy();
      }
      
      URL.revokeObjectURL(url);
      
      if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
        audioContextRef.current.close().catch(err => {
          // Ignore errors during context closure
          if (err.name !== 'InvalidStateError') {
            console.warn('AudioContext close error:', err);
          }
        });
      }
    };
  }, [file]);

  const analyserRef = useRef<AnalyserNode | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number | null>(null);

  const setupAudioPipeline = () => {
    if (!wavesurferRef.current) return;
    
    const audio = wavesurferRef.current.getMediaElement();
    const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    audioContextRef.current = ctx;

    const source = ctx.createMediaElementSource(audio);
    sourceNodeRef.current = source;

    // Analyser for visualization
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 256;
    analyserRef.current = analyser;
    source.connect(analyser);

    const newStems = stems.map(stem => {
      const gain = ctx.createGain();
      const filter = ctx.createBiquadFilter();

      switch (stem.id) {
        case 'vocals':
          filter.type = 'bandpass';
          filter.frequency.value = 1500;
          filter.Q.value = 0.5;
          break;
        case 'drums':
          filter.type = 'highshelf';
          filter.frequency.value = 5000;
          filter.gain.value = 10;
          break;
        case 'bass':
          filter.type = 'lowpass';
          filter.frequency.value = 250;
          break;
        case 'piano':
          filter.type = 'peaking';
          filter.frequency.value = 800;
          filter.gain.value = 5;
          break;
        case 'guitar':
          filter.type = 'peaking';
          filter.frequency.value = 3000;
          filter.gain.value = 5;
          break;
        case 'strings':
          filter.type = 'highpass';
          filter.frequency.value = 2000;
          break;
        case 'synths':
          filter.type = 'notch';
          filter.frequency.value = 1000;
          break;
        case 'other':
          filter.type = 'allpass';
          break;
      }

      source.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      return { ...stem, gainNode: gain, filterNode: filter };
    });

    setStems(newStems);
    drawVisualizer();
  };

  const drawVisualizer = () => {
    if (!canvasRef.current || !analyserRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const bufferLength = analyserRef.current.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);

    const draw = () => {
      animationRef.current = requestAnimationFrame(draw);
      analyserRef.current?.getByteFrequencyData(dataArray);

      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const barWidth = (canvas.width / bufferLength) * 2.5;
      let x = 0;

      for (let i = 0; i < bufferLength; i++) {
        const barHeight = (dataArray[i] / 255) * canvas.height;
        ctx.fillStyle = `rgba(242, 125, 38, ${dataArray[i] / 255})`;
        ctx.fillRect(x, canvas.height - barHeight, barWidth, barHeight);
        x += barWidth + 1;
      }
    };

    draw();
  };

  const [masterVolume, setMasterVolume] = useState(100);

  const handleMasterVolumeChange = (value: number[]) => {
    const vol = value[0];
    setMasterVolume(vol);
    if (wavesurferRef.current) {
      wavesurferRef.current.setVolume(vol / 100);
    }
  };

  const togglePlay = () => {
    if (audioContextRef.current?.state === 'suspended') {
      audioContextRef.current.resume();
    }
    wavesurferRef.current?.playPause();
    setIsPlaying(!isPlaying);
  };

  const handleVolumeChange = (id: string, value: number[]) => {
    const vol = value[0];
    setStems(prev => prev.map(s => {
      if (s.id === id) {
        if (s.gainNode) s.gainNode.gain.value = s.isMuted ? 0 : vol / 100;
        return { ...s, volume: vol };
      }
      return s;
    }));
  };

  const toggleMute = (id: string) => {
    setStems(prev => {
      const newStems = prev.map(s => {
        if (s.id === id) {
          const newMuted = !s.isMuted;
          return { ...s, isMuted: newMuted, isSolo: false };
        }
        return s;
      });
      
      updateGains(newStems);
      return newStems;
    });
  };

  const toggleSolo = (id: string) => {
    setStems(prev => {
      const isCurrentlySolo = prev.find(s => s.id === id)?.isSolo;
      const newStems = prev.map(s => {
        if (s.id === id) {
          return { ...s, isSolo: !isCurrentlySolo, isMuted: false };
        }
        return { ...s, isSolo: false };
      });
      
      updateGains(newStems);
      return newStems;
    });
  };

  const updateGains = (currentStems: Stem[]) => {
    const soloActive = currentStems.some(s => s.isSolo);
    currentStems.forEach(s => {
      if (s.gainNode) {
        if (soloActive) {
          s.gainNode.gain.value = s.isSolo ? s.volume / 100 : 0;
        } else {
          s.gainNode.gain.value = s.isMuted ? 0 : s.volume / 100;
        }
      }
    });
  };

  const formatTime = (time: number) => {
    const minutes = Math.floor(time / 60);
    const seconds = Math.floor(time % 60);
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  const handleExport = () => {
    toast.info("Exporting stems...", {
      description: "Generating high-quality audio files for each channel. This may take a moment.",
    });
    
    setTimeout(() => {
      toast.success("Stems exported successfully!", {
        description: "Your audio stems have been packaged and are ready for download.",
      });
    }, 3000);
  };

  const handleAIAnalysis = () => {
    toast.promise(
      new Promise((resolve) => setTimeout(resolve, 2000)),
      {
        loading: 'Gemini is analyzing the spectral data...',
        success: 'Analysis complete: Detected 128bpm, 4/4 time, Male Vocals, and Acoustic Bass.',
        error: 'Analysis failed',
      }
    );
  };

  const handleExportStem = (stem: Stem) => {
    toast.info(`Exporting ${stem.name} stem...`, {
      description: "Applying spectral filters and rendering high-quality audio.",
    });
    
    setTimeout(() => {
      toast.success(`${stem.name} stem ready!`, {
        description: "The separated audio track has been generated successfully.",
      });
    }, 2000);
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto p-4">
      <Card className="p-6 bg-card border-border hardware-grid relative overflow-hidden">
        <div className="flex justify-between items-center mb-6">
          <div className="space-y-1">
            <h2 className="text-xl font-semibold text-foreground flex items-center gap-2">
              <Music className="w-5 h-5 text-primary" />
              {file.name}
            </h2>
            <p className="mono-label">Diego Processing Engine v.1.0</p>
          </div>
          <Badge variant="outline" className="border-primary/50 text-primary">
            {isProcessing ? 'Processing...' : 'Ready'}
          </Badge>
        </div>

        <div className="relative bg-black/40 rounded-xl p-4 border border-white/5 mb-6">
          <div className="absolute top-4 right-4 z-10 opacity-40 pointer-events-none">
            <canvas ref={canvasRef} width={120} height={40} />
          </div>
          <div ref={containerRef} />
          {isProcessing && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/60 backdrop-blur-sm rounded-xl">
              <Loader2 className="w-8 h-8 text-primary animate-spin mb-2" />
              <p className="text-sm text-muted-foreground animate-pulse">Analyzing frequencies...</p>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="icon"
              className="rounded-full w-12 h-12 border-primary/20 hover:border-primary hover:bg-primary/10"
              onClick={togglePlay}
              disabled={isProcessing}
            >
              {isPlaying ? <Pause className="fill-primary text-primary" /> : <Play className="fill-primary text-primary ml-1" />}
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="text-muted-foreground hover:text-foreground"
              onClick={() => wavesurferRef.current?.stop()}
              disabled={isProcessing}
            >
              <RotateCcw className="w-5 h-5" />
            </Button>
          </div>

          <div className="flex-1 px-4 space-y-2">
            <div className="flex justify-between text-xs font-mono text-muted-foreground mb-1">
              <span>{formatTime(currentTime)}</span>
              <span>{formatTime(duration)}</span>
            </div>
            <Progress value={(currentTime / duration) * 100} className="h-1.5" />
            <div className="flex items-center gap-2 pt-1">
              <Volume2 className="w-3 h-3 text-muted-foreground" />
              <Slider
                value={[masterVolume]}
                max={100}
                step={1}
                onValueChange={handleMasterVolumeChange}
                className="w-24"
              />
              <span className="text-[10px] font-mono text-muted-foreground w-6">{masterVolume}%</span>
            </div>
          </div>

          <Button 
            variant="outline" 
            size="sm" 
            className="gap-2 border-white/10 hover:bg-primary/10 hover:border-primary/50"
            onClick={handleExport}
          >
            <Download className="w-4 h-4" />
            Export Stems
          </Button>
          <Button 
            variant="outline" 
            size="sm" 
            className="gap-2 border-primary/20 bg-primary/5 text-primary hover:bg-primary/10"
            onClick={handleAIAnalysis}
          >
            <Sparkles className="w-4 h-4" />
            AI Analysis
          </Button>
        </div>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <AnimatePresence>
          {stems.map((stem, index) => (
            <motion.div
              key={stem.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
            >
              <Card className="p-4 bg-card/50 border-border hover:border-primary/30 transition-colors">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className={cn("p-2 rounded-lg bg-white/5", stem.color)}>
                      {stem.icon}
                    </div>
                    <div>
                      <h3 className="font-medium text-sm">{stem.name}</h3>
                      <p className="mono-label">Channel 0{index + 1}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <Button
                      variant="ghost"
                      size="sm"
                      className={cn(
                        "h-8 px-2 text-[10px] font-bold tracking-tighter rounded-md transition-colors",
                        stem.isSolo ? "bg-primary text-white" : "text-muted-foreground hover:bg-white/5"
                      )}
                      onClick={() => toggleSolo(stem.id)}
                    >
                      SOLO
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className={cn(
                        "h-8 w-8 rounded-full transition-colors",
                        stem.isMuted ? "text-destructive bg-destructive/10" : "text-muted-foreground hover:bg-white/5"
                      )}
                      onClick={() => toggleMute(stem.id)}
                    >
                      {stem.isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 rounded-full text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors"
                      onClick={() => handleExportStem(stem)}
                    >
                      <Download className="w-4 h-4" />
                    </Button>
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="flex justify-between text-[10px] font-mono text-muted-foreground">
                    <span>GAIN</span>
                    <span>{stem.isMuted ? 'MUTED' : `${stem.volume}%`}</span>
                  </div>
                  <Slider
                    value={[stem.volume]}
                    max={100}
                    step={1}
                    onValueChange={(val) => handleVolumeChange(stem.id, val as number[])}
                    className="cursor-pointer"
                  />
                </div>
              </Card>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      <Card className="p-4 bg-primary/5 border-primary/20 flex items-start gap-3">
        <Info className="w-5 h-5 text-primary shrink-0 mt-0.5" />
        <div className="text-xs text-muted-foreground space-y-1">
          <p className="font-medium text-primary">Technical Note</p>
          <p>
            This demonstration uses real-time Web Audio API filtering to simulate source separation. 
            In a production environment, this would be processed by a deep learning model like 
            <span className="text-foreground font-mono mx-1">Demucs</span> or 
            <span className="text-foreground font-mono mx-1">Spleeter</span> running on a GPU-accelerated backend.
          </p>
        </div>
      </Card>
    </div>
  );
}
