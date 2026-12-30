
import React from 'react';

const AnimatedBackground: React.FC = () => {
  return (
    <div className="animated-bg">
      <div className="grid-overlay" />
      
      {/* Floating lines */}
      <div className="glow-line" style={{ left: '10%', animationDuration: '15s', animationDelay: '0s' }} />
      <div className="glow-line" style={{ left: '30%', animationDuration: '18s', animationDelay: '-5s' }} />
      <div className="glow-line" style={{ left: '60%', animationDuration: '12s', animationDelay: '-2s' }} />
      <div className="glow-line" style={{ left: '85%', animationDuration: '20s', animationDelay: '-8s' }} />

      {/* Pulsing orbs */}
      <div className="glow-orb" style={{ width: '40vw', height: '40vw', top: '-10%', left: '-10%', animationDuration: '8s' }} />
      <div className="glow-orb" style={{ width: '30vw', height: '30vw', bottom: '10%', right: '0%', animationDuration: '12s', animationDelay: '-4s' }} />
      <div className="glow-orb" style={{ width: '25vw', height: '25vw', top: '40%', left: '40%', animationDuration: '10s', animationDelay: '-2s' }} />
    </div>
  );
};

export default AnimatedBackground;
