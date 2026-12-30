import React, { useState, useCallback, useEffect } from 'react';
import { User } from 'firebase/auth';
import { 
  RoomType, 
  DesignProject, 
  GenerationState, 
  ImageSize, 
  AspectRatio, 
  LightingConfig 
} from './types';
import { 
  editInteriorImage, 
  generateInteriorFromText, 
  analyzeImage,
  performDeepAnalysis,
  researchDesignContext
} from './services/geminiService';
import { 
  subscribeToAuth, 
  saveProject, 
  subscribeToProjects 
} from './services/firebaseService';
import Editor from './components/Editor';
import History from './components/History';
import Header from './components/Header';
import AnimatedBackground from './components/AnimatedBackground';

const App: React.FC = () => {
  const [user, setUser] = useState<User | null>(null);
  const [projects, setProjects] = useState<DesignProject[]>([]);
  const [historyStack, setHistoryStack] = useState<DesignProject[]>([]);
  const [historyIndex, setHistoryIndex] = useState<number>(-1);
  const [genState, setGenState] = useState<GenerationState>({
    isGenerating: false,
    error: null,
    progressMessage: ''
  });

  // Auth Subscription
  useEffect(() => {
    return subscribeToAuth((user) => {
      setUser(user);
    });
  }, []);

  // Projects Subscription
  useEffect(() => {
    if (user) {
      return subscribeToProjects(user.uid, (data) => {
        const sorted = data.sort((a, b) => b.timestamp - a.timestamp);
        setProjects(sorted as DesignProject[]);
      });
    } else {
      setProjects([]);
    }
  }, [user]);

  const currentProject = historyIndex >= 0 ? historyStack[historyIndex] : null;

  const pushToHistory = async (project: DesignProject) => {
    const newStack = historyStack.slice(0, historyIndex + 1).concat(project);
    setHistoryStack(newStack);
    setHistoryIndex(newStack.length - 1);
    
    if (user) {
      await saveProject(user.uid, project);
    } else {
      setProjects(prev => [project, ...prev]);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const base64 = event.target?.result as string;
      const newProject: DesignProject = {
        id: Math.random().toString(36).substr(2, 9),
        originalImage: base64,
        prompt: 'System Initialization',
        timestamp: Date.now(),
        roomType: RoomType.LIVING_ROOM
      };
      setHistoryStack([newProject]);
      setHistoryIndex(0);
    };
    reader.readAsDataURL(file);
  };

  const handleGenerate = async (
    prompt: string, 
    roomType: RoomType, 
    color?: string,
    genConfig?: { size: ImageSize; ratio: AspectRatio },
    lighting?: LightingConfig
  ) => {
    // Always check for API key selection
    const hasKey = await window.aistudio.hasSelectedApiKey();
    if (!hasKey) {
      await window.aistudio.openSelectKey();
      // Proceeding after triggering dialog as per race condition rules
    }

    setGenState({ isGenerating: true, error: null, progressMessage: 'Synthesizing Architecture...' });
    
    try {
      let updatedProject: DesignProject;

      if (!currentProject) {
        // Mode: Imagine (Starting from text prompt only)
        setGenState(prev => ({ ...prev, progressMessage: 'Materializing Vision from Void...' }));
        const generatedBase64 = await generateInteriorFromText(
          prompt, 
          roomType, 
          genConfig || { size: '1K', ratio: '16:9' }
        );
        
        updatedProject = {
          id: Math.random().toString(36).substr(2, 9),
          originalImage: generatedBase64,
          editedImage: generatedBase64,
          prompt,
          roomType,
          timestamp: Date.now(),
        };
        
        // Auto-analyze the generated image to provide immediate interactivity
        setGenState(prev => ({ ...prev, progressMessage: 'Mapping Spatial Hotspots...' }));
        const analysisResult = await analyzeImage(generatedBase64);
        updatedProject.analysis = analysisResult.text;
        updatedProject.detectedObjects = analysisResult.objects;

      } else {
        // Mode: Refine (Editing existing image)
        const baseImage = currentProject.editedImage || currentProject.originalImage;
        const finalImageBase64 = await editInteriorImage(baseImage, prompt, roomType, color, lighting);

        // Auto re-analyze the new image to keep hotspots and insights up-to-date
        setGenState(prev => ({ ...prev, progressMessage: 'Recalibrating Spatial Matrix...' }));
        const newAnalysis = await analyzeImage(finalImageBase64);

        updatedProject = {
          ...currentProject,
          id: Math.random().toString(36).substr(2, 9),
          editedImage: finalImageBase64,
          prompt,
          roomType,
          timestamp: Date.now(),
          lighting,
          analysis: newAnalysis.text,
          detectedObjects: newAnalysis.objects
        };
      }

      pushToHistory(updatedProject);
      setGenState({ isGenerating: false, error: null, progressMessage: '' });
    } catch (err: any) {
      setGenState({ 
        isGenerating: false, 
        error: err.message || "Synthesis failure.",
        progressMessage: ''
      });
      
      // If the error suggests missing project/entity (often related to billing/keys), re-prompt for key
      if (err.message?.includes("Requested entity was not found")) {
         await window.aistudio.openSelectKey();
      }
    }
  };

  const handleAnalyze = async (deepAnalysisQuery?: string) => {
    if (!currentProject) return;
    setGenState({ 
      isGenerating: true, 
      error: null, 
      progressMessage: deepAnalysisQuery ? 'Synthesizing High-Thinking Response...' : 'Mapping Spatial Neural Network...' 
    });
    
    try {
      const baseImage = currentProject.editedImage || currentProject.originalImage;
      let updated: DesignProject;

      if (deepAnalysisQuery) {
        const result = await performDeepAnalysis(baseImage, deepAnalysisQuery);
        updated = { 
          ...currentProject, 
          analysis: result
        };
      } else {
        const result = await analyzeImage(baseImage);
        updated = { 
          ...currentProject, 
          analysis: result.text,
          detectedObjects: result.objects 
        };
      }
      
      const newStack = [...historyStack];
      newStack[historyIndex] = updated;
      setHistoryStack(newStack);
      
      if (user) {
        await saveProject(user.uid, updated);
      }

      setGenState({ isGenerating: false, error: null, progressMessage: '' });
    } catch (err: any) {
      setGenState({ isGenerating: false, error: err.message, progressMessage: '' });
    }
  };

  const handleResearch = async (query: string) => {
    setGenState({ isGenerating: true, error: null, progressMessage: 'Accessing Global Design Knowledge...' });
    try {
      const result = await researchDesignContext(query);
      setGenState({ 
        isGenerating: false, 
        error: null, 
        progressMessage: '' 
      });
      return result;
    } catch (err: any) {
      setGenState({ isGenerating: false, error: err.message, progressMessage: '' });
      throw err;
    }
  };

  const handleUndo = useCallback(() => {
    if (historyIndex > 0) setHistoryIndex(prev => prev - 1);
  }, [historyIndex]);

  const handleRedo = useCallback(() => {
    if (historyIndex < historyStack.length - 1) setHistoryIndex(prev => prev + 1);
  }, [historyIndex, historyStack.length]);

  return (
    <div className="min-h-screen flex flex-col relative text-foreground selection:bg-primary/30">
      <AnimatedBackground />
      <Header user={user} />
      
      <main className="flex-1 max-w-[1800px] mx-auto w-full px-6 py-12 flex flex-col lg:flex-row gap-10">
        <div className="flex-1">
          <Editor 
            project={currentProject} 
            genState={genState}
            onGenerate={handleGenerate}
            onUpload={handleFileUpload}
            onAnalyze={handleAnalyze}
            onResearch={handleResearch}
            onReset={() => { setHistoryStack([]); setHistoryIndex(-1); }}
            onUndo={handleUndo}
            onRedo={handleRedo}
            canUndo={historyIndex > 0}
            canRedo={historyIndex < historyStack.length - 1}
          />
        </div>

        <aside className="lg:w-72 shrink-0">
          <History 
            projects={projects} 
            onSelect={project => { setHistoryStack([project]); setHistoryIndex(0); }} 
          />
        </aside>
      </main>

      <footer className="py-8 border-t border-primary/10 text-center">
        <div className="flex flex-col items-center gap-2">
          <div className="flex items-center gap-4 text-[10px] font-black tracking-[0.3em] text-primary/50 uppercase mb-2 font-body">
            <span>Spatial Analysis active</span>
            <div className="w-1 h-1 rounded-full bg-primary animate-pulse"></div>
            <span>Nano Synthesizer</span>
            <div className="w-1 h-1 rounded-full bg-primary animate-pulse"></div>
            <span>Lumina Architect</span>
          </div>
          <p className="text-xs text-muted-foreground uppercase tracking-widest font-bold font-body">
            &copy; LUMINA ARCHITECTURAL AI
          </p>
          <a href="https://ai.google.dev/gemini-api/docs/billing" target="_blank" rel="noopener noreferrer" className="text-[9px] text-primary/30 hover:text-primary transition-colors uppercase font-bold tracking-widest mt-2 font-body">
            Billing Documentation
          </a>
        </div>
      </footer>
    </div>
  );
};

export default App;