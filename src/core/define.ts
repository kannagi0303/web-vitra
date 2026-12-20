// An application can import both a standalone entry and the complete library.
export function defineElement(name: string, constructor: CustomElementConstructor) {
  if (!customElements.get(name)) customElements.define(name, constructor)
}
