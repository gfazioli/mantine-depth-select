import { render } from '@mantine-tests/core';
import { act, fireEvent } from '@testing-library/react';
import React from 'react';
import { createPortal } from 'react-dom';
import { DepthSelect, DepthSelectItem, type DepthSelectProps } from './DepthSelect';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const TEST_DATA: DepthSelectItem[] = [
  { value: 'item-1', view: <div>Item 1</div> },
  { value: 'item-2', view: <div>Item 2</div> },
  { value: 'item-3', view: <div>Item 3</div> },
  { value: 'item-4', view: <div>Item 4</div> },
  { value: 'item-5', view: <div>Item 5</div> },
];

describe('DepthSelect', () => {
  // Rendering

  it('renders without crashing', () => {
    const { container } = render(<DepthSelect />);
    expect(container).toBeTruthy();
  });

  it('renders without crashing with data', () => {
    const { container } = render(<DepthSelect data={TEST_DATA} w={300} h={200} />);
    expect(container).toBeTruthy();
  });

  it('forwards ref', () => {
    const ref = React.createRef<HTMLDivElement>();
    render(<DepthSelect ref={ref} data={TEST_DATA} w={300} h={200} />);
    expect(ref.current).toBeTruthy();
  });

  it('renders items within the visible window', () => {
    const { container } = render(<DepthSelect data={TEST_DATA} visibleCards={4} w={300} h={200} />);
    const cards = container.querySelectorAll('[role="option"]');
    // Window: [activeIndex-1, activeIndex+visibleCards+1] = [-1, 5] clamped to [0, 5] = 5 items
    expect(cards.length).toBe(5);
  });

  it('assigns depth attributes to visible cards', () => {
    const { container } = render(<DepthSelect data={TEST_DATA} visibleCards={3} w={300} h={200} />);
    expect(container.querySelector('[data-depth="0"]')).toBeTruthy();
    expect(container.querySelector('[data-depth="1"]')).toBeTruthy();
    expect(container.querySelector('[data-depth="2"]')).toBeTruthy();
  });

  it('marks first card as active', () => {
    const { container } = render(<DepthSelect data={TEST_DATA} w={300} h={200} />);
    const activeCard = container.querySelector('[data-active]');
    expect(activeCard).toBeTruthy();
    expect(activeCard?.getAttribute('data-depth')).toBe('0');
  });

  it('renders correct card when value is controlled', () => {
    const { container } = render(<DepthSelect data={TEST_DATA} value="item-3" w={300} h={200} />);
    const activeCard = container.querySelector('[data-active]');
    expect(activeCard).toBeTruthy();
    expect(activeCard?.textContent).toBe('Item 3');
  });

  it('renders empty when data is empty', () => {
    const { container } = render(<DepthSelect data={[]} w={300} h={200} />);
    const cards = container.querySelectorAll('[role="option"]');
    expect(cards.length).toBe(0);
  });

  it('marks exited card with data-exited', () => {
    const { container } = render(<DepthSelect data={TEST_DATA} value="item-3" w={300} h={200} />);
    // Only 1 exited card rendered (activeIndex-1 window), not all previous
    const exitedCards = container.querySelectorAll('[data-exited]');
    expect(exitedCards.length).toBe(1);
  });

  // Navigation — Arrow keys

  it('navigates to next item on ArrowUp key', () => {
    const onChange = jest.fn();
    const { container } = render(
      <DepthSelect data={TEST_DATA} defaultValue="item-1" onChange={onChange} w={300} h={200} />
    );
    const root = container.querySelector('[tabindex="0"]')!;
    fireEvent.keyDown(root, { key: 'ArrowUp' });
    expect(onChange).toHaveBeenCalledWith('item-2');
  });

  it('navigates to previous item on ArrowDown key', () => {
    const onChange = jest.fn();
    const { container } = render(
      <DepthSelect data={TEST_DATA} defaultValue="item-3" onChange={onChange} w={300} h={200} />
    );
    const root = container.querySelector('[tabindex="0"]')!;
    fireEvent.keyDown(root, { key: 'ArrowDown' });
    expect(onChange).toHaveBeenCalledWith('item-2');
  });

  it('does not navigate past the last item on ArrowUp', () => {
    const onChange = jest.fn();
    const { container } = render(
      <DepthSelect data={TEST_DATA} defaultValue="item-5" onChange={onChange} w={300} h={200} />
    );
    const root = container.querySelector('[tabindex="0"]')!;
    fireEvent.keyDown(root, { key: 'ArrowUp' });
    expect(onChange).not.toHaveBeenCalled();
  });

  it('does not navigate before the first item on ArrowDown', () => {
    const onChange = jest.fn();
    const { container } = render(
      <DepthSelect data={TEST_DATA} defaultValue="item-1" onChange={onChange} w={300} h={200} />
    );
    const root = container.querySelector('[tabindex="0"]')!;
    fireEvent.keyDown(root, { key: 'ArrowDown' });
    expect(onChange).not.toHaveBeenCalled();
  });

  // Navigation — Home/End keys

  it('navigates to last item on End key', () => {
    const onChange = jest.fn();
    const { container } = render(
      <DepthSelect data={TEST_DATA} defaultValue="item-1" onChange={onChange} w={300} h={200} />
    );
    const root = container.querySelector('[tabindex="0"]')!;
    fireEvent.keyDown(root, { key: 'End' });
    expect(onChange).toHaveBeenCalledWith('item-5');
  });

  it('navigates to first item on Home key', () => {
    const onChange = jest.fn();
    const { container } = render(
      <DepthSelect data={TEST_DATA} defaultValue="item-4" onChange={onChange} w={300} h={200} />
    );
    const root = container.querySelector('[tabindex="0"]')!;
    fireEvent.keyDown(root, { key: 'Home' });
    expect(onChange).toHaveBeenCalledWith('item-1');
  });

  // Navigation — Click

  it('navigates to next item when clicking the second card', () => {
    const onChange = jest.fn();
    const { container } = render(
      <DepthSelect data={TEST_DATA} defaultValue="item-1" onChange={onChange} w={300} h={200} />
    );
    const secondCard = container.querySelector('[data-depth="1"]')!;
    fireEvent.click(secondCard);
    expect(onChange).toHaveBeenCalledWith('item-2');
  });

  it('does not navigate when clicking the active card', () => {
    const onChange = jest.fn();
    const { container } = render(
      <DepthSelect data={TEST_DATA} defaultValue="item-1" onChange={onChange} w={300} h={200} />
    );
    const activeCard = container.querySelector('[data-depth="0"]')!;
    fireEvent.click(activeCard);
    expect(onChange).not.toHaveBeenCalled();
  });

  // Accessibility

  it('has tabIndex for keyboard focus', () => {
    const { container } = render(<DepthSelect data={TEST_DATA} w={300} h={200} />);
    const root = container.querySelector('[tabindex="0"]');
    expect(root).toBeTruthy();
  });

  it('has role="listbox" on root', () => {
    const { container } = render(<DepthSelect data={TEST_DATA} w={300} h={200} />);
    const root = container.querySelector('[role="listbox"]');
    expect(root).toBeTruthy();
  });

  it('has role="option" on cards', () => {
    const { container } = render(<DepthSelect data={TEST_DATA} w={300} h={200} />);
    const options = container.querySelectorAll('[role="option"]');
    expect(options.length).toBe(5);
  });

  it('marks active card with aria-selected=true', () => {
    const { container } = render(<DepthSelect data={TEST_DATA} w={300} h={200} />);
    const activeCard = container.querySelector('[data-active]');
    expect(activeCard?.getAttribute('aria-selected')).toBe('true');
  });

  it('supports custom aria-label', () => {
    const { container } = render(
      <DepthSelect data={TEST_DATA} ariaLabel="Select a snapshot" w={300} h={200} />
    );
    const root = container.querySelector('[aria-label="Select a snapshot"]');
    expect(root).toBeTruthy();
  });

  // ─── Option ids and aria-activedescendant ───────────────────────────────────
  //
  // Ids used to be `ds-item-${value}`, i.e. global rather than per instance. Two DepthSelects
  // sharing item values collided: the docs page ended up with 49 option elements for 31 distinct
  // ids, and 6 of its 13 listboxes pointed aria-activedescendant at a duplicated id. A screen
  // reader resolves that to the first match in the document — an option of a *different* component
  // — so it announces the wrong item rather than failing visibly.
  //
  // Looked up by attribute rather than `#id`, so the tests don't depend on React's id format
  // (React 18 produced `:r0:`, which is not a valid CSS selector).

  const optionById = (container: HTMLElement, id: string | null) =>
    id ? container.querySelector(`[id="${id}"]`) : null;

  it('points aria-activedescendant at the active option', () => {
    const { container } = render(
      <DepthSelect data={TEST_DATA} defaultValue="item-3" w={300} h={200} />
    );
    const root = container.querySelector('[role="listbox"]')!;
    const activeId = root.getAttribute('aria-activedescendant');

    expect(activeId).toBeTruthy();

    const referenced = optionById(container, activeId);
    expect(referenced).toBeTruthy();
    expect(referenced?.getAttribute('role')).toBe('option');
    expect(referenced?.getAttribute('aria-selected')).toBe('true');
  });

  it('keeps option ids unique across two instances sharing the same values', () => {
    const { container } = render(
      <>
        <DepthSelect data={TEST_DATA} w={300} h={200} />
        <DepthSelect data={TEST_DATA} w={300} h={200} />
      </>
    );

    const ids = Array.from(container.querySelectorAll('[role="option"]')).map((el) => el.id);
    expect(ids.length).toBeGreaterThan(0);
    expect(ids.every(Boolean)).toBe(true);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('resolves each listbox to an option inside itself, not another instance', () => {
    const { container } = render(
      <>
        <DepthSelect data={TEST_DATA} defaultValue="item-2" w={300} h={200} />
        <DepthSelect data={TEST_DATA} defaultValue="item-4" w={300} h={200} />
      </>
    );

    const listboxes = Array.from(container.querySelectorAll('[role="listbox"]'));
    expect(listboxes).toHaveLength(2);

    listboxes.forEach((listbox) => {
      const activeId = listbox.getAttribute('aria-activedescendant')!;
      expect(activeId).toBeTruthy();

      // Exactly one element in the whole document carries that id...
      expect(container.querySelectorAll(`[id="${activeId}"]`)).toHaveLength(1);
      // ...and it belongs to this listbox, not to the sibling instance.
      expect(listbox.querySelector(`[id="${activeId}"]`)).toBeTruthy();
    });
  });

  // withControls

  it('renders built-in controls by default', () => {
    const { container } = render(<DepthSelect data={TEST_DATA} w={300} h={200} />);
    expect(container.querySelector('button')).toBeTruthy();
  });

  it('hides controls when withControls is false', () => {
    const { container } = render(
      <DepthSelect data={TEST_DATA} withControls={false} w={300} h={200} />
    );
    expect(container.querySelector('button')).toBeFalsy();
  });

  it('Controls navigate via up/down buttons', () => {
    const onChange = jest.fn();
    const { container } = render(
      <DepthSelect data={TEST_DATA} defaultValue="item-2" onChange={onChange} w={300} h={200} />
    );
    const buttons = container.querySelectorAll('button');
    fireEvent.click(buttons[0]);
    expect(onChange).toHaveBeenCalledWith('item-3');
  });

  it('Controls disables up button at the end', () => {
    const { container } = render(
      <DepthSelect data={TEST_DATA} defaultValue="item-5" w={300} h={200} />
    );
    const upButton = container.querySelector('[data-disabled]');
    expect(upButton).toBeTruthy();
  });

  // Controls position

  it('sets controls-position data attribute on root', () => {
    const { container } = render(
      <DepthSelect data={TEST_DATA} controlsPosition="left" w={300} h={200} />
    );
    const root = container.querySelector('[data-controls-position="left"]');
    expect(root).toBeTruthy();
  });

  it('defaults to right controls position', () => {
    const { container } = render(<DepthSelect data={TEST_DATA} w={300} h={200} />);
    const root = container.querySelector('[data-controls-position="right"]');
    expect(root).toBeTruthy();
  });

  // Loop mode

  it('wraps from last to first when loop is true', () => {
    const onChange = jest.fn();
    const { container } = render(
      <DepthSelect
        data={TEST_DATA}
        defaultValue="item-5"
        onChange={onChange}
        loop
        w={300}
        h={200}
      />
    );
    const root = container.querySelector('[tabindex="0"]')!;
    fireEvent.keyDown(root, { key: 'ArrowUp' });
    expect(onChange).toHaveBeenCalledWith('item-1');
  });

  it('wraps from first to last when loop is true', () => {
    const onChange = jest.fn();
    const { container } = render(
      <DepthSelect
        data={TEST_DATA}
        defaultValue="item-1"
        onChange={onChange}
        loop
        w={300}
        h={200}
      />
    );
    const root = container.querySelector('[tabindex="0"]')!;
    fireEvent.keyDown(root, { key: 'ArrowDown' });
    expect(onChange).toHaveBeenCalledWith('item-5');
  });

  it('does not disable controls in loop mode', () => {
    const { container } = render(
      <DepthSelect data={TEST_DATA} defaultValue="item-5" loop w={300} h={200} />
    );
    const disabledButton = container.querySelector('[data-disabled]');
    expect(disabledButton).toBeFalsy();
  });

  // Loop mode: the stack itself wraps around (#14)

  /** Text of the cards in depth order (front first), and the cards that exited to the front. */
  const getStack = (container: HTMLElement) => {
    const cards = Array.from(container.querySelectorAll<HTMLElement>('[role="option"]'));
    const stack = cards
      .filter((card) => card.dataset.depth !== undefined)
      .sort((a, b) => Number(a.dataset.depth) - Number(b.dataset.depth))
      .map((card) => card.textContent);
    const exited = cards.filter((card) => card.dataset.exited).map((card) => card.textContent);
    return { stack, exited };
  };

  it('wraps the stack around to the first items in loop mode', () => {
    const { container } = render(
      <DepthSelect data={TEST_DATA} defaultValue="item-4" visibleCards={3} loop w={300} h={200} />
    );
    // Item 2 waits in the hidden slot behind the stack (depth 3), Item 3 just left the front.
    expect(getStack(container)).toEqual({
      stack: ['Item 4', 'Item 5', 'Item 1', 'Item 2'],
      exited: ['Item 3'],
    });
  });

  it('keeps the previous item in the hidden back slot when it is the only one left there', () => {
    // 5 items, 4 visible: the item before the active one has depth 4, the hidden slot, so it
    // never has to cross the visible cards to reach the exited position in front of them.
    const { container } = render(
      <DepthSelect data={TEST_DATA} defaultValue="item-4" visibleCards={4} loop w={300} h={200} />
    );
    expect(getStack(container)).toEqual({
      stack: ['Item 4', 'Item 5', 'Item 1', 'Item 2', 'Item 3'],
      exited: [],
    });
  });

  it('rotates every item through the stack in loop mode when all of them are visible', () => {
    const { container } = render(
      <DepthSelect data={TEST_DATA} visibleCards={5} loop w={300} h={200} />
    );
    const root = container.querySelector('[tabindex="0"]')!;
    expect(getStack(container).stack).toEqual(['Item 1', 'Item 2', 'Item 3', 'Item 4', 'Item 5']);
    fireEvent.keyDown(root, { key: 'ArrowUp' });
    expect(getStack(container)).toEqual({
      stack: ['Item 2', 'Item 3', 'Item 4', 'Item 5', 'Item 1'],
      exited: [],
    });
    fireEvent.keyDown(root, { key: 'ArrowUp' });
    expect(getStack(container).stack).toEqual(['Item 3', 'Item 4', 'Item 5', 'Item 1', 'Item 2']);
    fireEvent.keyDown(root, { key: 'ArrowDown' });
    fireEvent.keyDown(root, { key: 'ArrowDown' });
    fireEvent.keyDown(root, { key: 'ArrowDown' });
    expect(getStack(container).stack).toEqual(['Item 5', 'Item 1', 'Item 2', 'Item 3', 'Item 4']);
  });

  it('still depletes the stack towards the last item without loop', () => {
    const { container } = render(
      <DepthSelect data={TEST_DATA} defaultValue="item-4" visibleCards={4} w={300} h={200} />
    );
    expect(getStack(container)).toEqual({ stack: ['Item 4', 'Item 5'], exited: ['Item 3'] });
  });

  it('renders each item once in loop mode with fewer items than visible cards', () => {
    const { container } = render(
      <DepthSelect data={TEST_DATA.slice(0, 2)} defaultValue="item-2" loop w={300} h={200} />
    );
    expect(getStack(container)).toEqual({ stack: ['Item 2', 'Item 1'], exited: [] });
  });

  // controlsProps

  it('passes controlsProps to built-in controls', () => {
    const { container } = render(
      <DepthSelect
        data={TEST_DATA}
        defaultValue="item-2"
        controlsProps={{ labelFormatter: (item) => `Label: ${item.value}` }}
        w={300}
        h={200}
      />
    );
    expect(container.textContent).toContain('Label: item-2');
  });

  // Numeric values

  it('works with numeric values', () => {
    const numericData = [
      { value: 1, view: <div>One</div> },
      { value: 2, view: <div>Two</div> },
      { value: 3, view: <div>Three</div> },
    ];
    const onChange = jest.fn();
    const { container } = render(
      <DepthSelect data={numericData} defaultValue={1} onChange={onChange} w={300} h={200} />
    );
    const root = container.querySelector('[tabindex="0"]')!;
    fireEvent.keyDown(root, { key: 'ArrowUp' });
    expect(onChange).toHaveBeenCalledWith(2);
  });

  // withScrollNavigation

  it('renders without scroll navigation when disabled', () => {
    const { container } = render(
      <DepthSelect data={TEST_DATA} withScrollNavigation={false} w={300} h={200} />
    );
    expect(container).toBeTruthy();
  });

  // Custom icons

  it('renders custom upIcon and downIcon via controlsProps', () => {
    const { container } = render(
      <DepthSelect
        data={TEST_DATA}
        controlsProps={{
          upIcon: <span data-testid="custom-up">UP</span>,
          downIcon: <span data-testid="custom-down">DOWN</span>,
        }}
        w={300}
        h={200}
      />
    );
    expect(container.querySelector('[data-testid="custom-up"]')).toBeTruthy();
    expect(container.querySelector('[data-testid="custom-down"]')).toBeTruthy();
  });

  // Children API (#2)

  describe('DepthSelect.Item', () => {
    const labels = (container: HTMLElement) =>
      Array.from(container.querySelectorAll('[role="option"]')).map((card) => card.textContent);

    it('builds the stack from its children, fragments and lists included', () => {
      const onChange = jest.fn();
      const { container } = render(
        <DepthSelect onChange={onChange} w={300} h={200}>
          <DepthSelect.Item value="a">A</DepthSelect.Item>
          <>
            <DepthSelect.Item value="b">B</DepthSelect.Item>
          </>
          {['c', 'd'].map((value) => (
            <DepthSelect.Item key={value} value={value}>
              {value}
            </DepthSelect.Item>
          ))}
          {null}
        </DepthSelect>
      );
      expect(labels(container)).toEqual(['A', 'B', 'c', 'd']);
      fireEvent.keyDown(container.querySelector('[role="listbox"]')!, { key: 'ArrowUp' });
      expect(onChange).toHaveBeenCalledWith('b');
    });

    it('is ignored when data has items, and used when data is empty', () => {
      const children = <DepthSelect.Item value="child">Child</DepthSelect.Item>;
      const withData = render(<DepthSelect data={TEST_DATA.slice(0, 1)}>{children}</DepthSelect>);
      expect(labels(withData.container)).toEqual(['Item 1']);
      const withoutData = render(<DepthSelect data={[]}>{children}</DepthSelect>);
      expect(labels(withoutData.container)).toEqual(['Child']);
    });

    it('leaves the other children where they are', () => {
      const { container } = render(
        <DepthSelect withControls={false}>
          <DepthSelect.Item value="a">A</DepthSelect.Item>
          <DepthSelect.Controls labelFormatter={(item) => `Label ${item.value}`} />
        </DepthSelect>
      );
      expect(container.querySelector('.mantine-DepthSelect-controlLabel')).toHaveTextContent(
        'Label a'
      );
    });

    it('follows its children as they change', () => {
      let setValues: (values: string[]) => void;
      function Host() {
        const [values, set] = React.useState(['a', 'b']);
        setValues = set;
        return (
          <DepthSelect defaultValue="b">
            {values.map((value) => (
              <DepthSelect.Item key={value} value={value}>
                {value}
              </DepthSelect.Item>
            ))}
          </DepthSelect>
        );
      }
      const { container } = render(<Host />);
      act(() => setValues(['b', 'c', 'd']));
      expect(labels(container)).toEqual(['b', 'c', 'd']);
      expect(container.querySelector('[data-active]')).toHaveTextContent('b');
    });
  });

  // Interactive content

  describe('interactive cards', () => {
    const FIELDS: DepthSelectItem[] = Array.from({ length: 12 }, (_, i) => ({
      value: i,
      view: (
        <div>
          <button type="button">Button {i}</button>
          <input aria-label={`Input ${i}`} />
          <textarea aria-label={`Textarea ${i}`} />
          <select aria-label={`Select ${i}`} />
          <div contentEditable suppressContentEditableWarning data-editable>
            <span>Text</span>
          </div>
          <div contentEditable={false} data-readonly />
        </div>
      ),
    }));

    const setup = (props?: DepthSelectProps) => {
      const onChange = jest.fn();
      const { container } = render(<DepthSelect data={FIELDS} onChange={onChange} {...props} />);
      const root = container.querySelector('[role="listbox"]') as HTMLElement;
      const front = () => container.querySelector('[data-active]') as HTMLElement;
      const cards = () => Array.from(container.querySelectorAll('[role="option"]'));
      const press = (key: string) => fireEvent.keyDown(document.activeElement!, { key });
      return { container, root, front, cards, press, onChange };
    };

    it('makes the content of every card but the front one inert (#46)', () => {
      const { cards, front } = setup();
      for (const card of cards()) {
        expect(card.querySelector('button')!.closest('[inert]') === null).toBe(card === front());
      }
      // and never the card, which takes the click that brings it forward
      expect(cards().some((card) => card.hasAttribute('inert'))).toBe(false);
    });

    it('leaves the keys to a field, and takes them from anything else (#48)', () => {
      const { front, press, onChange } = setup();
      for (const selector of ['input', 'textarea', 'select', '[data-editable] span']) {
        for (const key of ['End', 'Home', 'ArrowUp', 'ArrowDown']) {
          const target = front().querySelector(selector)!;
          expect(fireEvent.keyDown(target, { key })).toBe(true);
        }
      }
      expect(onChange).not.toHaveBeenCalled();

      fireEvent.keyDown(front().querySelector('[data-readonly]')!, { key: 'ArrowUp' });
      expect(onChange).toHaveBeenLastCalledWith(1);
      front().querySelector('button')!.focus();
      press('ArrowUp');
      expect(onChange).toHaveBeenLastCalledWith(2);
    });

    it('takes the keys from a checkbox, which has no use for them', () => {
      const onChange = jest.fn();
      const { container } = render(
        <DepthSelect onChange={onChange}>
          <DepthSelect.Item value="a">
            <input type="checkbox" />
          </DepthSelect.Item>
          <DepthSelect.Item value="b">B</DepthSelect.Item>
        </DepthSelect>
      );
      fireEvent.keyDown(container.querySelector('input')!, { key: 'ArrowUp' });
      expect(onChange).toHaveBeenCalledWith('b');
    });

    it('leaves alone a key its content has used, and one pressed in a portal', () => {
      const onChange = jest.fn();
      const { getByText } = render(
        <DepthSelect onChange={onChange}>
          <DepthSelect.Item value="a">
            <button type="button" onKeyDown={(event) => event.preventDefault()}>
              Slider
            </button>
            {createPortal(<button type="button">Menu item</button>, document.body)}
          </DepthSelect.Item>
          <DepthSelect.Item value="b">B</DepthSelect.Item>
        </DepthSelect>
      );
      fireEvent.keyDown(getByText('Slider'), { key: 'ArrowUp' });
      fireEvent.keyDown(getByText('Menu item'), { key: 'ArrowUp' });
      expect(onChange).not.toHaveBeenCalled();
    });

    it('takes the focus when the card that has it leaves the front', () => {
      const { root, front, press } = setup();
      for (const key of ['ArrowUp', 'End']) {
        front().querySelector('button')!.focus();
        press(key);
        expect(document.activeElement).toBe(root);
      }
    });

    it('keeps the focus on the control pressed until either end (#51)', () => {
      const { container, front, onChange } = setup();
      for (const [name, last] of [
        ['Navigate deeper into the stack', 11],
        ['Navigate back toward the front', 0],
      ] as const) {
        const control = container.querySelector<HTMLButtonElement>(`[aria-label="${name}"]`)!;
        control.focus();
        for (let i = 0; i < 12; i++) {
          fireEvent.click(control);
        }
        expect(front()).toHaveTextContent(`Button ${last}`);
        expect(document.activeElement).toBe(control);
        expect(control).toHaveAttribute('aria-disabled', 'true');
        expect(control).not.toBeDisabled();
      }
      expect(onChange).toHaveBeenCalledTimes(22);
    });

    it('does nothing when a control of a loop of one card is pressed', () => {
      const onChange = jest.fn();
      const { container } = render(
        <DepthSelect loop data={[{ value: 'only', view: 'Only' }]} onChange={onChange} />
      );
      const controls = container.querySelectorAll('[aria-label^="Navigate"]');
      expect(controls).toHaveLength(2);
      controls.forEach((control) => {
        expect(control).toHaveAttribute('aria-disabled', 'true');
        fireEvent.click(control);
      });
      expect(onChange).not.toHaveBeenCalled();
    });
  });

  // Jumps past the next card (#49)

  describe('jumps', () => {
    const MANY: DepthSelectItem[] = Array.from({ length: 30 }, (_, i) => ({ value: i, view: i }));
    // Every style the front card has had since it was mounted, in order: the first is where it
    // starts from. jsdom runs no transition, so what can be checked is that there is a start.
    const recordStyles = (container: HTMLElement) => {
      const seen = new Map<Element, string[]>();
      const read = () =>
        container.querySelectorAll<HTMLElement>('[role="option"]').forEach((card) => {
          const styles = seen.get(card) ?? [];
          if (styles.at(-1) !== card.style.transform) {
            seen.set(card, [...styles, card.style.transform]);
          }
        });
      // The component reads the layout between the two styles: a hook on that very moment
      const layout = jest.spyOn(HTMLElement.prototype, 'offsetHeight', 'get');
      layout.mockImplementation(() => {
        read();
        return 0;
      });
      return (card: Element) => {
        read();
        layout.mockRestore();
        return seen.get(card);
      };
    };
    const BACK = 'scale(0.6) translateY(-120px)';
    const FRONT = 'scale(1) translateY(0px)';
    const EXIT = 'scale(1.2) translateY(60px)';

    beforeEach(() => jest.useFakeTimers());
    afterEach(() => jest.useRealTimers());

    it.each([
      ['End', undefined, 0, 29, BACK],
      ['Home', undefined, 29, 0, EXIT],
      ['Home', 4, 20, 0, EXIT],
      // Looping, the shorter way round: from 20 of 30 the first card is ten steps deeper
      ['Home', true, 20, 0, BACK],
    ])('%s moves the new front card from the slot it enters by', (key, loop, from, to, start) => {
      const { container } = render(
        <DepthSelect data={MANY} defaultValue={from} loop={loop === true} />
      );
      const stylesOf = recordStyles(container);
      fireEvent.keyDown(container.querySelector('[role="listbox"]')!, { key });
      const front = container.querySelector('[data-active]')!;
      expect(front).toHaveTextContent(String(to));
      expect(stylesOf(front)).toEqual([start, FRONT]);
    });

    it('keeps the cards on their way out for the transition only', () => {
      const { container } = render(<DepthSelect data={MANY} transitionDuration={300} />);
      const count = () => container.querySelectorAll('[role="option"]').length;
      expect(count()).toBe(5);
      fireEvent.keyDown(container.querySelector('[role="listbox"]')!, { key: 'End' });
      expect(count()).toBe(7);
      // Those left behind have gone out by the front, as they do one step at a time
      expect(container.querySelectorAll('[data-exited]')).toHaveLength(6);
      act(() => {
        jest.advanceTimersByTime(300);
      });
      expect(count()).toBe(2);
    });

    it('moves the same way when value is set from outside, and not when the data changes', () => {
      let setProps: (props: DepthSelectProps) => void;
      function Host() {
        const [props, set] = React.useState<DepthSelectProps>({ data: MANY, value: 0 });
        setProps = set;
        return <DepthSelect {...props} />;
      }
      const { container } = render(<Host />);
      const jump = recordStyles(container);
      act(() => setProps({ data: MANY, value: 15 }));
      expect(jump(container.querySelector('[data-active]')!)).toEqual([BACK, FRONT]);

      // Another list: its cards have no place to come from
      const replace = recordStyles(container);
      act(() => setProps({ data: [{ value: 'x', view: 'X' }], value: 'x' }));
      expect(replace(container.querySelector('[data-active]')!)).toEqual([FRONT]);
    });
  });

  it('gives the cards a stacking context of their own (#50)', () => {
    const css = readFileSync(join(__dirname, 'DepthSelect.module.css'), 'utf-8');
    expect(css).toMatch(/^\.root \{[^}]*isolation:\s*isolate/m);
  });
});
