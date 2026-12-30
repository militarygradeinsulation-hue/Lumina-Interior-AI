
import React from 'react';
import { DesignProject } from '../types';

interface HistoryProps {
  projects: DesignProject[];
  onSelect: (project: DesignProject) => void;
}

const History: React.FC<HistoryProps> = ({ projects, onSelect }) => {
  return (
    <div className="bg-muted/60 rounded-[2.5rem] p-10 border border-primary/10 sticky top-28 glow-amber-hover transition-all duration-500">
      <div className="flex items-center justify-between mb-10">
        <h3 className="text-[10px] font-black text-foreground uppercase tracking-[0.4em] font-display">Node Archive</h3>
        <span className="bg-primary/10 text-primary text-[10px] font-black px-3 py-1.5 rounded-lg border border-primary/20 uppercase tracking-widest font-body">
          {projects.length} Rec
        </span>
      </div>

      {projects.length === 0 ? (
        <div className="text-center py-24 border border-dashed border-primary/10 rounded-3xl">
          <div className="w-16 h-16 bg-primary/5 rounded-full flex items-center justify-center mx-auto mb-6 border border-primary/20">
             <div className="w-2 h-2 bg-primary/20 rounded-full animate-ping"></div>
          </div>
          <p className="text-muted-foreground text-[10px] font-black uppercase tracking-[0.2em] px-4 font-body">Archive Buffer Empty</p>
        </div>
      ) : (
        <div className="space-y-6 max-h-[calc(100vh-350px)] overflow-y-auto pr-2 custom-scrollbar">
          {projects.map((project) => (
            <button
              key={project.id}
              onClick={() => onSelect(project)}
              className="w-full text-left group bg-black/40 hover:bg-primary/5 p-4 rounded-2xl transition-all border border-primary/5 hover:border-primary/30 flex items-start gap-5"
            >
              <div className="w-20 h-20 rounded-xl overflow-hidden shrink-0 border border-primary/20 group-hover:scale-105 group-hover:border-primary/50 transition-all duration-500">
                <img src={project.editedImage || project.originalImage} alt="Capture" className="w-full h-full object-cover grayscale group-hover:grayscale-0 transition-all" />
              </div>
              <div className="flex flex-col min-w-0 pt-1">
                <span className="text-[9px] font-black text-primary uppercase tracking-widest mb-2 font-body">{project.roomType}</span>
                <p className="text-[11px] font-bold text-secondary-foreground line-clamp-2 leading-relaxed mb-3 group-hover:text-foreground transition-colors font-body">
                  {project.prompt || "Raw capture initialized"}
                </p>
                <div className="flex items-center gap-2">
                    <div className="w-1 h-1 rounded-full bg-primary/40"></div>
                    <span className="text-[9px] text-muted-foreground font-black uppercase tracking-widest font-body">
                    {new Date(project.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                </div>
              </div>
            </button>
          ))}
        </div>
      )}

      {projects.length > 0 && (
        <div className="mt-10 pt-8 border-t border-primary/10">
          <button className="w-full text-center text-[10px] font-black text-muted-foreground hover:text-primary transition-colors uppercase tracking-[0.4em] font-body">
            Wipe Archive
          </button>
        </div>
      )}
    </div>
  );
};

export default History;
