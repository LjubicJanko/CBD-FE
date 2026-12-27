export const focusField = (field: string | undefined): void => {
    if (!field) return;
    const container = document.querySelector<HTMLElement>(
        `[data-field="${field}"]`
    );
    if (!container) return;
    const control = container.matches('input, textarea, select, button')
        ? container
        : (container.querySelector<HTMLElement>(
              'input, textarea, select, button'
          ) ?? container);
    control.focus({ preventScroll: true });
    control.scrollIntoView?.({ block: 'center' });
};
