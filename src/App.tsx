import { useEffect, useState, type Dispatch, type SetStateAction } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, Check, CircleHelp, Dices, Grid2X2, Megaphone, Minus, Plus, Printer, RotateCcw, Sparkles, Volume2, VolumeX } from 'lucide-react';
import { drawNext, formatBingoNumber, generateTickets, getBingoLetter, getCompletedLineScore, isFullTicket, ranges, toggleMarked } from './utils/bingo';
import { FREE, type AnnouncerState, type PatternId, type Ticket } from './types/bingo';
import { arePatternNumbersDrawn, getPatternProgress, isPatternComplete, PATTERNS } from './utils/patterns';

type Page = 'home' | 'announcer' | 'player';
const emptyGame: AnnouncerState = { started: false, draws: [], sound: true, voice: false, patternId: 'horizontal', prizeName: '' };
const read = <T,>(key: string, fallback: T): T => { try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) as T : fallback; } catch { return fallback; } };
function App() {
  const [page, setPage] = useState<Page>('home');
  const [game, setGame] = useState(() => {
    const saved = read('bingo75-announcer', emptyGame);
    const draws = Array.isArray(saved.draws) ? saved.draws.filter((number) => Number.isInteger(number) && number >= 1 && number <= 75) : [];
    return { ...emptyGame, ...saved, draws, started: Boolean(saved.started || draws.length > 0) };
  });
  const [tickets, setTickets] = useState<Ticket[]>(() => read('bingo75-player', []));
  const [count, setCount] = useState(3);
  const [help, setHelp] = useState(false);
  useEffect(() => localStorage.setItem('bingo75-announcer', JSON.stringify(game)), [game]);
  useEffect(() => localStorage.setItem('bingo75-player', JSON.stringify(tickets)), [tickets]);
  const draw = () => {
    const next = drawNext(game.draws);
    if (next === null) return;
    setGame((g) => ({ ...g, started: true, draws: [...g.draws, next] }));
    if (game.voice && 'speechSynthesis' in window) { const utterance = new SpeechSynthesisUtterance(`${getBingoLetter(next)}, ${next}`); utterance.lang = 'pt-BR'; window.speechSynthesis.speak(utterance); }
    if (game.sound) { const context = new AudioContext(); const oscillator = context.createOscillator(); const gain = context.createGain(); oscillator.frequency.value = 420 + next * 3; gain.gain.setValueAtTime(0.08, context.currentTime); gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + 0.2); oscillator.connect(gain); gain.connect(context.destination); oscillator.start(); oscillator.stop(context.currentTime + 0.2); oscillator.onended = () => void context.close(); }
  };
  const makeTickets = () => setTickets(generateTickets(count));
  const goHome = () => setPage('home');
  const currentNumber = game.draws.at(-1);
  const currentLabel = currentNumber === undefined ? null : formatBingoNumber(currentNumber);
  return <main className="app-shell">
    <div className="glow glow-one"/><div className="glow glow-two"/>
    <header className="topbar"><button className="brand" onClick={goHome} aria-label="Voltar ao início"><span className="brand-mark"><Sparkles size={19}/></span><span>BINGO <b>75</b></span></button><div className="top-right"><span className="live-dot"/> <span>FESTA NA CARTELA</span><button className="icon-button" onClick={() => setHelp(!help)} aria-label="Sobre o Bingo 75"><CircleHelp size={18}/></button></div></header>
    {help && <aside className="help-pop">Bingo 75 com cartelas 5×5 e espaço livre central. O Locutor e o Jogador funcionam de forma independente neste dispositivo.</aside>}
    <AnimatePresence mode="wait">
      {page === 'home' && <motion.section key="home" className="home-page" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
        <div className="hero"><div className="eyebrow"><span/> A SUA NOITE. O SEU BINGO.</div><h1>Que comece<br/>a <em>festa!</em></h1><p>Um bingo clássico de 75 números, com toda a energia que a sua noite merece.</p><div className="floating-balls"><span className="float-ball pink">7</span><span className="float-ball yellow">42</span><span className="float-ball cyan">68</span></div></div>
        <div className="mode-grid">
          <button className="mode-card announcer-card" onClick={() => setPage('announcer')}><div className="mode-icon"><Megaphone size={23}/></div><div className="mode-head"><span>01 / CONDUZA A PARTIDA</span><span className="arrow">↗</span></div><h2>Locutor</h2><p>Controle os sorteios, acompanhe os números e conduza a partida.</p><div className="card-cta">ABRIR CENTRAL <span>→</span></div></button>
          <button className="mode-card player-card" onClick={() => setPage('player')}><div className="mode-icon"><Grid2X2 size={23}/></div><div className="mode-head"><span>02 / ENTRE NO JOGO</span><span className="arrow">↗</span></div><h2>Jogador</h2><p>Gere suas cartelas, marque seus acertos e acompanhe suas conquistas.</p><div className="card-cta">MINHAS CARTELAS <span>→</span></div></button>
        </div><div className="home-foot"><span>75 NÚMEROS · 1 GRANDE FESTA</span><span>FEITO PARA JOGAR JUNTO, AO VIVO</span></div>
      </motion.section>}
      {page === 'announcer' && <motion.section key="announcer" className="page-content" initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -12 }}><PageHead title="Central do locutor" subtitle="A partida está nas suas mãos. Boa sorte a todos!" onBack={goHome}/>
        <RoundPatternConfig game={game} setGame={setGame}/><div className="announcer-layout"><section className="current-panel"><div className="section-label">NÚMERO SORTEADO</div><AnimatePresence mode="wait"><motion.div key={currentNumber ?? 'empty'} className={`big-ball ${currentNumber ? 'has-number' : ''}`} initial={{ scale: .75, rotate: -12 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 230, damping: 16 }}><span className="current-ball-content">{currentNumber ? <><span className="current-letter">{getBingoLetter(currentNumber)}</span><span className="current-value">{String(currentNumber).padStart(2, '0')}</span></> : '—'}</span></motion.div></AnimatePresence><p className="draw-sub">{currentLabel ? `Letra e número: ${currentLabel}` : 'Pronto para o primeiro número?'}</p><div className="stats-row"><div><b>{game.draws.length}</b><span>SORTEADOS</span></div><div><b>{75 - game.draws.length}</b><span>RESTANTES</span></div></div><button className="draw-button" disabled={game.draws.length >= 75} onClick={draw}><Dices size={21}/>{game.draws.length >= 75 ? 'PARTIDA CONCLUÍDA' : game.started ? 'SORTEAR PRÓXIMO NÚMERO' : 'INICIAR PARTIDA'}<span>↗</span></button><div className="control-row"><button onClick={() => setGame((g) => ({ ...g, draws: g.draws.slice(0, -1) }))} disabled={!game.draws.length}><RotateCcw size={15}/> DESFAZER</button><button onClick={() => { if (confirm('Reiniciar a partida e apagar o histórico?')) setGame((g) => ({ ...g, draws: [], started: false })); }}><RotateCcw size={15}/> REINICIAR</button></div><div className="toggle-row"><button onClick={() => setGame((g) => ({ ...g, sound: !g.sound }))}>{game.sound ? <Volume2 size={16}/> : <VolumeX size={16}/>} EFEITOS <i className={game.sound ? 'on' : ''}/></button><button onClick={() => setGame((g) => ({ ...g, voice: !g.voice }))}>LEITURA EM VOZ ALTA <i className={game.voice ? 'on' : ''}/></button></div></section>
          <section className="numbers-panel"><div className="panel-heading"><div><h3>Painel B I N G O</h3><p>Colunas por faixa e histórico visual da partida</p></div><span className="counter-pill">{game.draws.length} / 75</span></div><div className="number-grid">{ranges.map(([min, max], column) => { const letter = ['B', 'I', 'N', 'G', 'O'][column]; return <div className={`number-column column-${letter.toLowerCase()}`} key={letter}><h4>{letter}</h4>{Array.from({ length: max - min + 1 }, (_, i) => min + i).map((number) => <span key={number} className={`${game.draws.includes(number) ? 'called' : ''} ${currentNumber === number ? 'last-called' : ''}`}>{String(number).padStart(2, '0')}</span>)}</div>; })}</div><div className="history"><span>HISTÓRICO COMPLETO · ORDEM DO SORTEIO</span><div>{game.draws.map((number, index) => <b key={`${number}-${index}`} className={index === game.draws.length - 1 ? 'latest' : ''}>{formatBingoNumber(number)}</b>)}{!game.draws.length && <small>Seu histórico aparecerá aqui.</small>}</div></div></section></div>
      </motion.section>}
      {page === 'player' && <motion.section key="player" className="page-content" initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -12 }}><PageHead title="Suas cartelas" subtitle="Cada número marcado pode ser o começo de uma grande comemoração." onBack={goHome}/>
        <PlayerPatternSummary game={game}/><div className="player-toolbar"><div className="ticket-count"><span>QUANTIDADE</span><div><button onClick={() => setCount(Math.max(1, count - 1))} aria-label="Diminuir"><Minus size={15}/></button><b>{count}</b><button onClick={() => setCount(Math.min(12, count + 1))} aria-label="Aumentar"><Plus size={15}/></button></div><small>ESCOLHA DE 1 A 12 CARTELAS</small></div><button className="generate-button" onClick={makeTickets}><Sparkles size={18}/>{tickets.length ? 'GERAR NOVAS CARTELAS' : 'GERAR CARTELAS'}</button><button className="print-button" onClick={() => window.print()} disabled={!tickets.length}><Printer size={17}/> IMPRIMIR</button></div>
        {!tickets.length ? <div className="empty-state"><div className="empty-symbol"><Grid2X2 size={30}/></div><h3>Sua sorte começa aqui</h3><p>Escolha quantas cartelas quer jogar e prepare-se para marcar.</p></div> : <><div className="tickets-heading"><span>{tickets.length} {tickets.length === 1 ? 'CARTELA' : 'CARTELAS'} NA MESA</span><span>TOQUE NOS NÚMEROS PARA MARCAR</span></div><div className="tickets-grid">{tickets.map((ticket, index) => { const lineScore = getCompletedLineScore(ticket); const lines = lineScore.horizontal; const verticals = lineScore.vertical; const full = isFullTicket(ticket); const markedCount = ticket.marked.length; const patternProgress = getPatternProgress(game.patternId, ticket); return <article className={`ticket-card ${full ? 'winner' : ''}`} key={ticket.id}><div className="ticket-top"><div><small>CARTELA</small><h3>{String(index + 1).padStart(2, '0')}</h3></div><div className="win-badges">{lines > 0 && <span className="line-badge"><Check size={12}/> {lines === 1 ? '1 LINHA' : lines === 2 ? '2 LINHAS' : `${lines} LINHAS`}</span>}{full && <span className="full-badge"><Sparkles size={12}/> BINGO!</span>}</div></div><div className="bingo-letters">{'BINGO'.split('').map((letter) => <span className={`letter-${letter.toLowerCase()}`} key={letter}>{letter}</span>)}</div><div className="ticket-grid">{ticket.grid.flatMap((row, ri) => row.map((cell, ci) => { const isFree = cell === FREE; const marked = !isFree && ticket.marked.includes(cell); return <button key={`${ri}-${ci}`} className={`${isFree ? 'free' : ''} ${marked ? 'marked' : ''} ${patternProgress.positions.some(([r, c]) => r === ri && c === ci) ? 'pattern-target' : ''} ${patternProgress.positions.some(([r, c]) => r === ri && c === ci) && marked ? 'pattern-hit' : ''}`} disabled={isFree} aria-label={isFree ? 'Espaço livre, marcado automaticamente' : `${cell}${marked ? ', marcado' : ''}`} onClick={() => !isFree && setTickets((old) => old.map((t) => t.id === ticket.id ? { ...t, marked: toggleMarked(t.marked, cell) } : t))}>{isFree ? <span className="free-label">LIVRE</span> : <>{cell}{marked && <span className="mark-check">✓</span>}</>}</button>; }))}</div><div className="progress-track" aria-label={`${markedCount} de 24 números marcados`}><span style={{ width: `${markedCount / 24 * 100}%` }}/></div><LineScoreBadges score={lineScore}/><div className="ticket-foot"><span>{markedCount} / 24 MARCADOS</span><span>{full ? 'CARTELA CHEIA!' : lines || verticals ? 'CONTINUE ASSIM!' : 'BOA SORTE!'}</span></div><PatternWinControl ticket={ticket} progress={patternProgress} game={game} setTickets={setTickets}/></article>; })}</div></>}
      </motion.section>}
    </AnimatePresence><footer className="site-footer"><span>© BINGO 75 · UMA NOITE INESQUECÍVEL</span><span>FEITO PARA CELEBRAR <span className="heart">♥</span></span></footer>
  </main>;
}
function PageHead({ title, subtitle, onBack }: { title: string; subtitle: string; onBack: () => void }) { return <div className="page-head"><button className="back-button" onClick={onBack}><ArrowLeft size={16}/> INÍCIO</button><div><div className="eyebrow"><span/> BINGO 75 / AO VIVO</div><h1>{title}</h1><p>{subtitle}</p></div></div>; }
function PatternPreview({ patternId }: { patternId: PatternId }) {
  const positions = PATTERNS.find((pattern) => pattern.id === patternId)?.orientations[0] ?? [];
  return <div className="pattern-preview" aria-label={`Prévia: ${PATTERNS.find((pattern) => pattern.id === patternId)?.label}`}>
    {Array.from({ length: 25 }, (_, index) => {
      const r = Math.floor(index / 5); const c = index % 5;
      return <span key={index} className={`${positions.some(([rowIndex, columnIndex]) => rowIndex === r && columnIndex === c) ? 'needed' : ''} ${r === 2 && c === 2 ? 'preview-free' : ''}`}>{r === 2 && c === 2 ? 'L' : ''}</span>;
    })}
  </div>;
}
function RoundPatternConfig({ game, setGame }: { game: AnnouncerState; setGame: Dispatch<SetStateAction<AnnouncerState>> }) {
  const selected = PATTERNS.find((pattern) => pattern.id === game.patternId) ?? PATTERNS[0];
  return <section className={`round-config ${game.started ? 'locked' : ''}`}>
    <div className="round-config-fields">
      <label>PADRÃO DA RODADA<select value={selected.id} disabled={game.started} onChange={(event) => setGame((state) => ({ ...state, patternId: event.target.value as PatternId }))}>{PATTERNS.map((pattern) => <option value={pattern.id} key={pattern.id}>{pattern.label}</option>)}</select></label>
      <label>PRÊMIO / DESCRIÇÃO<input value={game.prizeName} disabled={game.started} maxLength={60} placeholder="Ex.: prêmio da rodada" onChange={(event) => setGame((state) => ({ ...state, prizeName: event.target.value }))}/></label>
    </div>
    <div className="round-config-preview"><PatternPreview patternId={selected.id}/><div><b>{selected.label}</b><span>{selected.description}</span>{game.started && <small>Padrão bloqueado após o primeiro sorteio.</small>}</div></div>
  </section>;
}
function PlayerPatternSummary({ game }: { game: AnnouncerState }) {
  const selected = PATTERNS.find((pattern) => pattern.id === game.patternId) ?? PATTERNS[0];
  return <section className="player-pattern-summary"><div><span className="eyebrow"><span/> PADRÃO DA RODADA</span><h2>{selected.label}</h2><p>{selected.description}</p>{game.prizeName && <small>PRÊMIO: {game.prizeName}</small>}</div><PatternPreview patternId={selected.id}/></section>;
}
function LineScoreBadges({ score }: { score: ReturnType<typeof getCompletedLineScore> }) {
  return <div className="line-score-badges" aria-label={`Horizontais ${score.horizontal} de 5, verticais ${score.vertical} de 5, total ${score.total} de 10`}>
    <span className={score.horizontal ? 'scored' : ''}><Check size={11}/> HORIZONTAIS: {score.horizontal}/5</span>
    <span className={score.vertical ? 'scored' : ''}><Check size={11}/> VERTICAIS: {score.vertical}/5</span>
    <strong>TOTAL: {score.total}/10</strong>
  </div>;
}
function PatternWinControl({ ticket, progress, game, setTickets }: { ticket: Ticket; progress: ReturnType<typeof getPatternProgress>; game: AnnouncerState; setTickets: Dispatch<SetStateAction<Ticket[]>> }) {
  const complete = isPatternComplete(game.patternId, ticket);
  const historyAvailable = game.draws.length > 0;
  const drawn = !historyAvailable || arePatternNumbersDrawn(game.patternId, ticket, game.draws, progress.positions);
  const canDeclare = complete && drawn;
  return <div className={`pattern-win-control ${complete ? 'pattern-complete' : ''}`}>
    <span>{PATTERNS.find((pattern) => pattern.id === game.patternId)?.label}: {progress.marked} / {progress.required} números</span>
    {ticket.declared ? <strong>BINGO DECLARADO · AGUARDANDO CONFERÊNCIA</strong> : <button disabled={!canDeclare} onClick={() => setTickets((tickets) => tickets.map((item) => item.id === ticket.id ? { ...item, declared: true } : item))}>DECLARAR BINGO</button>}
    {complete && !drawn && <small>Há números desse padrão que ainda não constam no histórico local do locutor.</small>}
    {complete && !historyAvailable && !ticket.declared && <small>Possível vitória: o locutor deve conferir presencialmente.</small>}
    {ticket.declared && <small>A declaração local não confirma um vencedor oficial.</small>}
  </div>;
}
export default App;
