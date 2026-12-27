import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Icon } from "../Icon";
import "./select.css";

type MenuStyle = CSSProperties & {
  "--select-hover": string;
  "--provider-light-display": string;
  "--provider-dark-display": string;
  "--provider-backing-background": string;
};

export interface SelectOption {
  value: string;
  label: string;
  /** Keep unavailable choices visible without allowing them to be selected. */
  disabled?: boolean;
  /** Never confirm this option by keyboard unless the user navigated to it. */
  requireNavigation?: boolean;
  /** Optional second line in the menu; the closed control keeps the name compact. */
  description?: string;
  /** Decorative mark; the label remains the option's searchable name. */
  icon?: ReactNode;
}

interface SelectProps {
  label: string;
  value: string;
  options: readonly SelectOption[];
  disabled?: boolean;
  /** Temporarily blocks input without dimming an available control. */
  busy?: boolean;
  /** Enables an explicit filter input; callers supply localized copy. */
  searchLabel?: string;
  emptyMessage?: string;
  /** Visible progress for choices loaded after opening a searchable picker. */
  loadingMessage?: string;
  /** Label for a saved selection that is not in the current results. */
  valueLabel?: string;
  /** Decorative fallback for a saved selection not in the current results. */
  valueIcon?: ReactNode;
  /** Load choices only after the user opens the picker. */
  onOpen?: () => void;
  /** Apply adjacent choices with closed-menu arrows after all options are loaded. */
  closedArrowSelection?: boolean;
  onChange: (value: string) => void;
}

function nextEnabledOption(options: readonly SelectOption[], start: number, direction: 1 | -1): number {
  for (let offset = 1; offset <= options.length; offset += 1) {
    const index = (start + direction * offset + options.length) % options.length;
    if (!options[index].disabled) return index;
  }
  return -1;
}

