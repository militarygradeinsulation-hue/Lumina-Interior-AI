
import React, { useState, useEffect, useRef } from 'react';
import { DesignProject, GenerationState, RoomType, ImageSize, AspectRatio, DetectedObject, LightingConfig } from '../types';

interface EditorProps {
  project: DesignProject | null;
  genState: GenerationState;
  onGenerate: (prompt: string, roomType: RoomType, color?: string, config?: { size: ImageSize; ratio: AspectRatio, quality?: 'standard' | 'studio' }, lighting?: LightingConfig) => void;
  onUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onAnalyze: (deepAnalysisQuery?: string) => void;
  onResearch: (query: string) => Promise<string>;
  onReset: () => void;
  onUndo: () => void;
  onRedo: () => void;
  canUndo: boolean;
  canRedo: boolean;
}

const Editor: React.FC<EditorProps> = ({ 
  project, 
  genState, 
  onGenerate, 
  onUpload, 
  onAnalyze,
  onResearch,
  onReset,
  onUndo,
  onRedo,
  canUndo,
  canRedo
}) => {
  const [prompt, setPrompt] = useState('');
  const [deepQuery, setDeepQuery] = useState('');
  const [researchQuery, setResearchQuery] = useState('');
  const [researchResult, setResearchResult] = useState<string | null>(null);
  const [roomType, setRoomType] = useState<RoomType>(RoomType.LIVING_ROOM);
  const [selectedColor, setSelectedColor] = useState('#00FFFF');
  const [mode, setMode] = useState<'upload' | 'imagine'>('imagine');
  const [quality, setQuality] = useState<'standard' | 'studio'>('standard');
  const [hoveredObject, setHoveredObject] = useState<string | null>(null);
  const [isEyedropperActive, setIsEyedropperActive] = useState(false);
  
  // Viewport State
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const [startPan, setStartPan] = useState({ x: 0, y: 0 });
  const [isInsightsVisible, setInsightsVisible] = useState(true);
  const [sliderPosition, setSliderPosition] = useState(50);
  const [isSliding, setIsSliding] = useState(false);
  
  // Dynamic Image Sizing
  const [imageAspectRatio, setImageAspectRatio] = useState(16 / 9);

  // Lighting State
  const [lightIntensity, setLightIntensity] = useState(70);
  const [lightColor, setLightColor] = useState('#ffffff');
  const [lightDirection, setLightDirection] = useState<LightingConfig['direction']>('Natural');

  const imageContainerRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);
  const sliderRef = useRef<HTMLDivElement>(null);
  
  // Generation Config
  const [imgSize, setImgSize] = useState<ImageSize>('1K');
  const [imgRatio, setImgRatio] = useState<AspectRatio>('16:9');

  const sizes: ImageSize[] = ['1K', '2K', '4K'];
  const ratios: AspectRatio[] = ['1:1', '2:3', '3:2', '3:4', '4:3', '9:16', '16:9', '21:9'];
  const directions: LightingConfig['direction'][] = ['Natural', 'Dramatic', 'Ambient', 'Backlit', 'Direct'];

  const styles = [
    { label: "FURNITURE SWAP", prompt: "Replace the primary furniture with high-end modern minimalist pieces." },
    { label: "DECLUTTER", prompt: "Remove all small objects, clutter, and mess to create a perfectly clean, staged space." },
    { label: "CYBER-LOFT", prompt: "Apply a high-tech cyber-loft aesthetic with industrial metal and neon accents." },
    { label: "SOLARPUNK", prompt: "Add lush biophilic walls, plants, and sustainable warm wood materials." },
    { label: "NEO-MINIMAL", prompt: "Convert the space into a futuristic neo-minimalist style with cyan ambient lighting." }
  ];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim()) return;
    onGenerate(prompt, roomType, selectedColor, mode === 'imagine' ? { size: imgSize, ratio: imgRatio, quality } : { size: imgSize, ratio: imgRatio, quality }, {
      intensity: lightIntensity,
      color: lightColor,
      direction: lightDirection
    });
  };

  const handleDeepAnalysis = (e: React.FormEvent) => {
    e.preventDefault();
    if (!deepQuery.trim()) return;
    onAnalyze(deepQuery);
    setDeepQuery('');
  };

  const handleResearchSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!researchQuery.trim()) return;
    const result = await onResearch(researchQuery);
    setResearchResult(result);
  };

  const handleObjectClick = (objName: string) => {
    if (isEyedropperActive) return;
    setPrompt(`Replace the ${objName} with a `);
    const textarea = document.querySelector('textarea');
    if (textarea) textarea.focus();
  };

  const handleImageClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isEyedropperActive || !imageRef.current) return;

    const rect = imageRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = imageRef.current.naturalWidth;
    canvas.height = imageRef.current.naturalHeight;
    ctx.drawImage(imageRef.current, 0, 0);

    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;

    const pixelData = ctx.getImageData(x * scaleX, y * scaleY, 1, 1).data;
    const hex = "#" + [pixelData[0], pixelData[1], pixelData[2]]
      .map(c => c.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase();
    
    setSelectedColor(hex);
    setIsEyedropperActive(false);
  };
  
  const resetZoom = () => {
    setZoom(1);
    setPan({x: 0, y: 0});
  }

  useEffect(() => {
    resetZoom();
  }, [project?.id]);

  const onImageLoad = (e: React.SyntheticEvent<HTMLImageElement>) => {
    const { naturalWidth, naturalHeight } = e.currentTarget;
    if (naturalWidth && naturalHeight) {
      setImageAspectRatio(naturalWidth / naturalHeight);
    }
  };

  // Panning Logic
  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (zoom <= 1) return;
    setIsPanning(true);
    setStartPan({ x: e.clientX - pan.x, y: e.clientY - pan.y });
  };
  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isPanning) return;
    setPan({ x: e.clientX - startPan.x, y: e.clientY - startPan.y });
  };
  const handleMouseUp = () => setIsPanning(false);

  // Slider Logic
  const handleSliderMove = (e: MouseEvent) => {
    if (!isSliding || !sliderRef.current) return;
    const rect = sliderRef.current.parentElement!.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const percentage = Math.max(0, Math.min(100, (x / rect.width) * 100));
    setSliderPosition(percentage);
  };
  const handleSliderUp = () => setIsSliding(false);

  useEffect(() => {
    if (isSliding) {
      window.addEventListener('mousemove', handleSliderMove);
      window.addEventListener('mouseup', handleSliderUp);
    }
    return () => {
      window.removeEventListener('mousemove', handleSliderMove);
      window.removeEventListener('mouseup', handleSliderUp);
    }
  }, [isSliding]);


  const renderStylePresets = () => (
    <div className="bg-muted/40 border border-primary/10 p-6 rounded-[2rem]">
      <h3 className="text-[10px] font-black text-primary/50 uppercase tracking-[0.3em] mb-4 text-center font-display">Style Vectors</h3>
      <div className="grid grid-cols-1 gap-2">
        {styles.map((s, idx) => (
          <button 
            key={idx} 
            type="button" 
            onClick={() => setPrompt(s.prompt)} 
            className={`text-left p-3 rounded-xl border transition-all duration-300 flex items-center justify-between group/item ${prompt === s.prompt ? 'bg-primary/10 border-primary/50' : 'bg-black/40 border-primary/10 hover:border-primary/40'}`}
          >
            <span className={`text-[9px] font-black uppercase tracking-widest font-body ${prompt === s.prompt ? 'text-primary' : 'text-muted-foreground'}`}>{s.label}</span>
          </button>
        ))}
      </div>
    </div>
  );

  const renderIntelligenceTools = () => (
    <div className="space-y-6">
      {/* High Thinking Mode */}
      <div className="bg-muted/40 border border-primary/10 p-6 rounded-[2rem]">
        <div className="flex items-center gap-2 mb-4">
          <div className="w-2 h-2 rounded-full bg-primary animate-pulse"></div>
          <h3 className="text-[10px] font-black text-primary uppercase tracking-[0.3em] font-display">Neural Deep Thinking</h3>
        </div>
        <form onSubmit={handleDeepAnalysis} className="space-y-3">
          <input 
            type="text" 
            placeholder="Complex architectural query..." 
            value={deepQuery}
            onChange={(e) => setDeepQuery(e.target.value)}
            className="w-full bg-black border border-primary/20 rounded-xl px-4 py-3 text-[10px] font-bold text-foreground outline-none focus:border-primary font-body"
          />
          <button 
            type="submit" 
            disabled={!deepQuery.trim() || genState.isGenerating}
            className="w-full py-3 rounded-xl bg-primary/10 border border-primary/20 text-[9px] font-black uppercase tracking-widest text-primary hover:bg-primary/20 transition-all font-body"
          >
            Initiate High-Cognition
          </button>
        </form>
      </div>

      {/* Google Search Grounding */}
      <div className="bg-muted/40 border border-primary/10 p-6 rounded-[2rem]">
        <div className="flex items-center gap-2 mb-4">
          <div className="w-2 h-2 rounded-full bg-sky-400"></div>
          <h3 className="text-[10px] font-black text-sky-400 uppercase tracking-[0.3em] font-display">Global Knowledge Sync</h3>
        </div>
        <form onSubmit={handleResearchSubmit} className="space-y-3">
          <input 
            type="text" 
            placeholder="Search trends, products..." 
            value={researchQuery}
            onChange={(e) => setResearchQuery(e.target.value)}
            className="w-full bg-black border border-primary/20 rounded-xl px-4 py-3 text-[10px] font-bold text-foreground outline-none focus:border-primary font-body"
          />
          <button 
            type="submit" 
            disabled={!researchQuery.trim() || genState.isGenerating}
            className="w-full py-3 rounded-xl bg-sky-400/10 border border-sky-400/20 text-[9px] font-black uppercase tracking-widest text-sky-400 hover:bg-sky-400/20 transition-all font-body"
          >
            Probe Design Data
          </button>
        </form>
        {researchResult && (
          <div className="mt-4 p-4 bg-black/40 rounded-xl border border-sky-400/10 max-h-40 overflow-y-auto">
             <p className="text-[10px] text-sky-200/70 leading-relaxed font-body">{researchResult}</p>
             <button onClick={() => setResearchResult(null)} className="mt-2 text-[8px] font-black text-sky-400 uppercase tracking-widest font-body">Clear Probe</button>
          </div>
        )}
      </div>
    </div>
  );
  const renderEnvironmentalControls = () => (
    <div className="bg-muted/40 border border-primary/10 p-6 rounded-[2rem] mt-6">
      <h3 className="text-[10px] font-black text-primary/50 uppercase tracking-[0.3em] mb-4 text-center font-display">Environmental Controls</h3>
      
      <div className="space-y-6">
        <div className="space-y-2">
          <div className="flex justify-between items-center">
            <label className="text-[8px] font-black text-muted-foreground uppercase tracking-widest font-body">Light Intensity</label>
            <span className="text-[10px] font-mono text-primary">{lightIntensity}%</span>
          </div>
          <input 
            type="range" 
            min="0" 
            max="100" 
            value={lightIntensity} 
            onChange={(e) => setLightIntensity(parseInt(e.target.value))} 
            className="w-full h-1 bg-primary/20 rounded-lg appearance-none cursor-pointer accent-primary"
          />
        </div>

        <div className="space-y-2">
          <label className="text-[8px] font-black text-muted-foreground uppercase tracking-widest font-body">Atmosphere Tone</label>
          <div className="flex items-center gap-3">
             <div className="w-10 h-10 rounded-lg border border-white/20 relative cursor-pointer" style={{ backgroundColor: lightColor }}>
                <input type="color" value={lightColor} onChange={(e) => setLightColor(e.target.value)} className="absolute inset-0 opacity-0 cursor-pointer w-full h-full" />
             </div>
             <span className="text-[10px] font-mono font-bold text-secondary-foreground uppercase">{lightColor}</span>
          </div>
        </div>

        <div className="space-y-2">
          <label className="text-[8px] font-black text-muted-foreground uppercase tracking-widest font-body">Lumina Direction</label>
          <div className="grid grid-cols-2 gap-2">
            {directions.map(dir => (
              <button 
                key={dir} 
                type="button"
                onClick={() => setLightDirection(dir)}
                className={`py-2 px-1 rounded-lg text-[8px] font-black uppercase border transition-all font-body ${lightDirection === dir ? 'bg-primary text-primary-foreground border-primary/50' : 'bg-black/40 border-primary/10 text-primary/50 hover:border-primary/40'}`}
              >
                {dir}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );

  if (!project) {
    return (
      <div className="space-y-8 animate-in fade-in duration-700">
        <div className="flex justify-center">
          <div className="bg-muted/60 p-1.5 rounded-2xl border border-primary/20 flex gap-1">
            <button 
              onClick={() => setMode('upload')}
              className={`px-8 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all font-body ${mode === 'upload' ? 'bg-primary text-primary-foreground shadow-[0_0_20px_rgba(229,163,26,0.3)]' : 'text-primary/50 hover:text-primary'}`}
            >
              Matrix Upload
            </button>
            <button 
              onClick={() => setMode('imagine')}
              className={`px-8 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all font-body ${mode === 'imagine' ? 'bg-primary text-primary-foreground shadow-[0_0_20px_rgba(229,163,26,0.3)]' : 'text-primary/50 hover:text-primary'}`}
            >
              Neural Void
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-9">
            <div className="relative overflow-hidden group rounded-[3rem] border border-primary/20 bg-muted/40 p-12 text-center flex flex-col items-center justify-center min-h-[550px] transition-all duration-700 hover:border-primary/50 glow-amber">
              <div className="absolute inset-0 bg-primary/5 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none"></div>
              
              <div className="relative w-24 h-24 mb-8">
                  <div className="absolute inset-0 bg-primary/20 rounded-2xl animate-pulse"></div>
                  <div className="absolute inset-1.5 bg-background rounded-xl flex items-center justify-center border border-primary/30">
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.642.316a6 6 0 01-3.86.517l-2.388-.477a2 2 0 00-1.022.547l-1.168 1.168a2 2 0 001.414 3.414h15.414a2 2 0 001.414-3.414l-1.168-1.168z" />
                      </svg>
                  </div>
              </div>

              <h2 className="text-3xl font-black uppercase tracking-tighter mb-4 text-foreground font-display">
                {mode === 'upload' ? 'Initialize Workspace' : 'Synthesize New Realm'}
              </h2>
              
              <div className="w-full max-w-xl space-y-8 relative z-10">
                {mode === 'imagine' && (
                  <div className="space-y-6 bg-black/40 p-6 rounded-3xl border border-primary/10">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                      <div className="text-left space-y-4">
                        <div className="flex justify-between items-center">
                          <label className="text-[9px] font-black text-primary/50 uppercase tracking-[0.2em] font-body">Aspect Ratio</label>
                          <div className="flex bg-muted rounded-lg p-0.5 border border-primary/10">
                            <button onClick={() => setQuality('standard')} className={`px-2 py-1 rounded-md text-[7px] font-black uppercase transition-all ${quality === 'standard' ? 'bg-primary text-primary-foreground' : 'text-primary/50'}`}>Standard</button>
                            <button onClick={() => setQuality('studio')} className={`px-2 py-1 rounded-md text-[7px] font-black uppercase transition-all ${quality === 'studio' ? 'bg-primary text-primary-foreground shadow-[0_0_10px_rgba(229,163,26,0.3)]' : 'text-primary/50'}`}>Studio</button>
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {ratios.map(r => (
                            <button key={r} onClick={() => setImgRatio(r)} className={`px-2 py-1 rounded-lg text-[9px] font-black border transition-all font-body ${imgRatio === r ? 'bg-primary text-primary-foreground border-primary/40' : 'border-primary/20 text-primary/50 hover:border-primary/40'}`}>{r}</button>
                          ))}
                        </div>
                      </div>
                      <div className="text-left space-y-4">
                        <label className="text-[9px] font-black text-primary/50 uppercase tracking-[0.2em] font-body">Resolution</label>
                        <div className="flex gap-1.5">
                          {sizes.map(s => (
                            <button key={s} onClick={() => setImgSize(s)} className={`flex-1 py-1 rounded-lg text-[9px] font-black border transition-all font-body ${imgSize === s ? 'bg-primary text-primary-foreground border-primary/40' : 'border-primary/20 text-primary/50 hover:border-primary/40'}`}>{s}</button>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                <div className="space-y-4">
                  <div className="flex flex-col md:flex-row gap-4">
                    <select 
                        value={roomType}
                        onChange={(e) => setRoomType(e.target.value as RoomType)}
                        className="bg-black border border-primary/20 rounded-xl px-5 py-4 text-xs font-black text-primary uppercase tracking-widest outline-none appearance-none cursor-pointer font-body"
                      >
                        {Object.values(RoomType).map(type => (
                          <option key={type} value={type}>{type}</option>
                        ))}
                      </select>
                      <input 
                        type="text" 
                        placeholder={mode === 'upload' ? "e.g. 'modern minimal kitchen'" : "Describe your dream space..."}
                        value={prompt}
                        onChange={(e) => setPrompt(e.target.value)}
                        className="flex-1 bg-black border border-primary/20 rounded-xl px-5 py-4 text-xs font-bold text-foreground outline-none focus:border-primary font-body"
                      />
                  </div>

                  {genState.error && (
                    <div className="p-4 bg-destructive/10 border border-destructive/20 rounded-xl mb-4">
                      <p className="text-[10px] font-black text-destructive uppercase tracking-widest font-body">{genState.error}</p>
                    </div>
                  )}

                  {mode === 'upload' ? (
                    <label className="block w-full bg-primary text-primary-foreground py-5 rounded-2xl font-black uppercase tracking-widest cursor-pointer hover:bg-primary/90 transition-all shadow-[0_0_30px_rgba(229,163,26,0.3)] font-body">
                      <span>Execute Upload Protocol</span>
                      <input type="file" className="hidden" accept="image/*" onChange={onUpload} />
                    </label>
                  ) : (
                    <button 
                      onClick={() => onGenerate(prompt, roomType, undefined, { size: imgSize, ratio: imgRatio }, {
                        intensity: lightIntensity,
                        color: lightColor,
                        direction: lightDirection
                      })}
                      disabled={!prompt.trim() || genState.isGenerating}
                      className="w-full bg-primary text-primary-foreground py-5 rounded-2xl font-black uppercase tracking-widest disabled:bg-muted shadow-[0_0_30px_rgba(229,163,26,0.3)] transition-all font-body"
                    >
                      {genState.isGenerating ? 'Materializing...' : 'Engage Materializer'}
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
          
          <div className="lg:col-span-3 space-y-6">
             {renderStylePresets()}
             {renderIntelligenceTools()}
             {renderEnvironmentalControls()}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-10 animate-in fade-in duration-700">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button onClick={onReset} className="text-primary/60 hover:text-primary flex items-center gap-3 text-xs font-black uppercase tracking-widest transition-all font-body">
            <div className="w-10 h-10 rounded-full border border-primary/20 flex items-center justify-center hover:bg-primary/10">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
            </div>
            Reset
          </button>
          <div className="h-6 w-[1px] bg-primary/20 mx-2"></div>
          <div className="flex items-center gap-3">
            <button onClick={onUndo} disabled={!canUndo || genState.isGenerating} className={`w-10 h-10 rounded-full border flex items-center justify-center transition-all ${canUndo && !genState.isGenerating ? 'border-primary/40 text-primary hover:bg-primary/10' : 'border-muted text-muted-foreground opacity-40'}`}>
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6" /></svg>
            </button>
            <button onClick={onRedo} disabled={!canRedo || genState.isGenerating} className={`w-10 h-10 rounded-full border flex items-center justify-center transition-all ${canRedo && !genState.isGenerating ? 'border-primary/40 text-primary hover:bg-primary/10' : 'border-muted text-muted-foreground opacity-40'}`}>
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M21 10h-10a8 8 0 00-8 8v2m18-10l-6 6m6-6l-6-6" /></svg>
            </button>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <button 
            onClick={() => onAnalyze()} 
            disabled={genState.isGenerating}
            className="px-6 py-2.5 rounded-full bg-surface-overlay border border-primary/30 text-[10px] font-black uppercase tracking-widest text-primary hover:bg-primary/10 transition-all shadow-[0_0_15px_rgba(229,163,26,0.1)] font-body"
          >
            Spatial Analysis
          </button>
           <button 
            onClick={() => setInsightsVisible(!isInsightsVisible)} 
            disabled={genState.isGenerating}
            className="px-6 py-2.5 rounded-full bg-surface-overlay border border-primary/30 text-[10px] font-black uppercase tracking-widest text-primary hover:bg-primary/10 transition-all shadow-[0_0_15px_rgba(229,163,26,0.1)] font-body"
          >
            {isInsightsVisible ? 'Hide' : 'Show'} Insights
          </button>
        </div>
      </div>

      <div 
        ref={imageContainerRef}
        onClick={handleImageClick}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        style={{ aspectRatio: imageAspectRatio, maxHeight: '85vh' }}
        className={`relative w-full mx-auto group rounded-[2.5rem] overflow-hidden bg-black border border-primary/20 shadow-[0_0_50px_rgba(0,0,0,0.5)] glow-amber transition-all ${isEyedropperActive ? 'cursor-crosshair' : ''} ${isPanning ? 'cursor-grabbing' : zoom > 1 ? 'cursor-grab' : ''}`}
      >
        <div
          className="w-full h-full transition-transform duration-200"
          style={{ transform: `scale(${zoom}) translate(${pan.x}px, ${pan.y}px)` }}
        >
          <img 
            ref={imageRef}
            src={project.originalImage} 
            onLoad={onImageLoad}
            alt="Original Viewport" 
            crossOrigin="anonymous"
            className="w-full h-full object-contain absolute inset-0 bg-black/50"
          />
          {project.editedImage && (
            <div className="absolute inset-0">
              <img 
                src={project.editedImage} 
                alt="Edited Viewport"
                className="w-full h-full object-contain absolute inset-0"
                style={{ clipPath: `inset(0 ${100 - sliderPosition}% 0 0)`}}
              />
            </div>
          )}
          
          {/* Interactive Spatial Hotspots */}
          {!genState.isGenerating && !isEyedropperActive && project.detectedObjects?.map((obj, idx) => {
            const [ymin, xmin, ymax, xmax] = obj.box_2d;
            return (
              <div
                key={`${obj.name}-${idx}`}
                className="absolute cursor-pointer border-2 transition-all duration-300 z-30 group/hotspot"
                style={{
                  top: `${ymin / 10}%`,
                  left: `${xmin / 10}%`,
                  width: `${(xmax - xmin) / 10}%`,
                  height: `${(ymax - ymin) / 10}%`,
                  borderColor: hoveredObject === obj.name ? 'rgba(0, 255, 255, 0.8)' : 'rgba(0, 255, 255, 0.15)',
                  backgroundColor: hoveredObject === obj.name ? 'rgba(0, 255, 255, 0.05)' : 'transparent',
                }}
                onMouseEnter={() => setHoveredObject(obj.name)}
                onMouseLeave={() => setHoveredObject(null)}
                onClick={(e) => { e.stopPropagation(); handleObjectClick(obj.name); }}
              >
                <div 
                  className={`absolute -top-7 left-0 bg-primary text-primary-foreground text-[8px] font-black uppercase px-2 py-1 rounded-sm whitespace-nowrap transition-opacity font-body ${hoveredObject === obj.name ? 'opacity-100' : 'opacity-0'}`}
                >
                  {obj.name}
                </div>
              </div>
            );
          })}
        </div>
        
        {project.editedImage && !genState.isGenerating && (
          <div ref={sliderRef} className="absolute inset-y-0 h-full w-1 bg-primary/50 cursor-ew-resize z-40" style={{ left: `${sliderPosition}%`}}>
            <div onMouseDown={() => setIsSliding(true)} className="absolute inset-y-0 my-auto -left-1.5 h-12 w-4 bg-primary rounded-md border-2 border-background shadow-lg"></div>
          </div>
        )}
        
        {genState.isGenerating && (
          <div className="absolute inset-0 bg-background/80 backdrop-blur-xl flex flex-col items-center justify-center p-12 text-center animate-in fade-in z-50">
            <div className="w-20 h-20 border-2 border-primary/20 border-t-primary rounded-full animate-spin mb-8"></div>
            <h3 className="text-2xl font-black text-foreground uppercase tracking-tighter font-display">{genState.progressMessage}</h3>
          </div>
        )}

        {isInsightsVisible && (project.analysis || project.selectionReason) && !genState.isGenerating && (
          <div className="absolute top-8 right-8 w-72 max-h-[70%] bg-surface-overlay/90 backdrop-blur-md border border-primary/30 p-6 rounded-2xl shadow-2xl animate-in slide-in-from-right-4 z-40">
             <button onClick={() => setInsightsVisible(false)} className="absolute top-3 right-3 w-6 h-6 rounded-full bg-primary/10 text-primary hover:bg-primary/20 text-xs">✕</button>
             <div className="overflow-y-auto max-h-full">
               {project.selectionReason && (
                 <div className="mb-6 border-b border-primary/20 pb-4">
                   <div className="flex items-center gap-2 mb-2">
                      <div className="w-1.5 h-1.5 rounded-full bg-primary"></div>
                      <span className="text-[10px] font-black text-primary uppercase tracking-widest font-body">Neural Selection</span>
                   </div>
                   <p className="text-[11px] font-medium text-foreground/80 leading-relaxed italic font-body">"{project.selectionReason}"</p>
                 </div>
               )}
               {project.analysis && (
                 <>
                   <div className="flex items-center gap-2 mb-4 border-b border-primary/20 pb-2">
                      <div className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse"></div>
                      <span className="text-[10px] font-black text-primary uppercase tracking-widest font-body">Architectural Insights</span>
                   </div>
                   <p className="text-[11px] font-medium text-secondary-foreground leading-relaxed whitespace-pre-wrap font-body">{project.analysis}</p>
                 </>
               )}
             </div>
          </div>
        )}

        <div className="absolute bottom-10 right-10 flex items-center gap-2 bg-surface-overlay/80 p-2 rounded-2xl border border-primary/20 shadow-2xl z-40">
          <button onClick={() => setZoom(z => Math.max(z - 0.2, 0.5))} className="w-10 h-10 rounded-lg text-primary hover:bg-primary/10 transition-colors">-</button>
          <button onClick={resetZoom} className="px-3 h-10 rounded-lg text-primary hover:bg-primary/10 transition-colors text-[10px] font-black uppercase font-body">FIT</button>
          <div className="w-16 text-center text-[10px] font-mono font-bold text-foreground uppercase">{Math.round(zoom*100)}%</div>
          <button onClick={() => setZoom(z => Math.min(z + 0.2, 3))} className="w-10 h-10 rounded-lg text-primary hover:bg-primary/10 transition-colors">+</button>
        </div>

        <div className="absolute bottom-10 left-10 flex items-center gap-4 bg-surface-overlay/80 p-3 rounded-2xl border border-primary/20 shadow-2xl z-40">
           <div className="flex flex-col">
              <span className="text-[8px] font-black text-primary/50 uppercase tracking-[0.2em] mb-1 font-body">Cromatic Sync</span>
              <div className="flex items-center gap-3">
                 <button 
                   onClick={(e) => { e.stopPropagation(); setIsEyedropperActive(!isEyedropperActive); }}
                   className={`w-10 h-10 rounded-lg border flex items-center justify-center transition-all ${isEyedropperActive ? 'bg-primary border-primary/40 text-primary-foreground' : 'bg-black/40 border-primary/20 text-primary hover:border-primary/40'}`}
                   title="Pick color from image"
                 >
                   <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                     <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-3" />
                   </svg>
                 </button>
                 <div className="w-10 h-10 rounded-lg border border-white/20 relative cursor-pointer" style={{ backgroundColor: selectedColor }}>
                    <input type="color" value={selectedColor} onChange={(e) => setSelectedColor(e.target.value)} className="absolute inset-0 opacity-0 cursor-pointer w-full h-full" />
                 </div>
                 <input 
                   type="text" 
                   value={selectedColor} 
                   onChange={(e) => setSelectedColor(e.target.value)}
                   className="bg-transparent border-b border-primary/20 text-[10px] font-mono font-bold text-foreground uppercase w-20 outline-none focus:border-primary font-body"
                   placeholder="#HEX"
                 />
              </div>
           </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-9">
          <form onSubmit={handleSubmit} className="bg-muted/60 border border-primary/10 p-10 rounded-[2.5rem] relative overflow-hidden glow-amber-hover transition-all duration-500">
            <div className="flex flex-col gap-8">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                <div className="space-y-3">
                  <label className="text-[10px] font-black text-primary/50 uppercase tracking-[0.3em] font-body">Sector</label>
                  <select value={roomType} onChange={(e) => setRoomType(e.target.value as RoomType)} className="w-full bg-black border border-primary/20 rounded-xl px-5 py-4 text-xs font-black text-primary uppercase tracking-widest outline-none appearance-none font-body">
                    {Object.values(RoomType).map(type => (<option key={type} value={type}>{type}</option>))}
                  </select>
                </div>
                <div className="md:col-span-2 space-y-3">
                  <label className="text-[10px] font-black text-primary/50 uppercase tracking-[0.3em] font-body">Synthesis Prompt</label>
                  <textarea 
                    value={prompt} 
                    onChange={(e) => setPrompt(e.target.value)} 
                    placeholder="Click on objects above or describe changes..." 
                    className="w-full bg-black border border-primary/20 rounded-xl px-5 py-4 text-sm font-medium text-secondary-foreground focus:border-primary outline-none min-h-[100px] resize-none font-body" 
                  />
                </div>
              </div>
              {genState.error && (
                <div className="p-4 bg-destructive/10 border border-destructive/20 rounded-xl mb-4 animate-in fade-in slide-in-from-top-2">
                  <p className="text-[10px] font-black text-destructive uppercase tracking-widest font-body">{genState.error}</p>
                </div>
              )}
              <button type="submit" disabled={genState.isGenerating || !prompt.trim()} className="w-full h-16 rounded-2xl bg-primary text-primary-foreground font-black uppercase tracking-[0.3em] hover:bg-primary/90 transition-all shadow-[0_0_20px_rgba(229,163,26,0.2)] font-body">
                {genState.isGenerating ? 'Synthesizing...' : 'Execute Transformation'}
              </button>
            </div>
          </form>
        </div>

        <div className="lg:col-span-3 space-y-6">
           {renderStylePresets()}
           {renderIntelligenceTools()}
           {renderEnvironmentalControls()}
        </div>
      </div>
    </div>
  );
};

export default Editor;
