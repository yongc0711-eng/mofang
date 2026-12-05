import { AppIcon } from './AppIcon';
import { PickerDisclosure } from './PickerDisclosure';
import './turnLayerPicker.css';

export function TurnLayerPicker({ size, value, onChange }: {
  size: number; value: string; onChange: (layer: string) => void;
}) {
  const single = Array.from({ length: Math.ceil(size / 2) }, (_, i) => {
    const depth = String(i + 1);
    return i === 0 ? { value: '', label: '外层', text: '外层' }
      : { value: depth, label: `第 ${depth} 层`, text: depth };
  });
  const wide = Array.from({ length: size - 2 }, (_, i) => {
    const width = i + 2;
    return { value: width === 2 ? 'w' : width + 'w', label: `${width} 层宽转`, text: String(width) };
  });
  const groups = [{ label: '单层', choices: single }, { label: '宽转', choices: wide }];
  const name = value === 'rotation' ? '整体转体' : [...single, ...wide].find(choice => choice.value === value)!.label;

  return <PickerDisclosure className="turn-layer-picker" label="转动层" value={name}>
    {close => {
      function select(layer: string) {
        onChange(layer);
        close();
      }
      return <>
        <div className="turn-layer-rows">
          {groups.map(group => <div key={group.label} className="turn-layer-row" role="group" aria-label={group.label}>
            <span aria-hidden="true">{group.label}</span>
            {group.choices.map(choice => <button key={choice.value} type="button" aria-label={choice.label}
              aria-pressed={value === choice.value} onClick={() => select(choice.value)}>{choice.text}</button>)}
          </div>)}
        </div>
        <button type="button" className="turn-layer-rotation" aria-label="整体转体" aria-pressed={value === 'rotation'}
          onClick={() => select('rotation')}><AppIcon name="cube" size={17} />转体</button>
      </>;
    }}
  </PickerDisclosure>;
}
