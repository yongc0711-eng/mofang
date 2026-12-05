import { PUZZLE_CHOICES, type PuzzleType } from '../data/puzzleCatalog';
import { AppIcon } from './AppIcon';
import { PickerDisclosure } from './PickerDisclosure';
import './puzzlePicker.css';

export function PuzzlePicker({ value, onChange, context }: {
  value: PuzzleType; onChange: (id: PuzzleType) => void; context: '练习' | '试转';
}) {
  const name = PUZZLE_CHOICES.find(choice => choice.id === value)!.name;
  return <PickerDisclosure className="puzzle-picker" label={context + '器型'} value={name}>
    {close => PUZZLE_CHOICES.map(choice => <button key={choice.id} type="button" aria-pressed={value === choice.id}
      title={context === '试转' && choice.id !== value ? '切换后复原魔方' : undefined}
      onClick={() => { close(); if (choice.id !== value) onChange(choice.id); }}>
      {choice.name}{value === choice.id && <AppIcon name="check" size={13} />}
    </button>)}
  </PickerDisclosure>;
}
