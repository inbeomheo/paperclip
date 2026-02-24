/// <reference types="vite/client" />
const isDev = import.meta.env.DEV;

export const logger = {
  log: (...args: unknown[]) => isDev && console.log(...args),
  warn: console.warn.bind(console),
  error: console.error.bind(console),
};
