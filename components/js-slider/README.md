## DESCRIPTION
A custom, horizontal slider that immediately provides numerical feedback next to it, and a label above it. You use the setValues() method to apply minimum, maximum and default value to the slider. The constructor requires an id (pointing to a div where you want generate the slider) and a callback (the setter) which perform an action when the slider is moved. The return value on the setter equals the numerical value shown next to the slider.

## TYPE
JS class (needs a HTML element as target)

## EXAMPLE
This component is used in my PlanetGen playground. See the [Github repo](https://github.com/planetegem/PlanetGen) for code examples (the Controller class uses sliders) or the [Planetegem PlanetGen](https://planetegem.be/playground/planetgen/) to see some sliders in action.