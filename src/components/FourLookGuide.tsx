import { Link } from 'react-router-dom';
import { AppIcon } from './AppIcon';
import { FOUR_LOOK, fourLookAlg } from '../data/fourLook';
import { rememberCaseSelection } from '../lib/caseSelection';
import { setUi, useUiValue } from '../lib/uiState';

export function FourLookGuide({ set }: { set: 'oll' | 'pll' }) {
  const [open, setOpen] = useUiValue(`four-look:${set}`, false);
  return <details className="practice-recognition" open={open} onToggle={event => setOpen(event.currentTarget.open)}>
    <summary>两步 {set.toUpperCase()} 速查</summary>
    {open && <>
      {FOUR_LOOK[set].map(stage => <section key={stage.name}>
        <h3>{stage.name}</h3>
        <p className="small muted">{stage.cue}</p>
        <div className="set-advanced">{stage.examples.map(example =>
          <Link key={example.id} className="chip" to={`/case/${example.id}`}
            onClick={() => rememberCaseSelection(example.id, fourLookAlg(example))}>{example.label}</Link>)}</div>
      </section>)}
      <div className="set-advanced">
        {set === 'oll' && <Link className="chip" to="/set/pll" onClick={() => setUi('four-look:pll', true)}>下一步 · 两步 PLL</Link>}
        <a className="link-btn" href="https://jperm.net/3x3/cfop/ll" target="_blank" rel="noreferrer">J Perm 四步顶层教程 <AppIcon name="external-link" size={13} /></a>
      </div>
    </>}
  </details>;
}
