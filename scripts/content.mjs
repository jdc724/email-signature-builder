// Loads the browser scripts so that Node scripts share the same data and code.
import '../assets/js/data.js';
import '../assets/js/signature.js';
import '../assets/js/zip.js';

export const { DATA, SIGNATURE, zip } = globalThis;
