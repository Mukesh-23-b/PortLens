if (typeof (String.prototype as any).toLower !== 'function') {
  (String.prototype as any).toLower = function(this: string) { return this.toLowerCase(); };
}
