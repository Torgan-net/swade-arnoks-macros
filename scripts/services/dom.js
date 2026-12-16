/**
 * Petit utilitaire DOM natif : reprend les quelques gestes jQuery qu'utilisait le panneau du combat de masse
 * (find, val, toggleClass, trigger, on avec délégation), sans dépendre de jQuery.
 */
class Found extends Array {
  val() { return this[0]?.value; }
  toggleClass(name, force) { this.forEach((el) => el.classList.toggle(name, force)); return this; }
  trigger(name) { this.forEach((el) => el[name]?.()); return this; }
  on(type, handler) { this.forEach((el) => el.addEventListener(type, () => handler({ currentTarget: el }))); return this; }
}

export function nativeDom(root) {
  return {
    find: (selector) => Found.from(root.querySelectorAll(selector)),
    /** Délégation : `handler` reçoit `{ currentTarget }` (l'élément qui correspond au sélecteur). */
    on(type, selector, handler) {
      root.addEventListener(type, (ev) => {
        const el = ev.target?.closest?.(selector);
        if (el && root.contains(el)) handler({ currentTarget: el, target: ev.target });
      });
    }
  };
}
