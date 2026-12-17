A lot of my projects use similar (UI) components. I was tired of gathering all of these components (and customizing them) whenever I start a new project, so I'm starting to collect them in this repository. When I place them here, I also give them a redesign to make them easier to reuse.

This includes:
1) Components (in the components folder): both js classes and real web components, potentially with their own css included. I'll add a readme to a component to explain where and how it's used. To be imported as modules.
2) Css snippets (in the css-fragments folder): short css fragments to get a specific look and feel. A comment at the head of the css file explains how to use them. To be copy-pasted into the css files of a project.
3) Common icons: a lot from the Google icon library (https://fonts.google.com/icons), but I've made some custom icons in inkscape as well. To be copy-pasted into projects.
4) The npm config files to build projects on top of this library. I use Vite to compile js and css into single files.