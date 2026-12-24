import React from 'react';

export interface DepthSelectItemProps {
  /** Unique value identifying this item */
  value: string | number;

  /** Content rendered inside the card */
  children?: React.ReactNode;
}

/**
 * One card of the stack, written as a child of `DepthSelect`. It renders nothing by itself: the
 * parent reads its props, which is why it has to be a direct child (or inside a fragment).
 */
export function DepthSelectItem(_props: DepthSelectItemProps): null {
  return null;
}

DepthSelectItem.displayName = 'DepthSelectItem';

/** The items among the children, in order, looking inside fragments too */
export function getItemsFromChildren(children: React.ReactNode) {
  const items: { value: string | number; view: React.ReactNode }[] = [];
  React.Children.forEach(children, (child) => {
    if (!React.isValidElement<DepthSelectItemProps>(child)) {
      return;
    }
    if (child.type === React.Fragment) {
      items.push(...getItemsFromChildren(child.props.children));
    } else if (child.type === DepthSelectItem) {
      items.push({ value: child.props.value, view: child.props.children });
    }
  });
  return items;
}
