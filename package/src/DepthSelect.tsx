import {
  Box,
  BoxProps,
  createVarsResolver,
  Factory,
  factory,
  StylesApiProps,
  useProps,
  useStyles,
} from '@mantine/core';
import { useIsomorphicEffect, useMergedRef, useUncontrolled } from '@mantine/hooks';
import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { DepthSelectProvider, type DepthSelectControlsPosition } from './DepthSelect.context';
import { DepthSelectControls, type DepthSelectControlsProps } from './DepthSelectControls';
import {
  DepthSelectItem as DepthSelectItemComponent,
  getItemsFromChildren,
} from './DepthSelectItem';
import classes from './DepthSelect.module.css';

export interface DepthSelectItem {
  /** Unique value identifying this item */
  value: string | number;

  /** Content rendered inside the card */
  view: React.ReactNode;
}

export type DepthSelectStylesNames =
  | 'root'
  | 'stack'
  | 'card'
  | 'controls'
  | 'controlUp'
  | 'controlDown'
  | 'controlLabel';

export type DepthSelectCssVariables = {
  root:
    | '--ds-transition-duration'
    | '--ds-scale-step'
    | '--ds-translate-y-step'
    | '--ds-opacity-step'
    | '--ds-blur-step'
    | '--ds-visible-cards';
};

export interface DepthSelectBaseProps {
  /** Array of items to display in the stack. When it has any, `DepthSelect.Item` children are ignored */
  data?: DepthSelectItem[];

  /** Controlled: currently selected value */
  value?: string | number;

  /** Uncontrolled: initial selected value (defaults to first item) */
  defaultValue?: string | number;

  /** Called when the active value changes */
  onChange?: (value: string | number) => void;

  /** Number of cards visible in the stack, @default 4 */
  visibleCards?: number;

  /** Show built-in navigation controls, @default true */
  withControls?: boolean;

  /** Position of the controls relative to the stack, @default "right" */
  controlsPosition?: DepthSelectControlsPosition;

  /** Props passed to the built-in Controls component */
  controlsProps?: DepthSelectControlsProps;

  /** Enable mouse wheel navigation, @default true */
  withScrollNavigation?: boolean;

  /** Enable loop mode: navigation and the stack wrap from last to first and vice versa, @default false */
  loop?: boolean;

  /** Transition duration in ms, @default 400 */
  transitionDuration?: number;

  /** Scale reduction per depth level, @default 0.1 */
  scaleStep?: number;

  /** Vertical offset per depth level in px, @default 30 */
  translateYStep?: number;

  /** Opacity reduction per depth level, @default 0.15 */
  opacityStep?: number;

  /** Blur increment per depth level in px, @default 1 */
  blurStep?: number;

  /** Accessible label for the component, @default "Depth select" */
  ariaLabel?: string;

  /** `DepthSelect.Item` elements, one per card, and anything else to render inside the component */
  children?: React.ReactNode;
}

export interface DepthSelectProps
  extends BoxProps, DepthSelectBaseProps, StylesApiProps<DepthSelectFactory> {}

export type DepthSelectFactory = Factory<{
  props: DepthSelectProps;
  ref: HTMLDivElement;
  stylesNames: DepthSelectStylesNames;
  vars: DepthSelectCssVariables;
  staticComponents: {
    Item: typeof DepthSelectItemComponent;
    Controls: typeof DepthSelectControls;
  };
}>;

const defaultProps: Partial<DepthSelectProps> = {
  data: [],
  visibleCards: 4,
  withControls: true,
  controlsPosition: 'right',
  withScrollNavigation: true,
  loop: false,
  transitionDuration: 400,
  scaleStep: 0.1,
  translateYStep: 30,
  opacityStep: 0.15,
  blurStep: 1,
  ariaLabel: 'Depth select',
};

