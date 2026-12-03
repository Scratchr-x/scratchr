'use client';
import { useRef } from 'react';
import * as Select from '@radix-ui/react-select';
import { CaretDown, CaretUp, Check } from '@phosphor-icons/react';
import { currency, deckInk, maxPrize, seriesNetwork, type Series } from '@/lib/model';
import { networks } from '@/lib/networks';
export default function DeckSelect({ series, current, onChange, container }: { series: Series[]; current: Series; onChange: (id: number) => void; container?: HTMLElement | null }) {
 // After a mouse or touch selection the trigger must not keep a focus ring; keyboard users keep focus on it.
 const pointer = useRef(false);
 return <Select.Root value={String(current.id)} onValueChange={value => onChange(Number(value))}>
  <Select.Trigger className="series-select" aria-label="Choose a series" onPointerDown={() => { pointer.current = true; }} onKeyDown={() => { pointer.current = false; }} style={{ backgroundColor: current.color, color: deckInk(current.color) }}>
   <Select.Value /><Select.Icon><CaretDown weight="bold" /></Select.Icon>
  </Select.Trigger>
  <Select.Portal container={container ?? undefined}><Select.Content className="deck-dropdown" position="popper" sideOffset={8} collisionPadding={16} onPointerDownCapture={() => { pointer.current = true; }} onKeyDownCapture={() => { pointer.current = false; }} onCloseAutoFocus={event => { if (pointer.current) event.preventDefault(); }}>
   <Select.ScrollUpButton className="deck-scroll"><CaretUp /></Select.ScrollUpButton>
   <Select.Viewport className="deck-options">{series.filter(s => !s.cancelled).map(s => <Select.Item className="deck-option" value={String(s.id)} key={s.id}>
    <span className="deck-swatch" style={{ backgroundColor: s.color }} aria-hidden="true" />
    <span className="deck-option-copy"><Select.ItemText>{s.name}{s.sold === s.supply ? ' (Sold out)' : s.archived ? ' (Archived)' : ''}</Select.ItemText><span className="deck-option-prize"><span>{networks[seriesNetwork(s)].short} · Top prize</span><strong>{maxPrize(s)} {currency(s)}</strong></span></span>
    <Select.ItemIndicator className="deck-check"><Check weight="bold" /></Select.ItemIndicator>
   </Select.Item>)}</Select.Viewport>
   <Select.ScrollDownButton className="deck-scroll"><CaretDown /></Select.ScrollDownButton>
  </Select.Content></Select.Portal>
 </Select.Root>;
}