/** One app-styled picker for Settings, the subtitle controls, and the tray. */
export function Select({ label, value, options, disabled = false, busy = false, searchLabel, emptyMessage, loadingMessage, valueLabel, valueIcon, onOpen, closedArrowSelection = false, onChange }: SelectProps) {
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const removedFocusedSearch = useRef(false);
  const attachSearch = useCallback((node: HTMLInputElement | null) => {
    // React detaches the ref before removing the input. Afterwards the
    // document can only tell us that focus fell back to the page.
    removedFocusedSearch.current = node === null && input.current !== null && input.current === document.activeElement;
    input.current = node;
  }, []);
  const list = useRef<HTMLDivElement>(null);
  const revealActive = useRef(true);
  const pressedWhilePending = useRef(false);
  const optionNodes = useRef(new Map<string, HTMLDivElement>());
  const typeahead = useRef({ text: "", at: 0 });
  const lastChoice = useRef(value);
  const [popup, setPopup] = useState<MenuStyle | null>(null);
  const [portalTarget, setPortalTarget] = useState<Element | null>(null);
  const [query, setQuery] = useState("");
  const searchable = searchLabel !== undefined;
  const unavailable = disabled || options.length === 0;
  const pending = busy && !unavailable;
  const blocked = unavailable || busy;
  const open = popup !== null && !blocked;
  const visible = useMemo(() => {
    const text = open && searchable ? query.trim().toLocaleLowerCase() : "";
    return text ? options.filter(option => option.label.toLocaleLowerCase().includes(text) || option.value.toLocaleLowerCase().includes(text)) : options;
  }, [options, query, searchable, open]);
  const selected = options.findIndex((option) => option.value === value);
  const selectedLabel = options[selected]?.label ?? valueLabel ?? value;
  const selectedIcon = selected >= 0 ? options[selected].icon : valueIcon;
  const selectedVisible = visible.findIndex(option => option.value === value);
  const [cursor, setCursor] = useState<{ selection: string; query: string; option: string | null; keyboard?: boolean } | null>(null);
  const resolveCursor = (position: typeof cursor) => {
    let preferred = Math.max(0, selectedVisible);
    if (position?.selection === value && position.query === query) {
      preferred = position.option === null ? 0 : visible.findIndex(option => option.value === position.option);
      // Refresh can remove the app under the cursor. Enter must not choose its replacement.
      if (preferred < 0) return -1;
    }
    const next = nextEnabledOption(visible, preferred - 1, 1);
    const option = visible[next];
    if (option?.requireNavigation && option.value !== value &&
      !(position?.selection === value && position.query === query && position.option === option.value)) return -1;
    return next;
  };
  const active = resolveCursor(cursor);

  if (blocked && popup !== null) setPopup(null);
  useLayoutEffect(() => {
    if (pending && removedFocusedSearch.current && document.activeElement === document.body && document.hasFocus()) {
      trigger.current?.focus({ preventScroll: true });
    }
    removedFocusedSearch.current = false;
  }, [open, pending]);
  useEffect(() => { lastChoice.current = value; }, [value]);

  function setActive(index: number | ((previous: number) => number), reveal = true) {
    revealActive.current = reveal;
    // Keyboard intent also reveals an unchanged active row after manual
    // scrolling. Repeated pointer movement is filtered at the row instead.
    setCursor(previous => {
      const next = typeof index === "number" ? index : index(resolveCursor(previous));
      return { selection: value, query, option: visible[next]?.value ?? null, keyboard: reveal };
    });
  }

  function show() {
    const button = trigger.current;
    if (!button || blocked) return;
    button.focus();
    const rect = button.getBoundingClientRect();
    const theme = getComputedStyle(button);
    const detailed = options.some(option => !!option.description);
    const width = Math.min(Math.max(rect.width, searchable || detailed ? 280 : 200), window.innerWidth - 16);
    const below = window.innerHeight - rect.bottom - 12;
    const above = rect.top - 12;
    // Search results may arrive asynchronously. Reserve enough room for them
    // when opening; a short list still sizes naturally below this maximum.
    const desired = searchable ? 280 : Math.min(options.reduce((height, option) => height + (option.description ? 74 : 38), 10), 280);
    const upwards = below < desired && above > below;
    // In short windows, allow the searchable menu to overlap the trigger so
    // the input and at least one result remain usable within the viewport.
    const height = Math.min(desired, Math.max(searchable ? 90 : 40, upwards ? above : below), ...(searchable ? [Math.max(0, window.innerHeight - 16)] : []));
    setPortalTarget(button.closest('[role="dialog"], [role="alertdialog"]') ?? document.body);
    setPopup({
      position: "fixed",
      width,
      maxHeight: height,
      left: Math.max(8, Math.min(searchable ? rect.right - width : rect.left, window.innerWidth - width - 8)),
      ...(searchable
        ? upwards
          ? { bottom: Math.max(8, Math.min(window.innerHeight - rect.top + 5, window.innerHeight - height - 8)) }
          : { top: Math.max(8, Math.min(rect.bottom + 5, window.innerHeight - height - 8)) }
        : upwards ? { bottom: window.innerHeight - rect.top + 5 } : { top: rect.bottom + 5 }),
      color: theme.color,
      background: theme.getPropertyValue("--select-menu-bg"),
      borderColor: theme.getPropertyValue("--select-menu-border"),
      fontFamily: theme.fontFamily,
      "--select-hover": theme.getPropertyValue("--select-hover"),
      "--provider-light-display": theme.getPropertyValue("--provider-light-display"),
      "--provider-dark-display": theme.getPropertyValue("--provider-dark-display"),
      "--provider-backing-background": theme.getPropertyValue("--provider-backing-background"),
    });
    setQuery("");
    revealActive.current = true;
    // Follow the saved choice while lazy options arrive, until the user navigates.
    setCursor(null);
    typeahead.current = { text: "", at: 0 };
    onOpen?.();
  }

  function choose(index: number) {
    const option = visible[index];
    if (!option || option.disabled) return;
    setPopup(null);
    trigger.current?.focus();
    if (option && option.value !== value) {
      lastChoice.current = option.value;
      onChange(option.value);
    }
  }

  useEffect(() => {
    if (!open) return;
    const outside = (event: Event) => {
      const node = event.target as Node;
      if (!trigger.current?.contains(node) && !menu.current?.contains(node)) setPopup(null);
    };
    const dismiss = () => setPopup(null);
    const dismissMovedMenu = () => {
      // Removing a focused search input otherwise sends the next key to the page.
      if (input.current && document.activeElement === input.current && document.hasFocus()) {
        trigger.current?.focus({ preventScroll: true });
      }
      dismiss();
    };
    const scroll = (event: Event) => {
      const target = event.target;
      if (target instanceof Node && menu.current?.contains(target)) return;
      // Embedded controls share a document with the live caption timeline.
      // Only a scrolling ancestor can move this trigger away from its menu.
      if (target instanceof Element && !target.contains(trigger.current)) return;
      dismissMovedMenu();
    };
    document.addEventListener("pointerdown", outside, true);
    document.addEventListener("focusin", outside);
    window.addEventListener("scroll", scroll, true);
    window.addEventListener("resize", dismissMovedMenu);
    window.addEventListener("blur", dismiss);
    return () => {
      document.removeEventListener("pointerdown", outside, true);
      document.removeEventListener("focusin", outside);
      window.removeEventListener("scroll", scroll, true);
      window.removeEventListener("resize", dismissMovedMenu);
      window.removeEventListener("blur", dismiss);
    };
  }, [open]);

  useEffect(() => {
    const option = visible[active];
    const node = option && optionNodes.current.get(option.value);
    const scroller = searchable ? list.current : menu.current;
    if (!open || !node || !scroller || !revealActive.current) return;
    // scrollIntoView also scrolls overflow:hidden ancestors in WebKit,
    // moving the search field and clipping the first row. Scroll only results.
    const row = node.getBoundingClientRect();
    const bounds = scroller.getBoundingClientRect();
    const top = bounds.top + scroller.clientTop;
    const bottom = top + scroller.clientHeight;
    if (row.top < top) scroller.scrollTop -= top - row.top;
    else if (row.bottom > bottom) scroller.scrollTop += row.bottom - bottom;
  }, [active, cursor, open, searchable, visible]);

  useEffect(() => {
    if (open && searchable) input.current?.focus({ preventScroll: true });
  }, [open, searchable]);

  function onKeyDown(event: KeyboardEvent<HTMLButtonElement | HTMLInputElement>) {
    const editing = event.currentTarget === input.current;
    if (event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229) return;
    if (blocked) {
      // A Space pressed during a save must not click on keyup after it finishes.
      if (event.key === " " || event.key === "Enter") event.preventDefault();
      return;
    }
    if (event.key === "Tab" || event.key === "Escape") {
      if (open && event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
      }
      setPopup(null);
      // The input lives in a portal. Restore the form's tab starting
      // point before the browser performs its normal Tab/Shift+Tab action.
      if (editing) trigger.current?.focus({ preventScroll: true });
      return;
    }
    if (["ArrowDown", "ArrowUp", "Home", "End", "Enter"].includes(event.key) || (!editing && event.key === " ")) {
      event.preventDefault();
      if (event.repeat && (event.key === "Enter" || event.key === " ")) return;
      if (!open && closedArrowSelection && !event.altKey && !event.ctrlKey && !event.metaKey &&
        (event.key === "ArrowDown" || event.key === "ArrowUp")) {
        // Use the complete list, never the previous search results. Track the
        // latest choice synchronously so repeated keys can precede a render.
        if (options.length === 0) return;
        const previous = options.findIndex(option => option.value === lastChoice.current);
        const direction = event.key === "ArrowDown" ? 1 : -1;
        const index = nextEnabledOption(options, previous < 0 && direction === -1 ? 0 : previous, direction);
        if (index < 0) return;
        const next = options[index].value;
        if (next !== lastChoice.current) {
          lastChoice.current = next;
          onChange(next);
        }
        return;
      }
      if (!open) { show(); return; }
      if (visible.length === 0) return;
      if (event.key === "Enter" || event.key === " ") {
        // A pointer moving over a refreshed row is not keyboard consent.
        if (visible[active]?.requireNavigation && !cursor?.keyboard && visible[active].value !== value) return;
        choose(active);
      } else if (event.key === "Home") setActive(nextEnabledOption(visible, -1, 1));
      else if (event.key === "End") setActive(nextEnabledOption(visible, 0, -1));
      else setActive((index) => {
        const direction = event.key === "ArrowDown" ? 1 : -1;
        return nextEnabledOption(visible, index < 0 && direction === -1 ? 0 : index, direction);
      });
      return;
    }
    if (event.key.length === 1 && !event.metaKey && !event.ctrlKey && !event.altKey) {
      if (editing) return; // Let native text editing and IME produce the query.
      if (searchable) {
        event.preventDefault();
        if (!open) show();
        updateQuery(open ? query + event.key : event.key);
        return;
      }
      if (!open) show();
      const now = event.timeStamp;
      const text = (now - typeahead.current.at < 700 ? typeahead.current.text : "") + event.key.toLocaleLowerCase();
      typeahead.current = { text, at: now };
      const index = options.findIndex((option) => !option.disabled && option.label.toLocaleLowerCase().startsWith(text));
      if (index >= 0) setActive(index);
    }
  }

  function updateQuery(text: string) {
    revealActive.current = true;
    if (list.current) list.current.scrollTop = 0;
    setQuery(text);
    setCursor({ selection: value, query: text, option: null });
  }

  const rows = open ? visible.map((option, index) => (
    <div key={option.value} id={`${id}-${index}`} ref={node => {
      if (node) optionNodes.current.set(option.value, node);
      else optionNodes.current.delete(option.value);
    }} className="mimi-select__option" role="option"
      aria-selected={option.value === value} aria-disabled={option.disabled || undefined} data-active={index === active}
      onPointerMove={() => {
        if (option.disabled) return;
        revealActive.current = false;
        if (cursor?.selection !== value || cursor.query !== query || cursor.option !== option.value) setActive(index, false);
      }} onPointerDown={(event) => event.preventDefault()}
      onClick={() => choose(index)}>
      <span className="mimi-select__content">
        {option.icon && <span className="mimi-select__icon" aria-hidden="true">{option.icon}</span>}
        <span className={`mimi-select__option-copy${option.description ? " mimi-select__option-copy--detailed" : ""}`}><span className="mimi-select__label">{option.label}</span>
          {option.description && <span className="mimi-select__description">{option.description}</span>}
        </span>
      </span>{option.value === value && <Icon name="checkmark" />}
    </div>
  )) : null;
  const activeId = open && active >= 0 ? `${id}-${active}` : undefined;

  return (
    <span className="mimi-select">
      {/* Native disabled can clear focus before a save settles. Keep the
          pending trigger focused while allowing Tab to move past it. */}
      <button ref={trigger} type="button" className="mimi-select__trigger" role="combobox"
        aria-label={label} aria-haspopup="listbox" aria-expanded={open}
        aria-controls={open ? id : undefined} aria-activedescendant={activeId}
        disabled={unavailable} aria-disabled={pending || undefined} aria-busy={pending || undefined}
        tabIndex={pending ? -1 : undefined} onKeyDown={onKeyDown}
        onPointerDown={event => {
          pressedWhilePending.current = pending;
          if (pending) event.preventDefault();
        }}
        onClick={event => {
          // The save may finish between the press and release. Keyboard and
          // assistive clicks have no preceding pointer press.
          if (event.detail > 0 && pressedWhilePending.current) return;
          if (open) setPopup(null);
          else show();
        }}>
        {/* Replacing the label node also invalidates retained WebKit pixels on
            external value changes, while the focused trigger remains stable. */}
        <span key={JSON.stringify([value, selectedLabel])} className="mimi-select__content">
          {selectedIcon && <span className="mimi-select__icon" aria-hidden="true">{selectedIcon}</span>}
          <span className="mimi-select__label">{selectedLabel}</span>
        </span><Icon name="chevron-down" />
      </button>
      {open && createPortal(
        // Keep modal menus within its focus and interaction boundary. Fixed
        // positioning still lets them escape the dialog's scrolling content.
        <div ref={menu} id={searchable ? undefined : id} className={`mimi-select__menu${searchable ? " mimi-select__menu--searchable" : ""}`}
          role={searchable ? undefined : "listbox"} aria-label={searchable ? undefined : label} style={popup}>
          {searchable ? <>
            <input ref={attachSearch} className="mimi-select__search" type="text" role="combobox"
              aria-label={searchLabel} placeholder={searchLabel} aria-expanded={true}
              aria-autocomplete="list" aria-haspopup="listbox" aria-controls={id} aria-activedescendant={activeId}
              autoComplete="off" spellCheck={false} tabIndex={-1} value={query}
              onChange={event => updateQuery(event.currentTarget.value)} onKeyDown={onKeyDown} />
            {loadingMessage && <div className="mimi-select__empty" role="status">{loadingMessage}</div>}
            <div ref={list} id={id} className="mimi-select__options" role="listbox" aria-label={label} aria-busy={loadingMessage ? true : undefined}>
              {rows}
              {visible.length === 0 && !loadingMessage && <div className="mimi-select__empty" role="status">{emptyMessage}</div>}
            </div>
          </> : rows}
        </div>, portalTarget ?? document.body,
      )}
    </span>
  );
}
