export default defineNuxtPlugin({
  name: 'polyfill-at',
  enforce: 'pre',
  setup() {
    if (!Array.prototype.at) {
      Array.prototype.at = function(index: number) {
        const length = this.length;
        const relativeIndex = index < 0 ? length + index : index;
        if (relativeIndex < 0 || relativeIndex >= length) return undefined;
        return this[relativeIndex];
      };
    }
  }
})
