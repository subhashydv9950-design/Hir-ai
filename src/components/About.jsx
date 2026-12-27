import { ArrowLeft, Clapperboard, Instagram, Mail } from 'lucide-react';

export default function About({ onBack }) {
  return <main className="about-page">
    <div className="about-content">
      <button className="about-back" onClick={onBack}><ArrowLeft size={18} /> Back to workspace</button>
      <div className="about-mark"><Clapperboard size={32} /></div>
      <p className="about-label">INDEPENDENT CREATIVE STUDIO</p>
      <h1>About HIR AI</h1>
      <p>HIR AI is an independent creative workspace for turning ideas into visual stories. Our video studio helps you plan scenes, write narration, preview and export animated explainers.</p>
      <section className="founder-card">
        <p className="about-label">DEVELOPER &amp; FOUNDER</p>
        <h2>Subhash Yadav</h2>
        <p>Building HIR AI as an independent platform for creative work.</p>
        <div className="about-links">
          <a href="https://www.instagram.com/iamsubhash177/" target="_blank" rel="noopener noreferrer"><Instagram size={19} /> @iamsubhash177</a>
          <a href="mailto:yahu9950@gmail.com"><Mail size={19} /> yahu9950@gmail.com</a>
        </div>
      </section>
    </div>
  </main>;
}
