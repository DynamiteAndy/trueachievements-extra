// import.meta.webpackHot, for preview.tsx's hot updates
/// <reference types="@rspack/core/module" />

// A file's text, as Rsbuild gives it for ?raw (the stories read captured pages from test/html)
declare module '*?raw' {
  const value: string;
  export default value;
}
