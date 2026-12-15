/** Short message at the top of the screen. */
export function createToast(el: HTMLElement): (message: string, duration?: number) => void {
  let timer = 0;

  return (message, duration = 2200) => {
    el.textContent = message;
    el.classList.add('show');
    window.clearTimeout(timer);
    timer = window.setTimeout(() => el.classList.remove('show'), duration);
  };
}
