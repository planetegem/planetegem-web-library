## DESCRIPTION
A card that can be flipped when clicked. It takes a front-src and back-src as properties (as well as alts if required). The image can be cropped using width, height and offset, with offset consisting of up to four numbers (left, top, right, bottom).  Less than four numbers can be entered to create a shorthand (similar to many properties in css). 

The number expresses the percentage (relative to the width or height of the card) that the image is cropped or stretched, so for example offset="50 0 50 0" means that the image is twice as wide as the card, vertically centered, with the excess width being hidden.

This component works well with the ImageCropper component.

## TYPE
Webcomponent (needs to be registered when imported)

## EXAMPLE
- Political Memory v3: see the [github repo](link) for an example in code, and the webgame [Political Memory](link) to see it in action (links to be added)

```
<memory-card front-src="example-assets/test-balthazar.jpg" offset="50 0 0 0" width="200" height="300"></memory-card>
```