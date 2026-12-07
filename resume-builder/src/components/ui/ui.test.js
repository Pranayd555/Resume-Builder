import React, { act, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Button, Field, Input, Modal } from './index';

// CRA's Jest cannot resolve react-router v7's package exports; a plain anchor is enough here.
jest.mock('react-router-dom', () => {
  const R = require('react');
  return { Link: R.forwardRef(({ to, ...props }, ref) => R.createElement('a', { ref, href: to, ...props })) };
}, { virtual: true });

global.IS_REACT_ACT_ENVIRONMENT = true;

let container;
let root;
beforeEach(() => {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

// Plain react-dom (no Testing Library here), so act() is required.
// eslint-disable-next-line testing-library/no-unnecessary-act
const mount = (ui) => act(() => root.render(ui));

describe('Field', () => {
  test('label points at the input and hint is announced', () => {
    mount(<Field label="Email" hint="We never share it"><Input type="email" /></Field>);
    const label = container.querySelector('label');
    const input = container.querySelector('input');
    expect(label.htmlFor).toBe(input.id);
    expect(input.getAttribute('aria-describedby')).toBe(`${input.id}-hint`);
    expect(container.textContent).toContain('We never share it');
  });

  test('error marks the input invalid and replaces the hint', () => {
    mount(<Field label="Phone" hint="10 digits" error="Enter a valid phone"><Input /></Field>);
    const input = container.querySelector('input');
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(input.getAttribute('aria-describedby')).toBe(`${input.id}-error`);
    expect(container.textContent).not.toContain('10 digits');
    expect(container.querySelector('[role="alert"]').textContent).toBe('Enter a valid phone');
  });

  test('keeps an id the input already has', () => {
    mount(<Field label="Name"><Input id="full-name" /></Field>);
    expect(container.querySelector('label').htmlFor).toBe('full-name');
  });
});

describe('Button', () => {
  test('renders a link when given `to`', () => {
    mount(<Button to="/dashboard" variant="primary">Go</Button>);
    expect(container.querySelector('a').getAttribute('href')).toBe('/dashboard');
  });

  test('loading disables the button', () => {
    mount(<Button loading>Save</Button>);
    const btn = container.querySelector('button');
    expect(btn.disabled).toBe(true);
    expect(btn.getAttribute('type')).toBe('button');
  });
});

describe('Modal', () => {
  function Harness() {
    const [open, setOpen] = useState(false);
    return (
      <>
        <button type="button" id="opener" onClick={() => setOpen(true)}>Open</button>
        <Modal open={open} onClose={() => setOpen(false)} title="Delete resume">
          <input id="inside" />
        </Modal>
      </>
    );
  }

  test('opens with focus inside, closes on Escape and returns focus', () => {
    mount(<Harness />);
    const opener = container.querySelector('#opener');
    opener.focus();
    act(() => opener.click());

    const dialog = document.querySelector('[role="dialog"]');
    expect(dialog).not.toBeNull();
    expect(dialog.getAttribute('aria-modal')).toBe('true');
    expect(document.getElementById(dialog.getAttribute('aria-labelledby')).textContent).toBe('Delete resume');
    expect(dialog.contains(document.activeElement)).toBe(true);

    act(() => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })));
    expect(document.querySelector('[role="dialog"]')).toBeNull();
    expect(document.activeElement).toBe(opener);
  });
});
