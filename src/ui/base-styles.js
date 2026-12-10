// SmartTheme-adaptive base design tokens & mobile-first structural styles
// The CSS itself lives in ui/styles/*.js, pushed in bundle order, so each surface can be
// edited without scrolling past every other surface's rules.
LM.baseStyles = (() => ({
  CSS: (LM.styles || []).join('\n'),
}))();