const varsResolver = createVarsResolver<DepthSelectFactory>(
  (
    _theme,
    { transitionDuration, scaleStep, translateYStep, opacityStep, blurStep, visibleCards }
  ) => ({
    root: {
      '--ds-transition-duration': `${transitionDuration}ms`,
      '--ds-scale-step': String(scaleStep),
      '--ds-translate-y-step': `${translateYStep}px`,
      '--ds-opacity-step': String(opacityStep),
      '--ds-blur-step': `${blurStep}px`,
      '--ds-visible-cards': String(visibleCards),
    },
  })
);

/**
 * Depth of a card relative to the active one: -1 is the card that just left the front, 0 the
 * front card, 1 the next one and so on; depths past the visible window are not rendered.
 *
 * In loop mode the stack wraps around, so the first items follow the last ones: every item's
 * depth is its distance after the active item, modulo the item count. The item just before the
 * active one keeps that depth while it fits in the stack or in the hidden slot right behind it
 * (depth maxVisible); only past that it exits to the front, as it does without loop. Exiting
 * from a visible or hidden back slot would sweep the card across the whole stack.
 */
function getCardDepth(
  index: number,
  activeIndex: number,
  count: number,
  maxVisible: number,
  loop: boolean
): number {
  if (!loop) {
    return index - activeIndex;
  }
  const depth = (index - activeIndex + count) % count;
  return depth === count - 1 && depth > maxVisible ? -1 : depth;
}

/**
 * Where to draw a card out of the stack around `activeIndex`: the slot it left by, or the one it
 * comes in from. Moving deeper the cards leave by the front (depth -1) and come in from the back
 * (depth maxVisible); moving back, the other way round.
 */
function getSlot(depth: number, maxVisible: number, outside: 'front' | 'back'): number {
  if (depth >= -1 && depth <= maxVisible) {
    return depth;
  }
  return outside === 'front' ? -1 : maxVisible;
}

/** What handles its own keys: a field where the caret or the value moves with the same ones */
const EDITABLE = 'input, textarea, select, [contenteditable]:not([contenteditable="false"])';

function getCardStyle(
  relativeIndex: number,
  maxVisible: number,
  scaleStep: number,
  translateYStep: number,
  opacityStep: number,
  blurStep: number
): React.CSSProperties {
  if (relativeIndex < 0) {
    return {
      transform: `scale(${1 + scaleStep * 2}) translateY(${translateYStep * 2}px)`,
      opacity: 0,
      filter: `blur(${blurStep * 2}px)`,
      zIndex: maxVisible + 1,
      pointerEvents: 'none',
      willChange: 'auto',
    };
  }

  if (relativeIndex < maxVisible) {
    return {
      transform: `scale(${1 - scaleStep * relativeIndex}) translateY(${-translateYStep * relativeIndex}px)`,
      opacity: 1 - opacityStep * relativeIndex,
      filter: relativeIndex > 0 ? `blur(${blurStep * relativeIndex}px)` : undefined,
      zIndex: maxVisible - relativeIndex,
      cursor: relativeIndex === 1 ? 'pointer' : undefined,
      pointerEvents: relativeIndex > 1 ? 'none' : undefined,
      willChange: 'transform, opacity, filter',
    };
  }

  return {
    transform: `scale(${1 - scaleStep * maxVisible}) translateY(${-translateYStep * maxVisible}px)`,
    opacity: 0,
    filter: `blur(${blurStep * maxVisible}px)`,
    zIndex: 0,
    pointerEvents: 'none',
    willChange: 'auto',
  };
}

