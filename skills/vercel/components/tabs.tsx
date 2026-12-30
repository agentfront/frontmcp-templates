'use client';

import { useId, type KeyboardEvent, type ReactNode } from 'react';

interface TabsProps<Id extends string> {
  label: string;
  tabs: { id: Id; name: ReactNode; panel: ReactNode }[];
  selected: Id;
  onSelect: (id: Id) => void;
  orientation?: 'horizontal' | 'vertical';
  listClassName?: string;
  tabClassName?: string;
  panelClassName?: string;
}

const STEPS: Record<string, number> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };

/** Tabs that work with the arrow keys. Every panel stays mounted, so nothing typed in one is lost. */
export function Tabs<Id extends string>(props: TabsProps<Id>) {
  const { label, tabs, selected, onSelect, orientation = 'horizontal', listClassName, tabClassName, panelClassName } = props;
  const baseId = useId();

  function moveWithArrows(event: KeyboardEvent<HTMLDivElement>) {
    const isAcross = event.key === 'ArrowUp' || event.key === 'ArrowDown';
    const step = STEPS[event.key];
    if (!step || (isAcross && orientation === 'horizontal')) return;
    event.preventDefault();
    const index = tabs.findIndex((tab) => tab.id === selected);
    const next = tabs[(index + step + tabs.length) % tabs.length]!;
    onSelect(next.id);
    document.getElementById(`${baseId}-${next.id}`)?.focus();
  }

  return (
    <>
      <div role="tablist" aria-label={label} aria-orientation={orientation} className={listClassName} onKeyDown={moveWithArrows}>
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            id={`${baseId}-${tab.id}`}
            aria-selected={tab.id === selected}
            aria-controls={`${baseId}-${tab.id}-panel`}
            tabIndex={tab.id === selected ? 0 : -1}
            className={tabClassName}
            onClick={() => onSelect(tab.id)}
          >
            {tab.name}
          </button>
        ))}
      </div>
      {tabs.map((tab) => (
        <div
          key={tab.id}
          role="tabpanel"
          id={`${baseId}-${tab.id}-panel`}
          aria-labelledby={`${baseId}-${tab.id}`}
          hidden={tab.id !== selected}
          className={panelClassName}
        >
          {tab.panel}
        </div>
      ))}
    </>
  );
}
