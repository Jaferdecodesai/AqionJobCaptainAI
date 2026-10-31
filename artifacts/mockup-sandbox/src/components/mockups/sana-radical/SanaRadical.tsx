import { useState } from 'react';
import './SanaRadical.css';

export default function SanaRadical() {
  const [modal, setModal] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const open = (name: string) => { setSubmitted(false); setModal(name); };

  return (
    <main className="sana-radical">
      <header className="sr-nav">
        <a className="sr-brand" href="#" aria-label="Sana home">Sana<sup>®</sup></a>
        <nav className="sr-links" aria-label="Main navigation">
          <a href="#agents">Sana Agents</a>
          <a href="#learn">Sana Learn</a>
          <a href="#mission" onClick={(event) => { event.preventDefault(); open('Our mission'); }}>Our mission ↗</a>
        </nav>
        <button className="sr-button dark" onClick={() => open('Step inside')}>Get started <span>↗</span></button>
      </header>

      <div className="sr-topline"><span><i className="sr-dot" />Human ambition. Unbound.</span><span>Intelligence is a beginning, not an end.</span><span>Stockholm · Everywhere</span></div>

      <section className="sr-hero sr-reveal" aria-label="Superintelligence for work">
        <img className="sr-sculpture" src="/__mockup/images/sana-radical-sculpture.png" alt="An impossible looping liquid-chrome sculpture" />
        <h1 className="sr-title"><span>SUPER</span><span className="sr-second">INTELLIGENCE</span></h1>
        <div className="sr-hero-bottom">
          <div className="sr-work">for work.</div>
          <div className="sr-description">Less of what holds you back.<br />More of what moves you forward.
            <button className="sr-button" onClick={() => open('Meet your next chapter')}>Meet the new Sana <span>↗</span></button>
          </div>
        </div>
      </section>

      <div className="sr-products-header"><span>01 — Two ways to go beyond</span><span>Built for the beautifully ambitious ↙</span></div>
      <section className="sr-products" aria-label="Our products">
        <article className="sr-product agents" id="agents">
          <div className="sr-product-top"><div><span style={{fontSize:10,letterSpacing:1}}>THINK BIGGER. DO BIGGER.</span><h2>Sana Agents</h2></div><span className="sr-index">01</span></div>
          <div className="sr-agent-art" aria-hidden="true">✳</div>
          <div className="sr-product-bottom"><p>Your team's next unfair advantage.<br />AI agents that turn intent into action.</p><button className="sr-arrow" aria-label="Explore Sana Agents" onClick={() => open('Sana Agents')}>↗</button></div>
        </article>
        <article className="sr-product learn" id="learn">
          <div className="sr-product-top"><div><span style={{fontSize:10,letterSpacing:1}}>NEVER STOP BECOMING.</span><h2>Sana Learn</h2></div><span className="sr-index">02</span></div>
          <div className="sr-learn-art" aria-hidden="true"><span>Stay curious.</span><span>Go further.</span><span>Repeat.</span></div>
          <div className="sr-product-bottom"><p>A new way to know more.<br />Learning that moves at your speed.</p><button className="sr-arrow" aria-label="Explore Sana Learn" onClick={() => open('Sana Learn')}>↗</button></div>
        </article>
      </section>
      <footer className="sr-footer"><span>MADE OF CURIOSITY. BUILT FOR POSSIBILITY.</span><span>© SANA 2025</span><span>A LITTLE FURTHER, EVERY DAY. ↗</span></footer>

      {modal && <div className="sr-overlay" onClick={() => setModal(null)}>
        <section className="sr-modal" role="dialog" aria-modal="true" aria-labelledby="sr-dialog-title" onClick={event => event.stopPropagation()}>
          <button className="sr-close" aria-label="Close dialog" onClick={() => setModal(null)}>×</button>
          <span style={{fontSize:10,letterSpacing:2}}>THE NEXT CHAPTER IS YOURS.</span>
          <h2 id="sr-dialog-title">{submitted ? "You're on the list." : modal}</h2>
          {submitted ? <><p>Thanks for your curiosity. The Sana team will be in touch to help you find your next possibility.</p><button className="sr-button dark" onClick={() => setModal(null)}>Back to possibility <span>↗</span></button></> :
            modal === 'Our mission' ? <><p>We believe the most important work is still ahead of us. Our mission is to put knowledge within everyone's reach — so people can spend less time searching and more time moving the world forward.</p><button className="sr-button dark" onClick={() => open('Meet your next chapter')}>Be part of what comes next <span>↗</span></button></> :
            <form onSubmit={event => { event.preventDefault(); setSubmitted(true); }}>
              <p>{modal === 'Sana Agents' ? 'Search across your knowledge, create with your team, and put repetitive work on autopilot.' : modal === 'Sana Learn' ? 'Bring courses, knowledge, and curiosity together in one AI-native learning platform.' : 'Meet the tools that make room for your most ambitious work. Leave your email to request a personal introduction.'}</p>
              <label htmlFor="sr-email" style={{fontSize:11}}>YOUR WORK EMAIL</label>
              <input id="sr-email" type="email" placeholder="you@company.com" autoFocus required />
              <button type="submit" className="sr-button dark">Request an introduction <span>↗</span></button>
            </form>}
        </section>
      </div>}
    </main>
  );
}
