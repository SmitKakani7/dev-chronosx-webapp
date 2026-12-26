"use client";
import React, { useEffect, useId, useRef, useState } from 'react';
import classNames from 'classnames';
import EduIcon from '../../components/EduIcon';
import { LEVEL_LABELS } from '../../constants';
import styles from './levelSelect.module.scss';

<<<<<<< Updated upstream
const OPTIONS = [['', 'Any level'], ...Object.entries(LEVEL_LABELS)];
=======
const LEVEL_OPTIONS = [['', 'All levels'], ...Object.entries(LEVEL_LABELS)];
>>>>>>> Stashed changes

/** Level filter, or any other list passed as `options`. Focus stays on the button; the arrow keys move through the open list. */
export default function LevelSelect({ value, onChange, options = LEVEL_OPTIONS, label = 'level' }) {
  const id = useId();
  const root = useRef(null);
  const button = useRef(null);
  const [isOpen, setIsOpen] = useState(false);
  const [active, setActive] = useState(0);
  const selected = Math.max(0, options.findIndex(([key]) => key === value));

  useEffect(() => {
    if (!isOpen) return undefined;
    const closeOutside = (event) => {
      if (!root.current?.contains(event.target)) setIsOpen(false);
    };
    document.addEventListener('pointerdown', closeOutside);
    return () => document.removeEventListener('pointerdown', closeOutside);
  }, [isOpen]);

  const open = () => {
    setActive(selected);
    setIsOpen(true);
  };

  const choose = (index) => {
    onChange(options[index][0]);
    setIsOpen(false);
    button.current?.focus();
  };

  const handleKeyDown = (event) => {
    const { key } = event;
    if (key === 'Tab') {
      setIsOpen(false);
      return;
    }
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End', 'Enter', ' ', 'Escape'].includes(key)) return;
    if (!isOpen) {
      if (key === 'ArrowDown' || key === 'ArrowUp') {
        event.preventDefault();
        open();
      }
      return;
    }
    event.preventDefault();
    const last = options.length - 1;
    if (key === 'Escape') setIsOpen(false);
    else if (key === 'Enter' || key === ' ') choose(active);
    else if (key === 'Home') setActive(0);
    else if (key === 'End') setActive(last);
    else setActive((index) => Math.min(last, Math.max(0, index + (key === 'ArrowDown' ? 1 : -1))));
  };

  return (
    <div className={styles.root} ref={root}>
      <button
        ref={button}
        type="button"
        role="combobox"
        className={styles.trigger}
        aria-label={`Filter by ${label}`}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={`${id}-list`}
        aria-activedescendant={isOpen ? `${id}-${active}` : undefined}
        onClick={() => (isOpen ? setIsOpen(false) : open())}
        onKeyDown={handleKeyDown}
      >
        {options[selected][1]}
        <EduIcon name="chevron" size={16} />
      </button>

      <ul id={`${id}-list`} role="listbox" aria-label={label} className={styles.list} hidden={!isOpen}>
        {options.map(([key, label], index) => (
          <li
            key={key}
            id={`${id}-${index}`}
            role="option"
            aria-selected={index === selected}
            className={classNames(styles.option, index === active && styles.active)}
            onPointerMove={() => setActive(index)}
            onClick={() => choose(index)}
          >
            {label}
            {index === selected && <EduIcon name="check" size={16} />}
          </li>
        ))}
      </ul>
    </div>
  );
}
