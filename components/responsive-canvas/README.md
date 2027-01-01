## DESCRIPTION
I often use canvas elements without an explicit width & height (assigning them via CSS instead, so the canvas dimensions can be responsive). However, a canvas needs explicit width & height to render properly (otherwise the drawn image is deformed): this means listening for resize events, fetching the rendered dimensions and then assiging these as explicit width & height.

Instead of constantly rebuilding the same logic, I now have this logic as a abstract class that can just be extended.

## TYPE
Abstract class (extend it and implement the required methods to use)

## EXAMPLE
- Political Memory v3 (see the [github repo](link): see card-border-overlay.js & card-label-fitter.js for implemented examples)