export const DepthSelect = factory<DepthSelectFactory>((_props) => {
  const { ref, ...restProps } = _props as typeof _props & { ref?: React.Ref<HTMLDivElement> };
  const props = useProps('DepthSelect', defaultProps, restProps);
  const {
    data,
    value,
    defaultValue,
    onChange,
    visibleCards,
    withControls,
    controlsPosition,
    controlsProps,
    withScrollNavigation,
    loop,
    transitionDuration,
    scaleStep,
    translateYStep,
    opacityStep,
    blurStep,
    ariaLabel,
    children,
    w,
    h,

    classNames,
    style,
    styles,
    unstyled,
    vars,
    className,
    mod,
    ...others
  } = props;

  const getStyles = useStyles<DepthSelectFactory>({
    name: 'DepthSelect',
    props,
    classes,
    className,
    style,
    classNames,
    styles,
    unstyled,
    vars,
    varsResolver,
  });

  const items: DepthSelectItem[] = useMemo(
    () => (data && data.length > 0 ? data : getItemsFromChildren(children)),
    [data, children]
  );
  const maxVisible = visibleCards ?? 4;

  const [_value, handleChange] = useUncontrolled({
    value,
    defaultValue: defaultValue ?? items[0]?.value,
    finalValue: items[0]?.value,
    onChange,
  });

  const currentIndex = items.findIndex((item) => item.value === _value);
  const activeIndex = currentIndex >= 0 ? currentIndex : 0;
  const activeItem = items[activeIndex];

  // Option ids must be unique per instance. They used to be derived from the item value alone
  // (`ds-item-${value}`), which collides as soon as two DepthSelects on the same page share item
  // values — on the docs page that produced 49 option elements for only 31 distinct ids, with 6 of
  // the 13 listboxes pointing `aria-activedescendant` at a duplicated id. A screen reader resolves
  // such a reference to the *first* match in the document, i.e. an option belonging to a different
  // component: it doesn't fail silently, it announces the wrong thing. Indices rather than values
  // also keep the id valid when a value contains spaces or other id-unsafe characters.
  const baseId = useId();
  const getOptionId = (index: number) => `${baseId}-option-${index}`;

  const canGoNext = loop ? items.length > 1 : activeIndex < items.length - 1;
  const canGoPrevious = loop ? items.length > 1 : activeIndex > 0;

  const goNext = useCallback(() => {
    if (items.length === 0) {
      return;
    }
    if (activeIndex < items.length - 1) {
      handleChange(items[activeIndex + 1].value);
    } else if (loop) {
      handleChange(items[0].value);
    }
  }, [activeIndex, items, loop, handleChange]);

  const goPrevious = useCallback(() => {
    if (items.length === 0) {
      return;
    }
    if (activeIndex > 0) {
      handleChange(items[activeIndex - 1].value);
    } else if (loop) {
      handleChange(items[items.length - 1].value);
    }
  }, [activeIndex, items, loop, handleChange]);

  const goFirst = useCallback(() => {
    if (items.length > 0) {
      handleChange(items[0].value);
    }
  }, [items, handleChange]);

  const goLast = useCallback(() => {
    if (items.length > 0) {
      handleChange(items[items.length - 1].value);
    }
  }, [items, handleChange]);

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const target = event.target as Element;
    // The content comes first: a field, a widget that has already used the key (a slider, a menu),
    // and what a card opens in a portal, whose events React brings here all the same.
    if (
      event.defaultPrevented ||
      !event.currentTarget.contains(target) ||
      target.closest(EDITABLE)
    ) {
      return;
    }
    switch (event.key) {
      case 'ArrowUp':
        event.preventDefault();
        goNext();
        break;
      case 'ArrowDown':
        event.preventDefault();
        goPrevious();
        break;
      case 'Home':
        event.preventDefault();
        goFirst();
        break;
      case 'End':
        event.preventDefault();
        goLast();
        break;
    }
  };

  // Wheel navigation with cooldown — uses non-passive listener to prevent page scroll
  const rootRef = useRef<HTMLDivElement | null>(null);
  const mergedRef = useMergedRef(ref, rootRef);

  const goNextRef = useRef(goNext);
  const goPreviousRef = useRef(goPrevious);
  goNextRef.current = goNext;
  goPreviousRef.current = goPrevious;

  useEffect(() => {
    const node = rootRef.current;
    if (!node || !withScrollNavigation) {
      return;
    }

    let cooldown = false;
    const duration = transitionDuration || 400;

    const handleWheel = (event: WheelEvent) => {
      event.preventDefault();
      event.stopPropagation();
      if (cooldown || Math.abs(event.deltaY) < 5) {
        return;
      }
      cooldown = true;
      if (event.deltaY > 0) {
        goNextRef.current();
      } else {
        goPreviousRef.current();
      }
      setTimeout(() => {
        cooldown = false;
      }, duration);
    };

    node.addEventListener('wheel', handleWheel, { passive: false });
    return () => {
      node.removeEventListener('wheel', handleWheel);
    };
  }, [withScrollNavigation, transitionDuration]);

  // Touch swipe navigation
  const touchStartRef = useRef<number | null>(null);
  const handleTouchStart = useCallback((event: React.TouchEvent) => {
    touchStartRef.current = event.touches[0].clientY;
  }, []);

  const handleTouchEnd = useCallback(
    (event: React.TouchEvent) => {
      if (touchStartRef.current === null) {
        return;
      }
      const deltaY = touchStartRef.current - event.changedTouches[0].clientY;
      touchStartRef.current = null;
      if (Math.abs(deltaY) < 30) {
        return;
      }
      if (deltaY > 0) {
        goNext();
      } else {
        goPrevious();
      }
    },
    [goNext, goPrevious]
  );

  // Past the next card (Home, End, a value set from outside) the new front card is usually not in
  // the DOM: drawn in its place at once, it would have nothing to move from (#49). So the stack is
  // first drawn as it was, with the incoming cards in the slot they enter from, and moves before
  // the browser paints. `drawnValue` is the card the stack is drawn around, `leavingValue` the one
  // whose neighbours are still on their way out.
  const activeValue = activeItem?.value;
  const [drawnValue, setDrawnValue] = useState(activeValue);
  const [leavingValue, setLeavingValue] = useState<string | number | undefined>(undefined);

  const count = items.length;
  const drawnIndex = items.findIndex((item) => item.value === drawnValue);
  const deeperSteps = loop ? (activeIndex - drawnIndex + count) % count : activeIndex - drawnIndex;
  const steps = loop ? Math.min(deeperSteps, count - deeperSteps) : Math.abs(deeperSteps);
  const isJumping = drawnIndex >= 0 && steps > 1;

  if (drawnValue !== activeValue && !isJumping) {
    setDrawnValue(activeValue);
  }

  useIsomorphicEffect(() => {
    if (!isJumping) {
      return;
    }
    // Reading the layout makes the browser take the starting styles into account
    void rootRef.current?.offsetHeight;
    setLeavingValue(drawnValue);
    setDrawnValue(activeValue);
  }, [isJumping, activeValue]);

  useEffect(() => {
    if (leavingValue === undefined) {
      return undefined;
    }
    const timeout = setTimeout(() => setLeavingValue(undefined), transitionDuration ?? 400);
    return () => clearTimeout(timeout);
  }, [leavingValue, activeValue, transitionDuration]);

  // The cards behind the front one are inert, so a card that leaves the front with the focus
  // inside would drop it on the page's body, and the arrow keys with it: the stack takes it.
  useIsomorphicEffect(() => {
    const root = rootRef.current;
    const focused = root?.ownerDocument.activeElement;
    if (focused && root.contains(focused) && focused.closest('[inert]')) {
      root.focus({ preventScroll: true });
    }
  }, [activeValue]);

  // The cards to render, in item order so React never re-inserts a node (a browser drops the
  // running transition of a node it re-inserts). Only the window from depth -1 to maxVisible is
  // rendered (perf: avoids N DOM nodes for large datasets), plus, during a jump, the window it
  // leaves; and the styles only change with the active card or the step params.
  const leavingIndex = items.findIndex((item) => item.value === leavingValue);
  const centerIndex = isJumping ? drawnIndex : activeIndex;
  const otherIndex = isJumping ? activeIndex : leavingIndex;

  const renderedCards = useMemo(() => {
    const cards: { index: number; relativeIndex: number; style: React.CSSProperties }[] = [];
    const isInWindow = (depth: number) => depth >= -1 && depth <= maxVisible;
    // Which way the stack moves between the two windows, on the shorter side when it loops
    const forward = isJumping ? otherIndex - centerIndex : centerIndex - otherIndex;
    const movesDeeper = loop ? (forward + count) % count <= count / 2 : forward > 0;
    // Before the move a card outside waits where it will come in; after it, where it went out
    const outside = movesDeeper === isJumping ? 'back' : 'front';

    for (let index = 0; index < count; index++) {
      const depth = getCardDepth(index, centerIndex, count, maxVisible, !!loop);
      if (
        !isInWindow(depth) &&
        (otherIndex < 0 || !isInWindow(getCardDepth(index, otherIndex, count, maxVisible, !!loop)))
      ) {
        continue;
      }
      const relativeIndex = getSlot(depth, maxVisible, outside);
      cards.push({
        index,
        relativeIndex,
        style: getCardStyle(
          relativeIndex,
          maxVisible,
          scaleStep ?? 0.1,
          translateYStep ?? 30,
          opacityStep ?? 0.15,
          blurStep ?? 1
        ),
      });
    }
    return cards;
  }, [
    centerIndex,
    otherIndex,
    isJumping,
    maxVisible,
    loop,
    scaleStep,
    translateYStep,
    opacityStep,
    blurStep,
    count,
  ]);

  return (
    <DepthSelectProvider
      value={{
        getStyles,
        activeItem,
        activeIndex,
        items,
        canGoNext,
        canGoPrevious,
        goNext,
        goPrevious,
        controlsPosition: controlsPosition!,
      }}
    >
      <Box
        ref={mergedRef}
        {...getStyles('root')}
        {...others}
        mod={[{ 'controls-position': controlsPosition }, mod]}
        tabIndex={0}
        role="listbox"
        aria-label={ariaLabel}
        aria-activedescendant={activeItem ? getOptionId(activeIndex) : undefined}
        onKeyDown={handleKeyDown}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        <Box {...getStyles('stack')} w={w} h={h}>
          {renderedCards.map(({ index: itemIndex, relativeIndex, style: cardStyle }) => {
            const item = items[itemIndex];
            const isActive = itemIndex === activeIndex;

            return (
              // The cards are intentionally not focusable: this is the `aria-activedescendant`
              // listbox pattern, where focus stays on the root and the active card is advertised by
              // id. Adding tabIndex here, as the rule suggests, would make every card in the stack
              // its own tab stop — including the ones rotated away behind the front card.
              // oxlint-disable-next-line jsx-a11y/interactive-supports-focus
              <Box
                key={item.value}
                id={getOptionId(itemIndex)}
                {...getStyles('card', { style: cardStyle })}
                role="option"
                aria-selected={isActive}
                aria-hidden={!isActive}
                data-active={isActive || undefined}
                data-depth={relativeIndex >= 0 ? relativeIndex : undefined}
                data-exited={relativeIndex < 0 || undefined}
                onClick={relativeIndex === 1 ? goNext : undefined}
              >
                {/* Inert here and not on the card: the next card still takes the click that brings it
                    forward, and its content neither that click (#47) nor the focus (#46). No box
                    of its own, so the content is laid out in the card as before. */}
                <div inert={!isActive} style={{ display: 'contents' }}>
                  {item.view}
                </div>
              </Box>
            );
          })}
        </Box>
        {withControls && <DepthSelectControls {...controlsProps} />}
        {children}
      </Box>
    </DepthSelectProvider>
  );
});

DepthSelect.classes = classes;
DepthSelect.displayName = 'DepthSelect';
DepthSelect.Item = DepthSelectItemComponent;
DepthSelect.Controls = DepthSelectControls;
